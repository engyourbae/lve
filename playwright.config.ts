import { defineConfig } from '@playwright/test';

/** Opsional: pakai Chromium yang sudah terpasang (mis. sandbox tanpa jaringan / versi Playwright beda). Tanpa env ini perilaku default. */
const exe = process.env.LVE_CHROME_EXE;
const launch = exe ? { launchOptions: { executablePath: exe, args: ['--no-sandbox'] } } : {};

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', ...launch },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/lve/',
    reuseExistingServer: true,
    timeout: 120_000
  },
  projects: [
    { name: 'phone-844x350', testMatch: /stage(0[689]|10).*\.spec\.ts|perf\.spec\.ts|screenshots\.spec\.ts/, use: { viewport: { width: 844, height: 350 }, hasTouch: true } },
    { name: 'mobile-360x800', testIgnore: /stage(0[689]|10)|perf|screenshots/, use: { viewport: { width: 360, height: 800 } } },
    { name: 'tablet-800x600', testIgnore: /stage(0[689]|10)|perf|screenshots/, use: { viewport: { width: 800, height: 600 } } },
    { name: 'desktop-1440x900', testIgnore: /stage(0[689]|10)|perf|screenshots/, use: { viewport: { width: 1440, height: 900 } } }
  ]
});
