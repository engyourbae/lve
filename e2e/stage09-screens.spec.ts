import { test, expect } from '@playwright/test';
import { unlockAll } from './helpers06';

/** Layar Challenge (Stage 09 A) di 844×350: tata letak, sentuh ≥ 48px, keyboard, dan screenshot docs/qa-screenshots/stage09-*.png. */
const OUT = 'docs/qa-screenshots';

test('layar Challenge: kartu tidak terpotong, target sentuh ≥ 48px, aria-label, keyboard', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.getByRole('button', { name: 'Challenge' }).click();
  await expect(page.getByRole('heading', { name: 'Challenge' })).toBeVisible();
  const cards = page.locator('button[data-challenge]');
  expect(await cards.count()).toBeGreaterThanOrEqual(8);
  for (const c of await cards.all()) {
    await expect(c).toHaveAttribute('aria-label', /Tantangan \d+/);
    const b = (await c.boundingBox())!;
    expect(b.y + b.height, 'kartu terpotong di bawah').toBeLessThanOrEqual(350.5);
    expect(b.height).toBeGreaterThanOrEqual(47.5);
  }
  for (const el of await page.locator('.page__head .btn').all()) expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  await expect(page.locator(':focus')).toHaveAttribute('data-challenge', /.+/);   // fokus awal di tantangan terbuka
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/stage09-challenge.png` });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Aturan khusus');
  await page.keyboard.press('Escape');
  await expect(page.locator(':focus')).toHaveAttribute('data-challenge', /.+/);   // fokus kembali ke kartu
});

test('tantangan 1 dimainkan: briefing → kartu → papan tampil; screenshot', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.getByRole('button', { name: 'Challenge' }).click();
  await page.locator('button[data-challenge="c1"]').click();
  await page.getByRole('button', { name: /Lihat kartu|Pilih kartu/ }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/stage09-challenge-main.png` });
});
