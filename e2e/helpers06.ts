import type { Page } from '@playwright/test';

/**
 * Potret memunculkan overlay "putar perangkat" yang menutupi tombol, jadi navigasi dilakukan
 * dalam landscape lalu ukuran semula dikembalikan.
 */
async function inLandscape(page: Page, navigate: () => Promise<void>): Promise<void> {
  const size = page.viewportSize();
  const portrait = size !== null && size.height > size.width;
  if (portrait) await page.setViewportSize({ width: size.height, height: size.width });
  await navigate();
  if (portrait) await page.setViewportSize(size);
}

/** Buka level untuk lingkungan tertentu (nama kartu di layar Stage) dan lewati tutorial. */
export async function startStage(page: Page, envName: string | RegExp = /Halaman|Siang/, query = ''): Promise<void> {
  await unlockAll(page);
  await inLandscape(page, async () => {
    await page.goto(`/lve/${query}`);
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await page.locator('.stage-card').filter({ hasText: envName }).first().click();
    await page.getByRole('button', { name: 'Pilih kartu' }).click();   // briefing → layar pilih kartu
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
    const skip = page.getByRole('button', { name: 'Lewati' });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.locator('canvas').waitFor();
  });
}

/** Isi progres tersimpan agar semua level terbuka (untuk uji per lingkungan). */
export async function unlockAll(page: Page, chapters: 1 | 2 = 1): Promise<void> {
  await page.addInitScript((ch) => {
    const levels: Record<string, { stars: number }> = {};
    for (let i = 1; i <= 7; i++) levels[`1-${i}`] = { stars: 3 };
    // chapters = 2 → bab 2 juga terbuka (2-1…2-6 selesai, jadi 2-7 terbuka)
    if (ch === 2) for (let i = 1; i <= 6; i++) levels[`2-${i}`] = { stars: 2 };
    // seen: semua pengenalan dan penanda "level baru" dianggap sudah dilihat, supaya dialog Kenalan Dulu dan animasi peta tidak mengganggu uji lain
    const plants = ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'akarjerat', 'petirpandan', 'meriamnangka', 'kabutmelati', 'rotanranger', 'lutio'];
    const zombies = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'boskampung'];
    const lv: string[] = [];
    for (const c of [1, 2]) for (let i = 1; i <= 7; i++) lv.push(`level:${c}-${i}`);
    const seen = [...plants.map((x) => `plant:${x}`), ...zombies.map((x) => `zombie:${x}`), ...lv];
    if (!localStorage.getItem('lve.progress.v1')) localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels, seen }));
  }, chapters);
}

/** Mulai level tertentu lewat id (mis. '2-3'): peta → briefing → pilih kartu → Mulai. */
export async function startLevel(page: Page, levelId: string, query = ''): Promise<void> {
  await unlockAll(page, 2);
  await inLandscape(page, async () => {
    await page.goto(`/lve/${query}`);
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await page.locator(`.stage-card[data-level="${levelId}"]`).scrollIntoViewIfNeeded();
    await page.locator(`.stage-card[data-level="${levelId}"]`).click();
    await page.getByRole('button', { name: 'Pilih kartu' }).click();
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
    const skip = page.getByRole('button', { name: 'Lewati' });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.locator('canvas').waitFor();
  });
}

export interface Box { x: number; y: number; width: number; height: number }

/** Tata letak papan (koordinat halaman) dari pengait QA di scene (butuh ?qa=...). */
export async function boardRect(page: Page): Promise<{ box: Box; x0: number; y0: number; boardW: number; boardH: number; cw: number; ch: number }> {
  const box = (await page.locator('canvas').boundingBox())!;
  const l = await page.evaluate(() => (window as unknown as { __lveQa: { layout(): Record<string, number> } }).__lveQa.layout());
  return { box, x0: box.x + l.x0!, y0: box.y + l.y0!, boardW: l.boardW!, boardH: l.boardH!, cw: l.cw!, ch: l.ch! };
}

export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
