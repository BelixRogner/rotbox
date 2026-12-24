import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

/** Browser and server must come from the same build, otherwise the wire format or the balancing may differ. */
function buildId(): string {
  if (process.env.ROTBOX_BUILD) return process.env.ROTBOX_BUILD;
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'dev'; }
}

const proxy = { '/ws': { target: `ws://127.0.0.1:${process.env.ROTBOX_SERVER_PORT ?? 8080}`, ws: true } };

export default defineConfig(({ isSsrBuild }) => ({
  define: { __BUILD__: JSON.stringify(buildId()) },
  server: { proxy },
  preview: { proxy },
  // The server becomes one single file without node_modules
  ssr: { noExternal: true },
  build: isSsrBuild ? { target: 'node22', copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'server.mjs' } } } : {},
}));
