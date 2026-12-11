import { defineConfig, devices } from '@playwright/test';

// Journey tests on the web build at iPhone size. Run: npm run e2e (starts Expo web if it isn't running).
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  use: { baseURL: 'http://localhost:8081', ...devices['iPhone 13'], browserName: 'chromium', trace: 'off' },
  webServer: { command: 'npx expo start --web --port 8081', url: 'http://localhost:8081', reuseExistingServer: true, timeout: 180_000 },
});
