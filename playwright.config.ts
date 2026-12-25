import { defineConfig } from '@playwright/test';

// Uses the installed Chrome. ROTBOX_URL tests a published version instead of the local build.
const url = process.env.ROTBOX_URL;
// Nobody waits a whole minute for the end of a pause here
const env = { ROTBOX_SERVER_PORT: '18081', ROTBOX_BUILD: 'e2e' };
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: url ?? 'http://localhost:4178',
    channel: 'chrome',
    locale: 'en-US',
    viewport: { width: 1920, height: 1080 },
    // GitHub's machines have no graphics card
    // Scrollbars are shown like in a real window, tests/e2e/viewport.spec.ts looks for them
    launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] },
  },
  webServer: url ? undefined : [
    { command: 'npm run build:server && node dist-server/server.mjs', url: 'http://127.0.0.1:18081/healthz', env: { ...env, PORT: '18081', PAUSE_SECONDS: '12' }, reuseExistingServer: false },
    { command: 'npm run build:client && npx vite preview --port 4178 --strictPort', port: 4178, env, reuseExistingServer: false },
  ],
});
