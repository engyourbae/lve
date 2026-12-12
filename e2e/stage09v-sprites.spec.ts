import { test, expect } from '@playwright/test';
import { startStage } from './helpers06';

type Row = { key: string; side: number; over128: number; margin: number };

test('tidak ada piksel buram dalam 2px dari tepi kanvas sprite; papan 844×350', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 350 });
  await startStage(page, undefined, '?qa=sprites');
  await page.waitForFunction(() => '__lveSprites' in window, undefined, { timeout: 30000 });
  const rows = await page.evaluate(() => (window as unknown as { __lveSprites: Row[] }).__lveSprites);
  console.table(rows);
  expect(rows.filter((r) => r.margin < 2)).toEqual([]);
});
