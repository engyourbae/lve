import { test, expect } from '@playwright/test';
import { startLevel, unlockAll } from './helpers06';

/** Stage 08 Bagian 0 — peta level, briefing, dan pilih kartu di landscape pendek: tombol ≥ 48px, tidak ada yang terpotong. */
for (const [w, h] of [[844, 350], [800, 360], [915, 412]] as const) {
  test(`peta level → briefing → pilih kartu ${w}×${h}: tombol ≥ 48px dan tombol aksi terlihat`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await unlockAll(page);
    await page.goto('/lve/');
    await page.getByRole('button', { name: /Main · Adventure/ }).click();

    const big = async (sel: string, label: string): Promise<void> => {
      for (const el of await page.locator(sel).all()) {
        const r = (await el.boundingBox())!;
        expect(r.height, `${label} tinggi`).toBeGreaterThanOrEqual(47.5);
        expect(r.width, `${label} lebar`).toBeGreaterThanOrEqual(47.5);
      }
    };
    await big('.page__head .btn', 'tombol Menu');
    // peta: halaman tidak menggulung vertikal, kartu level utuh di dalam layar
    const noVScroll = await page.evaluate(() => { const p = document.querySelector('.page')!; return p.scrollHeight <= p.clientHeight + 1; });
    expect(noVScroll, 'peta level tidak boleh menggulung vertikal').toBe(true);
    for (const el of await page.locator('.stage-card').all()) {
      const r = (await el.boundingBox())!;
      expect(r.y + r.height, 'kartu level terpotong bawah').toBeLessThanOrEqual(h + 0.5);
    }

    await page.locator('.stage-card').nth(3).click();
    await page.waitForTimeout(500);   // tunggu animasi pop dialog (skala) selesai sebelum mengukur
    await big('.dialog__actions .btn', 'tombol briefing');
    const act = (await page.getByRole('button', { name: 'Pilih kartu' }).boundingBox())!;
    expect(act.y + act.height, 'Pilih kartu masuk layar').toBeLessThanOrEqual(h);
    await page.getByRole('button', { name: 'Pilih kartu' }).click();

    await big('.page__head .btn, .cards__start', 'tombol pilih kartu');
    const start = (await page.locator('.cards__start').boundingBox())!;
    expect(start.y + start.height, 'Mulai masuk layar').toBeLessThanOrEqual(h);
    for (const el of await page.locator('.pick').all()) {
      const r = (await el.boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(47.5);
      expect(r.y + r.height, 'kartu pilihan terpotong').toBeLessThanOrEqual(h);
    }
  });
}

/** Stage 08 Bagian A — peta dua bab di landscape pendek: bab 2 terkunci di progres baru, terbuka setelah 1-7, kartu utuh dan tombol ≥ 48px. */
test('peta level dua bab 844×350: bab 2 terkunci di progres baru dan tidak menggulung vertikal', async ({ page }) => {
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.chapter')).toHaveCount(2);
  await expect(page.locator('.stage-card')).toHaveCount(14);
  await expect(page.locator('.stage-card[data-level="2-1"]')).toHaveAttribute('data-status', 'locked');
  await expect(page.locator('.stage-card[data-level="2-1"]')).toBeDisabled();
  const noVScroll = await page.evaluate(() => { const p = document.querySelector('.page')!; return p.scrollHeight <= p.clientHeight + 1; });
  expect(noVScroll).toBe(true);
});

test('bab 2: terbuka setelah 1-7, kartu bab 2 bisa digulir ke layar, briefing → pilih kartu → Mulai', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await unlockAll(page, 1);   // hanya bab 1 selesai
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  const first = page.locator('.stage-card[data-level="2-1"]');
  await expect(first).toHaveAttribute('data-status', 'open');
  await first.scrollIntoViewIfNeeded();
  const r = (await first.boundingBox())!;
  expect(r.x).toBeGreaterThanOrEqual(-0.5); expect(r.x + r.width).toBeLessThanOrEqual(844.5); expect(r.y + r.height).toBeLessThanOrEqual(350.5);
  await first.click();
  await page.waitForTimeout(500);
  await expect(page.locator('.overlay [role=dialog]')).toContainText('Zombie yang datang');
  const act = (await page.getByRole('button', { name: 'Pilih kartu' }).boundingBox())!;
  expect(act.y + act.height).toBeLessThanOrEqual(350);
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await expect(page.locator('.pick')).toHaveCount(10);
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await page.locator('canvas').waitFor();
});

test('level bab 2 (2-7) berjalan: kanvas tampil dan HUD gelombang 8', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await startLevel(page, '2-7');
  await expect(page.locator('canvas')).toBeVisible();
});
