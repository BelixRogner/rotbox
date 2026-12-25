import { defineConfig } from '@playwright/test';
import { ports } from './tests/e2e/ports.mjs';

// Uses the installed Chrome. ROTBOX_URL tests a published version instead of the local build.
const url = process.env.ROTBOX_URL;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // They mostly wait for frames, but more of them disturb each other. GitHub's machines have 4 cores.
  workers: process.env.CI ? 3 : 4,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: url ?? `http://127.0.0.1:${ports.web}`,
    channel: 'chrome',
    locale: 'en-US',
    viewport: { width: 1920, height: 1080 },
    launchOptions: {
      // Scrollbars are shown like in a real window, tests/e2e/viewport.spec.ts looks for them
      ignoreDefaultArgs: ['--hide-scrollbars'],
      // Putting the page together on the graphics card is slow where there is none, 1 instead of 60 frames per second on GitHub
      args: ['--disable-gpu-compositing', ...(process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'])],
    },
  },
  // Waits for its turn when others are testing, so it may take a while until it is ready
  webServer: url ? undefined : {
    command: 'node tests/e2e/serve.mjs', wait: { stdout: /READY/ }, timeout: 60 * 60_000, gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
  },
});
