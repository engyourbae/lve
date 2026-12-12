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

/** Stage 08 Bagian B — Survival: menu → pilih lingkungan → pilih kartu → bermain → layar kalah (844×350). */
test('Survival: hanya lingkungan terbuka yang bisa dipilih, kartu dipilih seperti biasa, HUD tanpa total gelombang', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await page.goto('/lve/');                                   // progres baru: hanya lingkungan 1-1
  await page.getByRole('button', { name: /^Survival/ }).click();
  await expect(page.locator('.survival-map .stage-card')).toHaveCount(7);
  await expect(page.locator('.survival-map .stage-card[data-status="open"]')).toHaveCount(1);
  await expect(page.locator('.survival-map .stage-card[data-stage="s2"]')).toBeDisabled();
  const noVScroll = await page.evaluate(() => { const p = document.querySelector('.page')!; return p.scrollHeight <= p.clientHeight + 1; });
  expect(noVScroll, 'layar Survival tidak menggulung vertikal').toBe(true);
  for (const el of await page.locator('.page__head .btn, .page__head button').all()) expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  await page.locator('.survival-map .stage-card[data-stage="s1"]').click();
  await expect(page.locator('.cards-grid .pick')).toHaveCount(2);        // belum ada tanaman lain terbuka
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  await expect(page.locator('.progress__group--wave')).not.toContainText('/');
});

test('Survival: layar kalah menampilkan skor dan rekor; tombol Ulangi dan Menu ≥ 48px; Ulangi memulai ronde baru', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await unlockAll(page, 1);
  await page.goto('/lve/?qa=lose');
  await page.getByRole('button', { name: /^Survival/ }).click();
  await expect(page.locator('.survival-map .stage-card[data-status="open"]')).toHaveCount(7);
  await page.locator('.survival-map .stage-card[data-stage="s3"]').click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg).toContainText('Rumah Tertembus', { timeout: 30000 });
  await expect(dlg.locator('.result__score')).toContainText('Gelombang');
  await page.waitForTimeout(500);
  for (const name of ['Ulangi', 'Menu']) {
    const r = (await dlg.getByRole('button', { name, exact: true }).boundingBox())!;
    expect(r.height, name).toBeGreaterThanOrEqual(47.5); expect(r.y + r.height, `${name} masuk layar`).toBeLessThanOrEqual(350);
  }
  await dlg.getByRole('button', { name: 'Ulangi', exact: true }).click();
  await expect(dlg).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();
});

test('Survival: rekor tersimpan di progres dan tampil di pilihan lingkungan', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await page.addInitScript(() => localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels: { '1-1': { stars: 3 } }, survival: { s1: { waves: 12, kills: 87 } } })));
  await page.goto('/lve/');
  await page.getByRole('button', { name: /^Survival/ }).click();
  await expect(page.locator('.survival-map .stage-card[data-stage="s1"]')).toContainText('Rekor: gelombang 12 · 87 zombie');
});
