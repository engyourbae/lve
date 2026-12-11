import type { Page } from '@playwright/test';

/** Buka peta uji untuk lingkungan tertentu (nama kartu di layar Stage) dan lewati tutorial. */
export async function startStage(page: Page, envName: string | RegExp = /Halaman|Siang/, query = ''): Promise<void> {
  await page.goto(`/lve/${query}`);
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: envName }).first().click();
  await page.getByRole('button', { name: 'Mulai peta uji' }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
}

export interface Box { x: number; y: number; width: number; height: number }

/** Tata letak papan (koordinat halaman) dari pengait QA di scene (butuh ?qa=...). */
export async function boardRect(page: Page): Promise<{ box: Box; x0: number; y0: number; boardW: number; boardH: number; cw: number; ch: number }> {
  const box = (await page.locator('canvas').boundingBox())!;
  const l = await page.evaluate(() => (window as unknown as { __lveQa: { layout(): Record<string, number> } }).__lveQa.layout());
  return { box, x0: box.x + l.x0!, y0: box.y + l.y0!, boardW: l.boardW!, boardH: l.boardH!, cw: l.cw!, ch: l.ch! };
}

export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
