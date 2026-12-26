import { execFile, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error a plain script, node runs it as it is
import { GROWTH, KEEP, RUNS, endWithParent, need, workers } from '../memory.mjs';

const MODULE = join(import.meta.dirname, '../memory.mjs');
const folder = mkdtempSync(join(tmpdir(), 'rotbox-memory-'));
afterAll(() => rmSync(folder, { recursive: true }));

describe('The number of workers', () => {
  it('is the usual one with plenty of memory or without a limit', () => {
    for (const kind of ['browser', 'unit']) for (const free of [30_000, Infinity]) for (const testing of [[], ['unit'], ['browser']])
      expect(workers(kind, free, testing), `${kind} ${free} ${testing}`).toBe(RUNS[kind].most);
  });

  it('never makes a run wait that is alone', () => {
    for (const kind of ['browser', 'unit']) {
      expect(workers(kind, 0, [])).toBe(1);
      expect(workers(kind, KEEP + need(kind, 3), [])).toBe(3);
    }
  });

  it('is at least two next to others, otherwise it waits', () => {
    expect(workers('unit', KEEP + need('unit', 2), ['browser'])).toBe(2);
    expect(workers('unit', KEEP + need('unit', 1), ['browser'])).toBe(0);
    expect(workers('browser', KEEP + need('browser', 1), ['unit'])).toBe(0);
  });

  it('lets a second browser run start only if there is plenty', () => {
    expect(workers('browser', KEEP + GROWTH + need('browser') - 1, ['browser'])).toBe(0);
    expect(workers('browser', KEEP + GROWTH + need('browser'), ['browser'])).toBe(4);
  });
});

describe('The memory that is available', () => {
  const ask = (env: Record<string, string>) => new Promise<string>((done, failed) =>
    execFile(process.execPath, ['--input-type=module', '-e', `import { available } from ${JSON.stringify(MODULE)}; console.log(available())`],
      { env: { PATH: process.env.PATH, ...env } as unknown as NodeJS.ProcessEnv }, (error, out) => (error ? failed(error) : done(out.trim()))));

  it.runIf(process.platform === 'linux')('comes from the system, and GitHub does not care', async () => {
    const file = join(folder, 'meminfo');
    writeFileSync(file, 'MemTotal:       30529536 kB\nMemAvailable:    4096000 kB\n');
    expect(await ask({ ROTBOX_MEMINFO: file })).toBe('4000');
    expect(await ask({ ROTBOX_MEMINFO: file, CI: 'true' })).toBe('Infinity');
  });
});

it.runIf(process.platform !== 'win32')('a run ends when whoever started it is killed', async () => {
  expect(endWithParent).toBeTypeOf('function');
  const child = `import { endWithParent } from ${JSON.stringify(MODULE)}; endWithParent(); console.log(process.pid); setInterval(() => {}, 1000);`;
  const parent = spawn(process.execPath, ['-e', `require('child_process').spawn(process.execPath, ['--input-type=module', '-e', ${JSON.stringify(child)}], { stdio: 'inherit' })`], { stdio: ['ignore', 'pipe', 'inherit'] });
  const pid = Number(await new Promise((done) => parent.stdout.once('data', done)));
  const lives = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
  expect(lives()).toBe(true);
  parent.kill('SIGKILL');
  await expect.poll(lives, { timeout: 10_000 }).toBe(false);
});
