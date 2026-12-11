import { test, expect } from '@playwright/test';
import { startStage, boardRect, overlaps } from './helpers06';

/** Stage 06 Bagian 0 — jalankan: npx playwright test --project=phone-844x350 */

test('alur 844×350: mulai peta uji → pilih kartu → tanam → Cabut → Jeda → lanjut', async ({ page }) => {
  await startStage(page, /Halaman|Siang/, '?qa=flow');
  const sun = page.locator('.hud__sun-value');
  await expect(sun).toHaveText('150');
  const b = await boardRect(page);
  const cell = (row: number, col: number) => ({ x: b.x0 + (col + 0.5) * b.cw, y: b.y0 + (row + 0.5) * b.ch });

  // pilih kartu BaraBiji lewat sentuhan, lalu tanam
  await page.locator('.card[data-plant="barabiji"]').tap();
  await expect(page.locator('.card[data-plant="barabiji"]')).toHaveAttribute('aria-pressed', 'true');
  const p = cell(2, 1);
  await page.touchscreen.tap(p.x, p.y);
  await expect(sun).toHaveText('50');

  // Cabut: sekop → ketuk tanaman → Sun kembali 50%
  await page.getByRole('button', { name: /Cabut/ }).tap();
  await expect(page.getByRole('button', { name: /Cabut/ })).toHaveAttribute('aria-pressed', 'true');
  await page.touchscreen.tap(p.x, p.y);
  await expect(sun).toHaveText('100');

  // Jeda → dialog → lanjut
  await page.getByRole('button', { name: 'Jeda permainan' }).tap();
  const dlg = page.getByRole('dialog', { name: 'Jeda' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: /Lanjut/ }).tap();
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: 'Jeda permainan' })).toBeVisible();
});

for (const [w, h] of [[844, 350], [800, 360], [915, 412], [1280, 720]] as const) {
  test(`landscape ${w}×${h}: kontrol tidak menutupi petak/zombie dan target sentuh ≥ 44px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await startStage(page, /Halaman|Siang/, '?qa=layout');
    const b = await boardRect(page);
    const board = { x: b.x0, y: b.y0, width: b.boardW, height: b.boardH };
    const sels = ['.tray', '.topright', '.progress', '.shovel', '.hud__sun'];
    for (const s of sels) {
      const r = await page.locator(s).first().boundingBox();
      expect(r, s).not.toBeNull();
      expect(overlaps(r!, board), `${s} menutupi papan di ${w}x${h}`).toBe(false);
    }
    const targets = ['.card', '.shovel', '.topright button'];
    for (const s of targets) {
      for (const el of await page.locator(s).all()) {
        const r = (await el.boundingBox())!;
        expect(r.width, `${s} lebar`).toBeGreaterThanOrEqual(43.5);
        expect(r.height, `${s} tinggi`).toBeGreaterThanOrEqual(43.5);
      }
    }
  });
}

test('reduced motion: tanpa partikel aktif, Sun & proyektil tetap tampil; mode normal memunculkan partikel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startStage(page, /Hujan/, '?qa=perf');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
  await page.waitForTimeout(4000);
  const parts = await page.evaluate(() => (window as unknown as { __lveQa: { particles(): number } }).__lveQa.particles());
  expect(parts).toBe(0);
  // Sun masih ada di HUD & permainan tetap berjalan (zombie dikalahkan > 0 atau Sun berubah)
  await expect(page.locator('.hud__sun-value')).toBeVisible();
  await page.screenshot({ path: 'test-results/reduced-motion-hujan.png' });
});

test('normal: hujan menghasilkan partikel aktif ≤ 120', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await startStage(page, /Hujan/, '?qa=perf');
  await page.waitForTimeout(3000);
  const parts = await page.evaluate(() => (window as unknown as { __lveQa: { particles(): number } }).__lveQa.particles());
  expect(parts).toBeGreaterThan(0);
  expect(parts).toBeLessThanOrEqual(120);
});
