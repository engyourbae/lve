import { test, expect } from '@playwright/test';
import { unlockAll } from './helpers06';

/** Stage 08 Bagian C (polish) di landscape pendek 844×350. Screenshot: docs/qa-screenshots/stage08c-*.png */
const OUT = 'docs/qa-screenshots';

test('peta level: level baru diberi pita + animasi, komentar Wak We muat tanpa gulir vertikal; reduced motion mematikan animasi', async ({ page }) => {
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  const fresh = page.locator('.stage-card.is-new');
  await expect(fresh).toHaveCount(1);
  await expect(fresh).toHaveAttribute('data-level', '1-1');
  await expect(fresh.locator('.stage-card__new')).toHaveText('Baru');
  expect(await fresh.evaluate((n) => getComputedStyle(n).animationName)).toContain('levelPop');
  const say = page.locator('.wakwe-say');
  await expect(say).toContainText('Wak We');
  const r = (await say.boundingBox())!;
  expect(r.y + r.height).toBeLessThanOrEqual(350); expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(844.5);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/stage08c-peta-level-baru.png` });
  expect(await page.evaluate(() => { const p = document.querySelector('.page')!; return p.scrollHeight <= p.clientHeight + 1; }), 'peta tidak menggulung vertikal').toBe(true);
  for (const el of await page.locator('.stage-card').all()) { const b = (await el.boundingBox())!; expect(b.y + b.height, 'kartu terpotong').toBeLessThanOrEqual(350.5); }
  for (const el of await page.locator('.page__head .btn').all()) expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  // kunjungan kedua: tidak lagi "baru"
  await page.getByRole('button', { name: /← Menu/ }).click();
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.stage-card.is-new')).toHaveCount(0);
});

test('reduced motion: level baru tetap bertanda "Baru" tetapi tanpa animasi', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  const fresh = page.locator('.stage-card.is-new');
  await expect(fresh.locator('.stage-card__new')).toBeVisible();
  expect(await fresh.evaluate((n) => getComputedStyle(n).animationName)).toBe('none');
});

test('komentar Wak We berubah sesuai progres', async ({ page }) => {
  await unlockAll(page, 2);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.wakwe-say')).toContainText('2-7');
});

test('pengenalan tanaman/zombie baru: muncul sekali sebelum papan ada, bisa dilewati, tombol ≥ 48px', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('lve.progress.v1')) localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels: { '1-1': { stars: 3 } } })); });
  const toCards = async (): Promise<void> => {
    await page.goto('/lve/');
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await page.locator('.stage-card[data-level="1-2"]').click();
    await page.getByRole('button', { name: 'Pilih kartu' }).click();
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  };
  await toCards();
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg).toContainText('Tanaman baru: PakuPerisai');
  await page.waitForTimeout(500);
  expect(await page.locator('canvas').count(), 'papan belum ada saat pengenalan').toBe(0);
  for (const name of ['Lewati', 'Kembali', 'Lanjut']) {
    const b = (await dlg.getByRole('button', { name, exact: true }).boundingBox())!;
    expect(b.height, name).toBeGreaterThanOrEqual(47.5); expect(b.y + b.height, `${name} masuk layar`).toBeLessThanOrEqual(350);
  }
  const box = (await dlg.boundingBox())!; expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(350.5);
  await page.screenshot({ path: `${OUT}/stage08c-kenalan.png` });
  await dlg.getByRole('button', { name: 'Lanjut', exact: true }).click();
  await expect(dlg).toContainText('Zombie baru: Udin');
  await dlg.getByRole('button', { name: 'Mulai bermain', exact: true }).click();
  await page.locator('canvas').waitFor();
  // sekali saja: ulang dari awal (progres tersimpan) → langsung bermain
  await toCards();
  await page.locator('canvas').waitFor();
  await expect(page.locator('.overlay [role=dialog]').filter({ hasText: 'Kenalan Dulu' })).toHaveCount(0);
});

test('ensiklopedia hanya menampilkan yang sudah dibuka; tombol Tutup terlihat', async ({ page }) => {
  await page.goto('/lve/');
  await page.getByRole('button', { name: /^Ensiklopedia/ }).click();
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg.locator('#ency-plants')).toHaveText('Tanaman (2 dari 10)');
  await expect(dlg.locator('#ency-zombies')).toHaveText('Zombie (1 dari 12)');
  await expect(dlg).not.toContainText('Bos Kampung');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/stage08c-ensiklopedia-awal.png` });
  const close = (await dlg.getByRole('button', { name: 'Tutup', exact: true }).boundingBox())!;
  expect(close.height).toBeGreaterThanOrEqual(47.5); expect(close.y + close.height).toBeLessThanOrEqual(350);
});

test('ensiklopedia penuh setelah semua level selesai', async ({ page }) => {
  await unlockAll(page, 2);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /^Ensiklopedia/ }).click();
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg.locator('#ency-plants')).toHaveText('Tanaman (10 dari 10)');
  await expect(dlg.locator('#ency-zombies')).toHaveText('Zombie (12 dari 12)');
  await expect(dlg.locator('[data-entry="zombie:boskampung"]')).toHaveCount(1);
});
