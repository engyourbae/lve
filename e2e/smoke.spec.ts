import { test, expect } from '@playwright/test';

test('boot, canvas, copyright, settings, tanpa error konsol', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  const failed: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });

  await page.goto('/lve/');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('© 2026 engyourbae')).toBeVisible();

  const trigger = page.getByRole('button', { name: 'Pengaturan' });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();

  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});
