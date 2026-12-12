import { test } from '@playwright/test';
import { startLevel, startStage, unlockAll } from './helpers06';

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

/** Stage 08: peta level bab 1 dan bab 2, pilih kartu, satu level bab 2 (game asli). */
test('peta level bab 1 + bab 2 + pilih kartu + level bab 2 (stage08)', async ({ page }) => {
  await unlockAll(page, 2);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('.chapters')!.scrollLeft = 0; });   // fokus awal menggulir ke level terbuka; tampilkan awal peta
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/stage08-peta-bab1.png` });
  await page.locator('.chapter--2 .chapter__head').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/stage08-peta-bab2.png` });
  await page.locator('.stage-card[data-level="2-4"]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/stage08-briefing-bab2.png` });
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/stage08-pilih-kartu.png` });
});

test('game asli: level bab 2 (2-2 hujan)', async ({ page }) => {
  await startLevel(page, '2-2', '?qa=perf');
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${OUT}/stage08-level-2-2.png` });
});
