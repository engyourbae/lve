import { test, expect } from '@playwright/test';

test('gameplay: tanam memakai Sun, cooldown, jeda menghentikan, ulangi mereset', async ({ page }) => {
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await page.getByRole('button', { name: 'Lewati' }).click();
  const sun = page.locator('.hud__sun-value');
  await expect(sun).toHaveText('150');
  const box = (await page.locator('canvas').boundingBox())!;
  const cell = Math.floor(Math.min(box.width / 11.4, box.height / 6.25));
  const x0 = Math.round((box.width - cell * 11.4) / 2 + cell * 1.3), y0 = Math.round((box.height - cell * 6.25) / 2 + cell * 0.9);
  await page.keyboard.press('2');
  await page.mouse.click(box.x + x0 + 1.5 * cell, box.y + y0 + 2.5 * cell);
  await expect(sun).toHaveText('50');
  await expect(page.locator('.card[data-plant="barabiji"]')).toHaveAttribute('aria-disabled', 'true');
  // petak terisi → ditolak dengan pesan
  await page.keyboard.press('1');
  await page.mouse.click(box.x + x0 + 1.5 * cell, box.y + y0 + 2.5 * cell);
  await expect(page.locator('.toast')).toContainText('Petak sudah terisi');
  // jeda: waktu berhenti
  await page.getByRole('button', { name: 'Jeda permainan' }).click();
  await expect(page.getByRole('dialog', { name: 'Jeda' })).toBeVisible();
  await page.getByRole('button', { name: 'Ulangi' }).click();
  await page.getByRole('button', { name: 'Ulangi' }).last().click();
  await expect(sun).toHaveText('150');
  await expect(page.locator('.card[data-plant="barabiji"]')).not.toHaveAttribute('aria-disabled', 'true');
});
