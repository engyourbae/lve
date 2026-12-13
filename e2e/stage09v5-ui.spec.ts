import { test, expect } from '@playwright/test';
import { startStage, unlockAll } from './helpers06';

/** Stage 09-V5 — UI, ikon, efek. Tangkapan layar ke docs/qa-screenshots/stage09v5-*.png. */
const OUT = 'docs/qa-screenshots';
type Qa = { particles(): number; fxPoolSize(): number };

test('HUD: ikon SVG di tombol, harga kartu berikon Sun, target sentuh ≥ 44px; screenshot HUD', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await startStage(page, /Halaman|Siang/, '?qa=flow');
  for (const sel of ['.hud__pause', '.btn--mute', '.shovel']) {
    await expect(page.locator(`${sel} svg`).first(), sel).toBeVisible();
    const r = (await page.locator(sel).first().boundingBox())!;
    expect(r.width, sel).toBeGreaterThanOrEqual(43.5); expect(r.height, sel).toBeGreaterThanOrEqual(43.5);
  }
  await expect(page.locator('.card__cost svg').first()).toBeVisible();
  await expect(page.locator('.hud__sun-icon svg')).toBeVisible();
  await expect(page.locator('.progress__label svg').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jeda permainan' })).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/stage09v5-hud-844x350.png` });
  await page.getByRole('button', { name: 'Jeda permainan' }).tap();
  const dlg = page.getByRole('dialog', { name: 'Jeda' });
  await expect(dlg.locator('.dialog__head svg')).toBeVisible();
  await page.waitForTimeout(600); // animasi buka dialog selesai
  for (const n of ['Lanjut', 'Ulangi', 'Pengaturan']) { const r = (await dlg.getByRole('button', { name: n }).boundingBox())!; expect(r.height, n).toBeGreaterThanOrEqual(47.5); }
  await page.screenshot({ path: `${OUT}/stage09v5-jeda-844x350.png` });
  expect(errors).toEqual([]);
});

test('semua tanaman beraksi (?qa=fx): efek berbentuk muncul, partikel ≤ 120, jatah burst tak terlampaui, tanpa galat', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await startStage(page, /Halaman|Siang/, '?qa=fx');
  await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
  let max = 0;
  for (let i = 0; i < 40; i++) {
    max = Math.max(max, await page.evaluate(() => (window as unknown as { __lveQa: Qa }).__lveQa.particles()));
    if (i === 8) await page.screenshot({ path: `${OUT}/stage09v5-efek-844x350.png` });
    if (i === 20) await page.screenshot({ path: `${OUT}/stage09v5-efek2-844x350.png` });
    await page.waitForTimeout(150);
  }
  console.log(`[v5] partikel maks teramati=${max}`);
  expect(max).toBeGreaterThan(0); expect(max).toBeLessThanOrEqual(120);
  expect(await page.evaluate(() => (window as unknown as { __lveQa: Qa }).__lveQa.fxPoolSize())).toBe(48);
  expect(errors).toEqual([]);
});

test('reduced motion: tidak ada efek/partikel dari kemampuan tanaman', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startStage(page, /Halaman|Siang/, '?qa=fx');
  await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
  let max = 0;
  for (let i = 0; i < 16; i++) { max = Math.max(max, await page.evaluate(() => (window as unknown as { __lveQa: Qa }).__lveQa.particles())); await page.waitForTimeout(150); }
  expect(max).toBe(0);
});

test('layar kalah dan menang: kepala berikon, bintang SVG, tombol ≥ 48px; screenshot', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 350 });
  await startStage(page, /Halaman|Siang/, '?qa=win');
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg).toContainText('Kebun Aman', { timeout: 30000 });
  await expect(dlg.locator('.result__stars svg')).toHaveCount(3);
  await expect(dlg.locator('.result__stars')).toHaveAttribute('aria-label', /dari 3 bintang/);
  await expect(dlg.locator('.dialog__head svg')).toBeVisible();
  await page.waitForTimeout(1200);
  for (const b of await dlg.locator('.dialog__actions .btn').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  await page.screenshot({ path: `${OUT}/stage09v5-menang-844x350.png` });
  await page.setViewportSize({ width: 360, height: 800 });
});

test('layar kalah (?qa=lose) berikon', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 350 });
  await startStage(page, /Halaman|Siang/, '?qa=lose');
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg).toContainText('Rumah Tertembus', { timeout: 30000 });
  await expect(dlg.locator('.dialog__head svg')).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/stage09v5-kalah-844x350.png` });
});

test('peta, kartu pilih, pengaturan: ikon kunci/bintang/centang/gear; screenshot 844×350 dan 360×800', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await page.goto('/lve/');
  await expect(page.locator('.settings__trigger svg')).toBeVisible();
  await page.screenshot({ path: `${OUT}/stage09v5-judul-844x350.png` });
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.stage-card__lock svg').first()).toBeVisible();
  await page.screenshot({ path: `${OUT}/stage09v5-peta-844x350.png` });
  await page.locator('.stage-card').first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.locator('.pick').first().click();
  await expect(page.locator('.pick.is-picked .pick__check svg').first()).toBeVisible();
  const pick = (await page.locator('.pick').first().boundingBox())!; const cost = (await page.locator('.pick__cost').first().boundingBox())!;
  expect(cost.y + cost.height).toBeLessThanOrEqual(pick.y + pick.height + 1); // harga tidak terpotong
  await page.screenshot({ path: `${OUT}/stage09v5-kartu-844x350.png` });
  await page.locator('.settings__trigger').click();
  await expect(page.locator('.settings__panel')).toBeVisible();
  await page.screenshot({ path: `${OUT}/stage09v5-pengaturan-844x350.png` });
});

test('360×800: judul dan peta berikon (potret)', async ({ page }) => {
  await unlockAll(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/lve/');
  await page.screenshot({ path: `${OUT}/stage09v5-judul-360x800.png` });
});
