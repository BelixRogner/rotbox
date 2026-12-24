import { defineConfig } from '@playwright/test';

// Nutzt das installierte Chrome. ROTBOX_URL testet statt des lokalen Builds eine veröffentlichte Version.
const url = process.env.ROTBOX_URL;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 40_000,
  workers: 1,
  use: {
    baseURL: url ?? 'http://localhost:4178',
    channel: 'chrome',
    viewport: { width: 1920, height: 1080 },
    launchOptions: { args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] },
  },
  webServer: url ? undefined : { command: 'npm run build && npx vite preview --port 4178 --strictPort', port: 4178, reuseExistingServer: false },
});
