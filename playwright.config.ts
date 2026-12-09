import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/lve/',
    reuseExistingServer: true,
    timeout: 120_000
  },
  projects: [
    { name: 'mobile-360x800', use: { viewport: { width: 360, height: 800 } } },
    { name: 'tablet-800x600', use: { viewport: { width: 800, height: 600 } } },
    { name: 'desktop-1440x900', use: { viewport: { width: 1440, height: 900 } } }
  ]
});
