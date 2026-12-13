import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

// Same journeys on a laptop screen (the desktop web layout). Run: npx playwright test -c playwright.desktop.config.ts
export default defineConfig({
  ...base,
  use: { ...base.use, ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, browserName: 'chromium', trace: 'off' },
});
