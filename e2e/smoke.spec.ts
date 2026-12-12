import { test, expect } from '@playwright/test';

test('alur inti: judul → pilih lingkungan → pratinjau → jeda, tanpa error', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  const failed: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });

  await page.goto('/lve/');
  await expect(page.getByRole('heading', { name: 'LvE' })).toBeVisible();
  await expect(page.locator('.footer').getByText('© 2026 engyourbae')).toBeVisible();

  // dropdown pengaturan: buka, Escape, fokus kembali
  const trigger = page.locator('#settings-trigger');
  await trigger.click();
  await expect(page.locator('#settings-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#settings-panel')).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').nth(0).click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Lewati' }).click();

  await page.locator('.card[data-plant="barabiji"]').click();
  await expect(page.locator('.card[data-plant="barabiji"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.card[data-plant="barabiji"]')).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: 'Jeda permainan' }).click();
  await expect(page.locator('.overlay [role=dialog]')).toBeVisible();

  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});
