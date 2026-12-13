import { expect, test } from '@playwright/test';

test('Tentang, Privasi, Kredit dari Pengaturan', async ({ page }) => {
  await page.goto('/lve/');
  for (const [name, title] of [['Tentang', 'Tentang'], ['Privasi', 'Privasi'], ['Kredit dan lisensi', 'Kredit dan lisensi']] as const) {
    await page.locator('#settings-trigger').click();
    await page.locator('#settings-panel').getByRole('button', { name, exact: true }).click();
    const d = page.getByRole('dialog', { name: title });
    await expect(d).toContainText('© 2026 engyourbae');
    if (name === 'Privasi') await page.screenshot({ path: 'docs/qa-screenshots/stage10-r3-privasi-844x350.png' });
    await d.getByRole('button', { name: 'Tutup' }).click();
  }
});

test('penyimpanan diblokir memberi tahu dan bisa lanjut', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('x', 'SecurityError'); }; });
  await page.goto('/lve/');
  const d = page.getByRole('dialog', { name: 'Progres tidak bisa disimpan' });
  await expect(d.getByRole('button', { name: 'Coba lagi' })).toBeVisible();
  await page.screenshot({ path: 'docs/qa-screenshots/stage10-r3-penyimpanan-844x350.png' });
  await d.getByRole('button', { name: 'Lanjut tanpa menyimpan' }).click();
  await expect(page.getByRole('button', { name: /Main/ })).toBeVisible();
});

test('canvas tidak tersedia', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/lve/');
  await expect(page.getByRole('alert')).toContainText('Canvas tidak tersedia');
  await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeVisible();
});

test('skrip utama gagal dimuat', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.route('**/assets/index-*.js', (r) => r.abort());
  await page.goto('/lve/');
  await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeVisible();
  await ctx.close();
});
