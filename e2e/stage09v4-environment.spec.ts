import { test, expect } from '@playwright/test';
import { startStage, unlockAll } from './helpers06';

/** Stage 09-V4 — lingkungan, latar, NPC, logo judul. Tangkapan layar ke docs/qa-screenshots/stage09v-*.png. */
const OUT = 'docs/qa-screenshots';
const ENVS: [string, RegExp][] = [['halaman', /Halaman Rumah/], ['belakang', /Kebun Belakang/], ['tanahbasah', /Tanah Basah/], ['malam', /Halaman Malam/], ['kabut', /Berkabut/], ['hujan', /Area Hujan/], ['bos', /Arena Bos/]];

test('layar judul: logo baru terlihat, nama aksesibel memuat LvE, logo engyourbae tetap ada', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 350 });
  await page.goto('/lve/');
  const h1 = page.getByRole('heading', { name: /LvE/ });
  await expect(h1).toBeVisible();
  await expect(h1.locator('svg.title-logo')).toBeVisible();
  await expect(page.locator('.brand-plate img')).toBeVisible();
  const box = await page.locator('.title-logo').boundingBox();
  expect(box!.width).toBeGreaterThan(120); expect(box!.height).toBeGreaterThan(40);
  await page.screenshot({ path: `${OUT}/stage09v-title-844x350.png` });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({ path: `${OUT}/stage09v-title-360x800.png` });
});

test('peta level: kartu memakai thumbnail lingkungan; briefing; tangkapan layar', async ({ page }) => {
  await unlockAll(page);
  await page.setViewportSize({ width: 844, height: 350 });
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await expect(page.locator('.stage-card__art.has-scene').first()).toBeVisible();
  expect(await page.locator('.stage-card__art.has-scene').count()).toBeGreaterThanOrEqual(7);
  await page.screenshot({ path: `${OUT}/stage09v-peta-844x350.png` });
  await page.locator('.stage-card').first().click();
  await page.screenshot({ path: `${OUT}/stage09v-briefing-844x350.png` });
});

for (const [id, name] of ENVS) {
  test(`lingkungan ${id}: papan dilukis, tanpa galat konsol, latar di-cache; tangkapan layar 844×350`, async ({ page }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 844, height: 350 });
    await startStage(page, name, '?qa=plants');
    await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
    await page.waitForTimeout(1200);
    const stats = await page.evaluate(() => (window as unknown as { __lveQa: { bgCache(): { paints: number; hits: number } } }).__lveQa.bgCache());
    expect(stats.paints).toBeGreaterThanOrEqual(1);
    await page.screenshot({ path: `${OUT}/stage09v-env-${id}-844x350.png` });
    // ubah ukuran bolak-balik: ukuran awal tidak boleh dilukis ulang (cache)
    await page.setViewportSize({ width: 915, height: 412 }); await page.waitForTimeout(400);
    await page.setViewportSize({ width: 844, height: 350 }); await page.waitForTimeout(600);
    const after = await page.evaluate(() => (window as unknown as { __lveQa: { bgCache(): { paints: number; hits: number } } }).__lveQa.bgCache());
    expect(after.hits).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test('NPC di teras (Wak We, Nia, Belang) terlihat di jendela/pintu; 1280×720', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await startStage(page, /Halaman Rumah/, '?qa=plants');
  await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/stage09v-porch-1280x720.png` });
});
