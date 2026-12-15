import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:46231';

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  webServer: {
    command: 'pnpm preview --ignore-lock --host 127.0.0.1 --port 46231',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
});
