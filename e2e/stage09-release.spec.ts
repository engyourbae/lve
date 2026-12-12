import { test, expect, type Page } from '@playwright/test';
import { unlockAll } from './helpers06';

/**
 * Stage 09 Bagian B (rilis) di landscape pendek 844×350:
 * keyboard, reset/ekspor/impor progres, offline PWA, ketahanan progres terhadap cache service worker.
 * Dijalankan terhadap build produksi (`npm run build` + preview), jadi service worker aktif.
 */
const focusText = (page: Page) => page.locator(':focus');
const progressOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('lve.progress.v1') ?? 'null'));

test('alur inti hanya dengan keyboard: judul → peta → briefing → kartu → main; Escape mengembalikan fokus', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await expect(focusText(page)).toContainText('Main · Adventure');
  await page.keyboard.press('Tab');
  await expect(focusText(page)).toContainText('Survival');
  await page.keyboard.press('Shift+Tab');
  await expect(focusText(page)).toContainText('Main · Adventure');

  await page.keyboard.press('Enter');
  await expect(focusText(page)).toHaveClass(/stage-card/);
  await page.keyboard.press('Enter');                      // buka briefing
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible();
  await page.keyboard.press('Escape');                     // tutup → fokus kembali ke kartu
  await expect(dlg).toHaveCount(0);
  await expect(focusText(page)).toHaveClass(/stage-card/);

  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');                      // tombol utama briefing berfokus awal ("Pilih kartu")
  await expect(focusText(page)).toContainText('Mulai');    // layar kartu memfokuskan Mulai
  await page.keyboard.press('Enter');
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.press('Enter');
  await expect(page.locator('canvas')).toBeVisible();
});

test('Pengaturan lewat keyboard: fokus terkunci di panel (Tab berputar), Escape kembali ke pemicu', async ({ page }) => {
  await page.goto('/lve/');
  await page.locator('#settings-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#settings-panel')).toBeVisible();
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#settings-panel')), `Tab ke-${i + 1} keluar panel`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#settings-panel')).toBeHidden();
  await expect(page.locator('#settings-trigger')).toBeFocused();
});

test('Reset progres: konfirmasi wajib; batal/Escape tidak menghapus; konfirmasi menghapus dan kembali ke judul; pengaturan tetap', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.locator('#settings-trigger').click();
  await page.locator('#settings-panel input[type=range]').first().fill('33');
  await page.getByRole('button', { name: 'Reset progres' }).click();
  const dlg = page.getByRole('dialog', { name: 'Reset progres?' });
  await expect(dlg).toBeVisible();
  await expect(page.getByRole('button', { name: 'Batal' })).toBeFocused();
  await page.keyboard.press('Escape');
  expect(Object.keys((await progressOf(page)).levels).length).toBeGreaterThan(0);
  await page.locator('#settings-trigger').click();
  await page.getByRole('button', { name: 'Reset progres' }).click();
  await page.getByRole('button', { name: 'Ya, hapus progres' }).click();
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  await expect(page.locator('.toast--global')).toContainText('Progres direset');
  expect((await progressOf(page)).levels).toEqual({});
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lve.settings.v1')!).masterVolume)).toBe(33);
});

test('Ekspor lalu Impor memulihkan progres; teks rusak ditolak dengan pesan', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  const before = await progressOf(page);
  await page.locator('#settings-trigger').click();
  await page.getByRole('button', { name: 'Ekspor' }).click();
  const text = await page.getByRole('textbox', { name: 'Teks progres untuk disalin' }).inputValue();
  expect(text).toMatch(/^LVE1\./);
  await page.getByRole('button', { name: 'Tutup' }).click();

  await page.locator('#settings-trigger').click();
  await page.getByRole('button', { name: 'Reset progres' }).click();
  await page.getByRole('button', { name: 'Ya, hapus progres' }).click();
  expect((await progressOf(page)).levels).toEqual({});

  await page.locator('#settings-trigger').click();
  await page.getByRole('button', { name: 'Impor' }).click();
  const box = page.getByRole('textbox', { name: 'Tempel teks progres' });
  await box.fill(text.slice(0, -6));                       // terpotong
  await page.getByRole('button', { name: 'Impor', exact: true }).last().click();
  await expect(page.getByRole('alert')).toContainText(/rusak|terpotong|checksum/i);
  await box.fill(text);
  await page.getByRole('button', { name: 'Impor', exact: true }).last().click();
  await page.getByRole('button', { name: 'Ya, ganti progres' }).click();
  await expect(page.locator('.toast--global')).toContainText('berhasil diimpor');
  expect((await progressOf(page)).levels).toEqual(before.levels);
});

test('PWA: setelah muat pertama, aplikasi dan progres tetap jalan saat offline', async ({ page, context }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();                                      // reload agar halaman dikendalikan service worker
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.stage-card[data-status="done"]').first()).toBeVisible();   // progres terbaca offline
  await page.getByRole('button', { name: /← Menu/ }).click();
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.locator('canvas')).toBeVisible();      // game (chunk Phaser) termuat dari cache
  await context.setOffline(false);
});

test('membersihkan cache dan service worker (seperti pembaruan versi) tidak menghapus progres tersimpan', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  const before = await progressOf(page);
  await page.evaluate(async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  expect(await progressOf(page)).toEqual(before);
});
