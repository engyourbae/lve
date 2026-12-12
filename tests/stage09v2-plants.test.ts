import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PLANTS } from '../src/game/data/plants';
import { ALL_SPRITES } from '../src/game/art/sprites';
import { drawPlant, type PlantPose } from '../src/game/art/drawPlants';
import { attackPose, growPose, stateDuration, GROW_MS, ATTACK_MS, NEUTRAL } from '../src/game/art/animation';

const lum = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const contrast = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

/** Ctx palsu: menerima semua panggilan Canvas2D dan merekam tanda tangannya. Cukup untuk memastikan gambar tidak melempar galat dan tiap pose berbeda. */
function fakeCtx(): { c: CanvasRenderingContext2D; sig: () => string } {
  const log: string[] = [];
  const grad = { addColorStop: (o: number, col: string) => { log.push(`g${o}${col}`); } };
  const state: Record<string, unknown> = {};
  const c = new Proxy(state, {
    get: (t, k: string) => (k in t ? t[k] : k.startsWith('create') ? () => grad : (...a: unknown[]) => { log.push(`${k}(${a.map((x) => (typeof x === 'number' ? x.toFixed(1) : typeof x === 'object' ? 'o' : String(x))).join(',')})`); }),
    set: (t, k: string, v) => { t[k] = v; if (k === 'fillStyle' || k === 'strokeStyle' || k === 'lineWidth') log.push(`${k}=${typeof v === 'object' ? 'obj' : String(v)}`); return true; }
  }) as unknown as CanvasRenderingContext2D;
  return { c, sig: () => log.join('|') };
}

beforeAll(() => {
  // Path2D tidak ada di jsdom: tiruan yang merekam bentuk
  class FakePath { ops: string[] = []; private add(n: string, a: unknown[]) { this.ops.push(`${n}${a.map((x) => (typeof x === 'number' ? x.toFixed(1) : '')).join(',')}`); }
    moveTo(...a: unknown[]) { this.add('m', a); } lineTo(...a: unknown[]) { this.add('l', a); } quadraticCurveTo(...a: unknown[]) { this.add('q', a); } bezierCurveTo(...a: unknown[]) { this.add('b', a); }
    ellipse(...a: unknown[]) { this.add('e', a); } roundRect(...a: unknown[]) { this.add('r', a); } closePath() { this.ops.push('z'); } addPath(p: FakePath) { this.ops.push(...p.ops); } }
  (globalThis as unknown as { Path2D: unknown }).Path2D = FakePath;
});

const POSES: readonly PlantPose[] = ['normal', 'blink', 'happy', 'scared', 'dead'];

