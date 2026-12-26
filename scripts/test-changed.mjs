// npm run test:changed: the tests that matter for what is different from origin/main, committed or not.
// `npm run test:changed -- --list` only says which.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { affected } from '../tests/e2e/affected.mjs';
import { KEEP, available, endWithParent, need } from '../tests/memory.mjs';

const ROOT = join(import.meta.dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
const [base] = git('merge-base', 'origin/main', 'HEAD');
const files = [...new Set([...git('diff', '--name-only', '--no-renames', base), ...git('ls-files', '--others', '--exclude-standard')])];
if (!files.length) { console.log('Nothing is different from origin/main.'); process.exit(0); }

/** These read files from the disk, so nobody can tell from their imports what matters to them. They are quick. */
const READERS = ['affected', 'atlas', 'i18n', 'icons', 'music', 'style', 'viewport'].map((n) => `tests/unit/${n}.test.ts`);
/** What every unit test depends on */
const everything = files.filter((f) => /^(package(-lock)?\.json|vite(st)?\.config\.ts|tsconfig\.json)$/.test(f));
const code = files.filter((f) => /\.(ts|mjs)$/.test(f) && existsSync(join(ROOT, f)));
// The threads of this test are not imported
if (code.some((f) => /^tests\/unit\/play/.test(f))) code.push('tests/unit/bots.test.ts');

const specs = readdirSync(join(ROOT, 'tests/e2e')).flatMap((f) => /^(.*)\.spec\.ts$/.exec(f)?.[1] ?? []);
const { run, unknown } = affected(files, specs), left = specs.filter((s) => !run.includes(s));

console.log(`${files.length} files are different from origin/main.`);
console.log(everything.length ? `Unit tests: all, because of ${everything.join(', ')}` : 'Unit tests: those that import something that has changed, and those that read files. Left out: the others.');
console.log(`Browser tests: ${run.length === specs.length ? 'all' : run.join(', ') || 'none'}${unknown.length ? `, because of ${unknown.join(', ')}` : ''}`);
if (left.length) console.log(`Left out: ${left.join(', ')}\nGitHub runs all of them after every merge and before every release. Here: npm run test:e2e.`);
if (process.argv.includes('--list')) process.exit(0);

const bin = (name) => join(ROOT, 'node_modules/.bin', name);
endWithParent();
/** quiet: what it says comes in one piece */
function start(command, args, quiet) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: ['ignore', quiet ? 'pipe' : 'inherit', quiet ? 'pipe' : 'inherit'] }), said = [];
    child.stdout?.on('data', (d) => said.push(d));
    child.stderr?.on('data', (d) => said.push(d));
    child.on('close', (code) => { if (quiet) process.stdout.write(Buffer.concat(said)); done(code ?? 1); });
  });
}
const units = Promise.all([
  start(bin('tsc'), ['--noEmit'], true),
  start(bin('vitest'), everything.length ? ['run'] : ['related', '--run', ...new Set([...code, ...READERS])], true),
]);
const browser = () => start(bin('playwright'), ['test', ...run.map((s) => `/${s}.spec.ts`), '--reporter=list'], false);
if (run.length && available() < KEEP + need('unit') + need('browser')) {
  console.log('Little memory is available: first the unit tests, then the browser tests.');
  await units;
}
const codes = run.length ? (([seen, ours]) => [...ours, seen])(await Promise.all([browser(), units])) : await units;
const bad = ['types', 'unit tests', 'browser tests'].filter((_, i) => codes[i]);
console.log(bad.length ? `Failed: ${bad.join(', ')}` : 'All of these passed.');
process.exit(bad.length ? 1 : 0);
