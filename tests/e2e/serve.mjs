// Builds the game for the browser tests and serves it, playwright.config.ts starts it. Several checkouts can test at the
// same time: each has ports of its own, and all of them together share a few slots, so that the machine is not overloaded.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { ROOT, SLOTS, ports } from './ports.mjs';

const { lock, web, game } = ports, OUT = join(ROOT, 'dist-test');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (text) => console.error(`[tests] ${text}`);
/** An open port is the lock: nobody else can have it, and it is free again as soon as this process ends, however that happens */
const take = (port) => new Promise((done) => {
  const it = createServer().once('error', () => done(false)).listen(port, '127.0.0.1', () => done(true));
  it.unref();
});
async function queue(what, candidates) {
  for (let told = 0; ; await wait(500)) {
    for (const port of candidates) if (await take(port)) return;
    if (Date.now() - told > 30_000) { told = Date.now(); say(`waiting: ${what}`); }
  }
}
const vite = join(ROOT, 'node_modules/vite/bin/vite.js');
/** Ends together with this process, even if that is killed: then the channel between them is gone */
const TOGETHER = "data:text/javascript,process.on('disconnect', () => process.exit(1)); process.channel.unref()";
const run = (args, env) => spawn(process.execPath, ['--import', TOGETHER, ...args], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
const finished = (child) => new Promise((done, failed) => child.on('exit', (code) => (code ? failed(new Error(`build failed (${code})`)) : done())));

// Whoever started this is gone without a word: do not keep the slot
const parent = process.ppid;
setInterval(() => { if (process.ppid !== parent) process.exit(1); }, 2000).unref();
const children = [];
process.on('exit', () => children.forEach((c) => c.kill()));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => process.exit(0));

await queue('this folder is already being tested', [lock]);
await queue(`${SLOTS.length} other test runs are using this machine`, SLOTS);
// Whoever wants pictures of the field needs it drawn
const env = { ROTBOX_BUILD: 'e2e', ROTBOX_VERSION: 'v0.0.0', ROTBOX_STILL: process.env.SHOTS ? '' : '1', ROTBOX_SERVER_PORT: String(game) };
// A mode of its own: vite refuses to do the same thing twice in a folder, and `npm run build` shall work meanwhile
const build = (out, ...args) => finished(run([vite, 'build', ...args, '--mode', 'e2e', '--outDir', join(OUT, out), '--emptyOutDir', '--logLevel', 'error'], env));
await build('web');
await build('server', '--ssr', 'server/index.ts');
// Nobody waits a whole minute for the end of a pause here
children.push(run([join(OUT, 'server/server.mjs')], { PORT: String(game), PAUSE_SECONDS: '12' }));
children.push(run([vite, 'preview', '--mode', 'e2e', '--outDir', join(OUT, 'web'), '--host', '127.0.0.1', '--port', String(web), '--strictPort', '--logLevel', 'silent'], env));
for (const child of children) child.on('exit', (code) => { say(`a server has ended (${code})`); process.exit(1); });
const answers = (url) => fetch(url).then((r) => r.ok, () => false);
while (!(await answers(`http://127.0.0.1:${game}/healthz`)) || !(await answers(`http://127.0.0.1:${web}/`))) await wait(100);
console.log('READY');
