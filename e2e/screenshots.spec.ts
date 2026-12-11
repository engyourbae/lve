import { test } from '@playwright/test';
import { startStage, unlockAll } from './helpers06';

/**
 * Screenshot game ASLI (Phaser + HUD) 844×350 untuk dokumentasi Stage 06/07.
 * Jalankan: npx playwright test --project=phone-844x350 screenshots
 * Hasil: docs/qa-screenshots/stage06-<lingkungan>.png dan stage07-*.png
 */
const OUT = 'docs/qa-screenshots';
const ENVS: [string, RegExp][] = [['halaman', /Halaman/], ['belakang', /Belakang|Sore/], ['tanahbasah', /Tanah Basah/], ['malam', /Malam/], ['kabut', /Kabut/], ['hujan', /Hujan/], ['bos', /Arena Bos|Bos/]];

test('peta level + pilih kartu (stage07)', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/stage07-peta-level.png` });
  await page.locator('.stage-card').nth(3).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/stage07-briefing.png` });
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/stage07-pilih-kartu.png` });
});

for (const [id, re] of ENVS) {
  test(`game asli: ${id}`, async ({ page }) => {
    await startStage(page, re, '?qa=perf');       // ?qa=perf mengisi papan agar efek terlihat
    await page.waitForTimeout(4500);
    await page.screenshot({ path: `${OUT}/stage06-${id}.png` });
    await page.screenshot({ path: `${OUT}/stage07-level-${id}.png` });
  });
}
