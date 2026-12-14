import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { unlockAll } from './helpers06';

type Qa = { particles(): number; stats(): { renderer: string; objects: number; textures: number } };
const stats = (page: Page) => page.evaluate(() => (window as unknown as { __lveQa: Qa }).__lveQa.stats());

/** Satu putaran penuh di halaman yang sama: judul → peta → briefing → kartu → main → jeda → keluar ke menu. */
async function playAndExit(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: /Hujan/ }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Jeda permainan' }).click();
  await page.getByRole('button', { name: 'Keluar ke menu' }).click();
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await page.getByRole('button', { name: /Main · Adventure/ }).waitFor();
}

test('R5 · keluar-masuk level berulang tidak menambah pendengar, simpul DOM, atau kanvas (kebocoran VisibilityHandler Phaser)', async ({ page }) => {
  test.setTimeout(150_000);
  await unlockAll(page);
  await page.goto('/lve/?qa=perf');
  const cdp = await page.context().newCDPSession(page);
  const counters = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); const c = await cdp.send('Memory.getDOMCounters'); return { nodes: c.nodes, listeners: c.jsEventListeners, canvases: await page.locator('canvas').count() }; };
  await playAndExit(page); // pemanasan: modul dimuat, cache latar dibuat sekali
  const first = await counters();
  for (let i = 0; i < 5; i++) await playAndExit(page);
  const last = await counters();
  console.log(`[r5] setelah 1 putaran ${JSON.stringify(first)}; setelah 6 putaran ${JSON.stringify(last)}`);
  expect(last.listeners, 'pendengar peristiwa tidak boleh bertambah per putaran').toBeLessThanOrEqual(first.listeners);
  expect(last.nodes).toBeLessThanOrEqual(first.nodes + 5);
  expect(last.canvases).toBe(0);
});

test('R5 · Phaser dimuat malas: judul tanpa chunk Phaser, level memuatnya; chunk ada di dist dan di precache', async ({ page }) => {
  await unlockAll(page);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).waitFor();
  const names = () => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name.split('/').pop()!));
  expect((await names()).filter((n) => n.startsWith('phaser-')), 'judul tidak boleh memuat Phaser').toEqual([]);
  await playAndExit(page);
  expect((await names()).some((n) => n.startsWith('phaser-'))).toBe(true);

  const chunks = readdirSync('dist/assets').filter((f) => f.startsWith('phaser-') && f.endsWith('.js'));
  expect(chunks).toHaveLength(1);
  const sw = readFileSync('dist/sw.js', 'utf8');
  expect(sw, 'chunk Phaser harus ikut di-precache agar offline').toContain(chunks[0]!);
  expect(existsSync(`dist/assets/${chunks[0]}`)).toBe(true);
  const game = readdirSync('dist/assets').find((f) => f.startsWith('createGame-'))!;
  expect(readFileSync(`dist/assets/${game}`).length, 'kode gim terpisah dari Phaser (kecil)').toBeLessThan(200 * 1024);
});

test('R5 · konteks WebGL tanpa antialias MSAA secara bawaan; ?aagl=1 (hanya QA) menyalakannya', async ({ page }) => {
  test.setTimeout(60_000);
  await unlockAll(page);
  const attr = () => page.evaluate(() => {
    const c = document.querySelector('canvas')!;
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
    return gl ? gl.getContextAttributes()!.antialias : null;
  });
  for (const [query, want] of [['?qa=plants', false], ['?qa=plants&aagl=1', true]] as const) {
    await page.goto(`/lve/${query}`);
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await page.locator('.stage-card').filter({ hasText: /Hujan/ }).first().click();
    await page.getByRole('button', { name: 'Pilih kartu' }).click();
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
    const skip = page.getByRole('button', { name: 'Lewati' });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.locator('canvas').waitFor();
    await page.waitForFunction(() => !!(window as unknown as { __lveQa?: unknown }).__lveQa);
    expect((await stats(page)).renderer).toBe('WebGL');
    expect(await attr(), query).toBe(want);
  }
  // tanpa ?qa, ?aagl=1 diabaikan (pemain tidak bisa memicu jalur QA)
  await page.goto('/lve/?aagl=1');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: /Hujan/ }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  expect(await attr()).toBe(false);
});

test('R5 · beban penuh (?qa=perf): partikel aktif ≤ 120 dan jumlah objek scene stabil (tidak tumbuh tanpa batas)', async ({ page }) => {
  test.setTimeout(60_000);
  await unlockAll(page);
  await page.goto('/lve/?qa=perf');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: /Hujan/ }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  await page.waitForFunction(() => !!(window as unknown as { __lveQa?: unknown }).__lveQa);
  const objs: number[] = []; let maxP = 0;
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(500);
    maxP = Math.max(maxP, await page.evaluate(() => (window as unknown as { __lveQa: Qa }).__lveQa.particles()));
    objs.push((await stats(page)).objects);
  }
  console.log(`[r5] partikel maks ${maxP}; objek scene ${Math.min(...objs)}–${Math.max(...objs)}; tekstur ${(await stats(page)).textures}`);
  expect(maxP).toBeLessThanOrEqual(120);
  expect(Math.max(...objs) - Math.min(...objs), 'objek scene tidak boleh melonjak dari waktu ke waktu').toBeLessThan(60);
});