describe('Stage 09-V2: gambar 10 tanaman', () => {
  it('semua tanaman × semua pose digambar tanpa galat', () => {
    for (const d of PLANTS) for (const p of POSES) {
      const { c, sig } = fakeCtx();
      expect(() => drawPlant(c, d, p), `${d.id}/${p}`).not.toThrow();
      expect(sig().length, `${d.id}/${p} kosong`).toBeGreaterThan(200);
    }
  });
  it('ekspresi berbeda menghasilkan gambar berbeda (kedip, senang, takut, layu)', () => {
    for (const d of PLANTS) {
      const sigs = POSES.map((p) => { const f = fakeCtx(); drawPlant(f.c, d, p); return f.sig(); });
      expect(new Set(sigs).size, d.id).toBe(POSES.length);
    }
  });
  it('gambar deterministik (dua kali gambar = sama persis)', () => {
    for (const d of PLANTS) { const a = fakeCtx(), b = fakeCtx(); drawPlant(a.c, d, 'normal'); drawPlant(b.c, d, 'normal'); expect(a.sig()).toBe(b.sig()); }
  });
  it('tiap tanaman punya siluet/komposisi sendiri: tidak ada dua tanaman identik', () => {
    const sigs = PLANTS.map((d) => { const f = fakeCtx(); drawPlant(f.c, d, 'normal'); return f.sig(); });
    expect(new Set(sigs).size).toBe(PLANTS.length);
  });
  it('kompatibel dengan pemanggil lama: argumen boolean (closed) tetap diterima', () => {
    const f = fakeCtx(); expect(() => drawPlant(f.c, PLANTS[0]!, true)).not.toThrow();
    const g = fakeCtx(); drawPlant(g.c, PLANTS[0]!, 'blink'); expect(f.sig()).toBe(g.sig());
  });
  it('daftar sprite: setiap tanaman punya normal, blink, happy, scared, dead', () => {
    for (const d of PLANTS) expect(ALL_SPRITES.find((s) => s.kind === 'plant' && s.id === d.id)!.variants).toEqual(['normal', 'blink', 'happy', 'scared', 'dead']);
  });
  it('data hitbox & anim tidak berubah oleh perombakan (sim/balance aman)', () => {
    expect(PLANTS.map((p) => [p.id, p.provisionalCost, p.provisionalCooldown])).toEqual([
      ['suryasprout', 50, 7], ['barabiji', 100, 7], ['pakuperisai', 50, 20], ['embunmadu', 75, 10], ['akarjerat', 75, 10],
      ['petirpandan', 125, 10], ['meriamnangka', 175, 12], ['kabutmelati', 100, 10], ['rotanranger', 125, 10], ['lutio', 350, 45]
    ]);
  });
});

describe('Stage 09-V2: animasi tanam & serang', () => {
  it('tanam: mulai kecil, membal melewati 1, lalu mantap di ukuran normal', () => {
    expect(growPose(0, false).sy).toBeLessThan(0.2);
    const peak = Math.max(...[0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((t) => growPose(t * GROW_MS, false).sy));
    expect(peak).toBeGreaterThan(1.05);
    const end = growPose(GROW_MS, false);
    expect(end.sy).toBeCloseTo(1, 5); expect(end.sx).toBeCloseTo(1, 5); expect(end.alpha).toBe(1);
  });
  it('tanam + reduced motion: tanpa skala, hanya memudar masuk', () => {
    const p = growPose(0, true);
    expect(p.sx).toBe(1); expect(p.sy).toBe(1); expect(p.alpha).toBeLessThan(1);
    expect(growPose(GROW_MS, true)).toEqual(NEUTRAL);
  });
  it('durasi keadaan tanam terdaftar', () => { expect(stateDuration('grow')).toBe(GROW_MS); });
  it('serang: tanaman melesat ke kanan, zombie ke kiri (bawaan tetap), selesai netral', () => {
    const mid = 0.45 * ATTACK_MS;
    expect(attackPose(mid, false, 1).dx).toBeGreaterThan(0);
    expect(attackPose(mid, false).dx).toBeLessThan(0);
    expect(attackPose(mid, false, -1)).toEqual(attackPose(mid, false));
    const end = attackPose(ATTACK_MS, false, 1);
    expect(Math.abs(end.dx)).toBeLessThan(1e-9); expect(end.sx).toBeCloseTo(1, 5);
  });
  it('serang punya aba-aba: sebelum melesat tubuh sedikit mundur', () => {
    expect(attackPose(0.2 * ATTACK_MS, false, 1).dx).toBeLessThan(0);
  });
});

describe('Stage 09-V2: kontras teks kartu tanaman', () => {
  const play = readFileSync(resolve(process.cwd(), 'src/styles/play.css'), 'utf8');
  it('harga di kartu HUD (teks #3a2200 di atas gradasi emas) ≥ 4.5:1 di kedua ujung gradasi', () => {
    const m = play.match(/\.play \.card__cost\{[^}]*linear-gradient\(180deg,(#[0-9a-f]{6}),(#[0-9a-f]{6})\)[^}]*color:(#[0-9a-f]{6})/i);
    expect(m, 'aturan .card__cost tidak ditemukan').toBeTruthy();
    for (const bg of [m![1]!, m![2]!]) expect(contrast(m![3]!, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
