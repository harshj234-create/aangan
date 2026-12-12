import { defineConfig, devices } from '@playwright/test';

// Journey tests on the web build at iPhone size. Run: npm run e2e (starts Expo web if it isn't running).
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  use: { baseURL: 'http://localhost:8082', ...devices['iPhone 13'], browserName: 'chromium', trace: 'off' },
  // Always demo mode: blank Supabase keys so tests never touch the live project, even when .env is set.
  webServer: { command: 'EXPO_PUBLIC_SUPABASE_URL= EXPO_PUBLIC_SUPABASE_ANON_KEY= npx expo start --web --port 8082', url: 'http://localhost:8082', reuseExistingServer: true, timeout: 180_000 },
});
