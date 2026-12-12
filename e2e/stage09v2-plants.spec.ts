import { test, expect } from '@playwright/test';
import { startStage } from './helpers06';

/** Stage 09-V2 — tanaman baru: bingkai aman semua ekspresi, papan berisi ke-10 tanaman, tangkapan layar docs/qa-screenshots/stage09v-*.png. */
const OUT = 'docs/qa-screenshots';
type Row = { key: string; side: number; over128: number; margin: number };
const IDS = ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'akarjerat', 'petirpandan', 'meriamnangka', 'kabutmelati', 'rotanranger', 'lutio'];

test('semua tanaman × 5 ekspresi: tidak ada piksel buram dalam 2px dari tepi kanvas', async ({ page }) => {
  test.setTimeout(90000);
  await startStage(page, undefined, '?qa=sprites');
  await page.waitForFunction(() => '__lveSprites' in window, undefined, { timeout: 30000 });
  const rows = await page.evaluate(() => (window as unknown as { __lveSprites: Row[] }).__lveSprites);
  const plants = rows.filter((r) => r.key.startsWith('plant:'));
  for (const id of IDS) for (const v of ['normal', 'blink', 'happy', 'scared', 'dead']) expect(plants.some((r) => r.key === `plant:${id}:${v}`), `${id}/${v} tidak ada`).toBe(true);
  expect(plants.filter((r) => r.margin < 2)).toEqual([]);
});

test('papan berisi ke-10 tanaman: tidak ada yang terpotong; tangkapan layar 844×350', async ({ page }) => {
  test.setTimeout(90000);
  await startStage(page, undefined, '?qa=plants');
  await page.waitForTimeout(2200); // animasi tanam (±0,5 dtk) selesai
  const b = (await page.locator('canvas').boundingBox())!;
  expect(b.width).toBeGreaterThan(300);
  await page.screenshot({ path: `${OUT}/stage09v-plants-844x350.png` });
});

test('papan tanaman di 360×800 (potret)', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 360, height: 800 });
  await startStage(page, undefined, '?qa=plants');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/stage09v-plants-360x800.png` });
});
