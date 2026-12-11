import { test, expect } from '@playwright/test';
import { startStage } from './helpers06';

/**
 * FPS dengan 5 lajur penuh + 12 zombie (?qa=perf). Di CI headless (renderer perangkat lunak) angkanya tidak mewakili HP;
 * ukur di HP menengah dengan: LVE_MIN_FPS=50 npx playwright test --project=phone-844x350 perf
 * Tanpa LVE_MIN_FPS hanya melaporkan angka dan menegaskan permainan tetap berjalan (>5 fps).
 */
test('FPS 5 lajur penuh + 12 zombie', async ({ page }) => {
  await startStage(page, /Hujan/, '?qa=perf');
  await page.waitForTimeout(1500);
  const fps = await page.evaluate(() => new Promise<number>((resolve) => {
    let n = 0; const t0 = performance.now();
    const tick = (t: number) => { n++; if (t - t0 >= 5000) resolve((n * 1000) / (t - t0)); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  console.log(`[perf] fps=${fps.toFixed(1)}`);
  test.info().annotations.push({ type: 'fps', description: fps.toFixed(1) });
  expect(fps).toBeGreaterThan(Number(process.env.LVE_MIN_FPS ?? 5));
});
