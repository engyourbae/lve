import { test, expect, type Page } from '@playwright/test';
import { startStage } from './helpers06';

/** Stage 09-V3 — zombie baru: bingkai aman semua pose, barisan zombie penuh, papan penuh baris 1 & 5, tangkapan layar docs/qa-screenshots/stage09v-*.png. */
const OUT = 'docs/qa-screenshots';
type Row = { key: string; side: number; over128: number; margin: number };
type Box = { kind: string; id: string; row: number; x0: number; y0: number; x1: number; y1: number };
type Lay = { width: number; height: number; hudTop: number; bottomPad: number; x0: number; boardW: number };
const ZIDS = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'boskampung'];
const ARMOR = ['budi', 'tono'];

async function boxes(page: Page): Promise<{ boxes: Box[]; lay: Lay }> {
  return page.evaluate(() => {
    const q = (window as unknown as { __lveQa: { boxes(): Box[]; layout(): Lay } }).__lveQa;
    return { boxes: q.boxes(), lay: q.layout() };
  });
}
/** Semua kotak tampil harus berada di dalam layar, di bawah HUD, dan di atas bar bawah. Toleransi 1px untuk pembulatan. */
function outside(b: Box[], l: Lay): Box[] {
  return b.filter((x) => x.x0 < -1 || x.x1 > l.width + 1 || x.y0 < l.hudTop - 1 || x.y1 > l.height - 1);
}

test('semua zombie × semua pose: tidak ada piksel buram dalam 2px dari tepi kanvas', async ({ page }) => {
  test.setTimeout(90000);
  await startStage(page, undefined, '?qa=sprites');
  await page.waitForFunction(() => '__lveSprites' in window, undefined, { timeout: 30000 });
  const rows = await page.evaluate(() => (window as unknown as { __lveSprites: Row[] }).__lveSprites);
  const z = rows.filter((r) => r.key.startsWith('zombie:'));
  for (const id of ZIDS) for (const v of ARMOR.includes(id) ? ['normal', 'dead', 'crack1', 'crack2', 'bare'] : ['normal', 'dead', 'eat', 'hurt']) expect(z.some((r) => r.key === `zombie:${id}:${v}`), `${id}/${v} tidak ada`).toBe(true);
  expect(z.filter((r) => r.margin < 2)).toEqual([]);
});

test('barisan zombie penuh (12 jenis, 5 lajur): tidak ada yang terpotong; tangkapan layar 844×350', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 350 });
  await startStage(page, undefined, '?qa=zombies');
  await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const { boxes: b, lay } = await boxes(page);
  expect(new Set(b.filter((x) => x.kind === 'zombie').map((x) => x.id))).toEqual(new Set(ZIDS));
  expect(outside(b, lay)).toEqual([]);
  await page.screenshot({ path: `${OUT}/stage09v-zombies-844x350.png` });
});

test('satu gelombang di papan (tanaman + zombie): tidak terpotong; tangkapan layar 844×350', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 350 });
  await startStage(page, undefined, '?qa=wave');
  await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
  await page.waitForTimeout(2200);
  const { boxes: b, lay } = await boxes(page);
  expect(outside(b, lay)).toEqual([]);
  await page.screenshot({ path: `${OUT}/stage09v-wave-844x350.png` });
});

for (const [w, h] of [[844, 350], [915, 412], [800, 360], [1280, 720]] as const) {
  test(`papan penuh baris 1 dan 5 di ${w}×${h}: semua tanaman dan zombie di dalam area tampil`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: w, height: h });
    await startStage(page, undefined, '?qa=fullboard');
    await page.waitForFunction(() => '__lveQa' in window, undefined, { timeout: 30000 });
    await page.waitForTimeout(1200);
    const { boxes: b, lay } = await boxes(page);
    expect(b.filter((x) => x.kind === 'zombie').length).toBe(12);
    expect(b.filter((x) => x.kind === 'plant').length).toBe(10);
    expect(outside(b, lay)).toEqual([]);
    if (w === 844) await page.screenshot({ path: `${OUT}/stage09v-fullboard-844x350.png` });
  });
}

test('papan zombie di 360×800 (potret)', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 360, height: 800 });
  await startStage(page, undefined, '?qa=zombies');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/stage09v-zombies-360x800.png` });
});
