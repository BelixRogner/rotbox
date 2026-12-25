/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { defineConfig, type Plugin } from 'vite';

/** Browser and server must come from the same build, otherwise the wire format or the balancing may differ. */
function buildId(): string {
  if (process.env.ROTBOX_BUILD) return process.env.ROTBOX_BUILD;
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'dev'; }
}

const commit = () => { try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

/** Shows which version is online. The deployment waits for it. */
const versionFile = (): Plugin => ({
  name: 'version-file',
  apply: (_, env) => env.command === 'build' && !env.isSsrBuild,
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ build: buildId(), commit: commit() })}\n` }); },
});

const proxy = { '/ws': { target: `ws://127.0.0.1:${process.env.ROTBOX_SERVER_PORT ?? 8080}`, ws: true } };

export default defineConfig(({ isSsrBuild }) => ({
  // __STILL__: the build of the browser tests does not draw the field. It does not exist in any other build.
  define: { __BUILD__: JSON.stringify(buildId()), __STILL__: JSON.stringify(process.env.ROTBOX_STILL === '1') },
  plugins: [versionFile()],
  server: { proxy },
  preview: { proxy },
  // A busy machine needs longer, and nothing is wrong then
  test: { testTimeout: 30_000 },
  // The server becomes one single file without node_modules
  ssr: { noExternal: true },
  build: isSsrBuild ? { target: 'node22', copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'server.mjs' } } } : {},
}));
