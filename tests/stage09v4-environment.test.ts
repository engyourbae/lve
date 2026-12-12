import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { ENVIRONMENTS } from '../src/game/data/stages';
import { NPCS } from '../src/game/data/npcs';
import { computeLayout } from '../src/game/systems/layout';
import { paintBackground, renderBackground, backgroundKey, backgroundCacheStats, clearBackgroundCache } from '../src/game/art/background';
import { paintScene, sceneDataUrl, clearSceneCache, type SceneKind } from '../src/game/art/scenes';
import { drawNpc } from '../src/game/art/drawNpcs';
import { lightingFor } from '../src/game/art/sky';
import { titleLogo } from '../src/app/ui/titleLogo';

/** Ctx palsu (sama seperti tes V2/V3): menerima semua panggilan Canvas2D dan merekam tanda tangannya. */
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
  class FakePath { ops: string[] = []; private add(n: string, a: unknown[]) { this.ops.push(`${n}${a.map((x) => (typeof x === 'number' ? x.toFixed(1) : '')).join(',')}`); }
    moveTo(...a: unknown[]) { this.add('m', a); } lineTo(...a: unknown[]) { this.add('l', a); } quadraticCurveTo(...a: unknown[]) { this.add('q', a); } bezierCurveTo(...a: unknown[]) { this.add('b', a); }
    ellipse(...a: unknown[]) { this.add('e', a); } roundRect(...a: unknown[]) { this.add('r', a); } rect(...a: unknown[]) { this.add('x', a); } arc(...a: unknown[]) { this.add('a', a); } closePath() { this.ops.push('z'); } addPath(p: FakePath) { this.ops.push(...p.ops); } }
  (globalThis as unknown as { Path2D: unknown }).Path2D = FakePath;
});

const SIZES: readonly [number, number][] = [[844, 350], [915, 412], [800, 360], [1280, 720]];
const bgSig = (envIdx: number, w: number, h: number): string => { const f = fakeCtx(); paintBackground(f.c, computeLayout(w, h), ENVIRONMENTS[envIdx]!); return f.sig(); };

describe('Stage 09-V4: latar papan', () => {
  it('7 lingkungan × 4 ukuran layar dilukis tanpa galat dan tidak kosong', () => {
    expect(ENVIRONMENTS.length).toBe(7);
    for (let i = 0; i < ENVIRONMENTS.length; i++) for (const [w, h] of SIZES) {
      expect(() => bgSig(i, w, h), `${ENVIRONMENTS[i]!.id} ${w}x${h}`).not.toThrow();
      expect(bgSig(i, w, h).length).toBeGreaterThan(5000);
    }
  });
  it('deterministik: dua kali lukis = sama persis', () => { for (let i = 0; i < ENVIRONMENTS.length; i++) expect(bgSig(i, 844, 350)).toBe(bgSig(i, 844, 350)); });
  it('tiap lingkungan tampil berbeda', () => { expect(new Set(ENVIRONMENTS.map((_, i) => bgSig(i, 844, 350))).size).toBe(7); });
  it('pencahayaan per waktu: siang/sore bermatahari, malam berbulan+bintang, hujan, kabut, bos berbara', () => {
    const L = (id: string) => lightingFor(ENVIRONMENTS.find((e) => e.id === id)!);
    expect(L('halaman').sun).not.toBeNull(); expect(L('belakang').sun!.y).toBeGreaterThan(L('halaman').sun!.y); // sore: matahari lebih rendah
    expect(L('malam')).toMatchObject({ moon: true, stars: true, sun: null }); expect(L('hujan').rain).toBe(true);
    expect(L('kabut').fog).toBe(true); expect(L('bos').ember).toBe(true);
    expect(L('halaman').warmWindows).toBe(false); expect(L('malam').warmWindows).toBe(true);
  });
  it('genangan dilukis hanya di lingkungan berpuddle (sama dengan aturan simulasi)', () => {
    for (let i = 0; i < ENVIRONMENTS.length; i++) {
      const e = ENVIRONMENTS[i]!, sig = bgSig(i, 844, 350);
      expect(sig.includes('#5d9bc2'), e.id).toBe(e.puddles);
    }
  });
});

describe('Stage 09-V4: cache latar (dirender sekali per ukuran/dpr)', () => {
  let spy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    clearBackgroundCache();
    const real = document.createElement.bind(document);
    spy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag !== 'canvas') return real(tag);
      const f = fakeCtx();
      return { width: 0, height: 0, getContext: () => f.c } as unknown as HTMLCanvasElement;
    }) as typeof document.createElement);
  });
  afterEach(() => { spy.mockRestore(); clearBackgroundCache(); });
  const env = ENVIRONMENTS[0]!;
  it('ukuran sama → hanya dilukis sekali; hasil selalu salinan baru', () => {
    const l = computeLayout(844, 350);
    const a = renderBackground(l, env, 2), b = renderBackground(l, env, 2);
    expect(backgroundCacheStats()).toMatchObject({ paints: 1, hits: 1, size: 1 });
    expect(a).not.toBe(b);
  });
  it('dpr atau ukuran berbeda → lukis baru; dpr dibatasi 2.5 sehingga 3 dan 2.5 berbagi cache', () => {
    renderBackground(computeLayout(844, 350), env, 1); renderBackground(computeLayout(844, 350), env, 2); renderBackground(computeLayout(844, 350), env, 3); renderBackground(computeLayout(844, 350), env, 2.5);
    expect(backgroundCacheStats().paints).toBe(3);
    expect(backgroundKey(computeLayout(844, 350), env, 3)).toBe(backgroundKey(computeLayout(844, 350), env, 2.5));
  });
  it('cache dibatasi 2 entri (memori HP) dan kembali ke ukuran sebelumnya tetap hit bila masih tersimpan', () => {
    renderBackground(computeLayout(844, 350), env, 1); renderBackground(computeLayout(915, 412), env, 1); renderBackground(computeLayout(800, 360), env, 1);
    expect(backgroundCacheStats().size).toBe(2);
    renderBackground(computeLayout(800, 360), env, 1);
    expect(backgroundCacheStats().hits).toBe(1);
  });
});

describe('Stage 09-V4: NPC', () => {
  const MOODS = ['calm', 'happy', 'scared', 'sad'] as const;
  const sig = (id: string, mood: (typeof MOODS)[number], closed = false): string => { const f = fakeCtx(); drawNpc(f.c, NPCS.find((n) => n.id === id)!, mood, closed); return f.sig(); };
  it('3 NPC × 4 suasana × kedip digambar tanpa galat dan tidak kosong', () => {
    for (const n of NPCS) for (const m of MOODS) for (const cl of [false, true]) { expect(() => sig(n.id, m, cl)).not.toThrow(); expect(sig(n.id, m, cl).length).toBeGreaterThan(1500); }
  });
  it('tiap suasana dan kedip menghasilkan gambar berbeda; tiap NPC punya siluet sendiri; deterministik', () => {
    for (const n of NPCS) { expect(new Set([...MOODS.map((m) => sig(n.id, m)), sig(n.id, 'calm', true)]).size, n.id).toBe(5); expect(sig(n.id, 'happy')).toBe(sig(n.id, 'happy')); }
    expect(new Set(NPCS.map((n) => sig(n.id, 'calm'))).size).toBe(3);
  });
});

describe('Stage 09-V4: logo judul', () => {
  it('SVG orisinal: dekoratif, memuat kedua baris teks, id unik antar-instance, tanpa URL eksternal selain namespace', () => {
    const a = titleLogo(), b = titleLogo();
    expect(a.getAttribute('aria-hidden')).toBe('true');
    expect(a.textContent).toContain("Luti'o"); expect(a.textContent).toContain('EVERYBODY');
    const ids = [...a.querySelectorAll('[id]'), ...b.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThanOrEqual(6);
    for (const t of a.querySelectorAll('text')) expect(t.getAttribute('textLength'), 'lebar teks dikunci').toBeTruthy();
    expect(a.outerHTML.match(/https?:\/\/[^"')\s]+/g)?.every((u) => u.startsWith('http://www.w3.org/')) ?? true).toBe(true);
  });
});

describe('Stage 09-V4: pemandangan (judul, peta, thumbnail)', () => {
  it('semua lingkungan × jenis dilukis tanpa galat', () => {
    for (const e of ENVIRONMENTS) for (const k of ['title', 'map', 'thumb'] as SceneKind[]) { const f = fakeCtx(); expect(() => paintScene(f.c, 320, 160, e, k)).not.toThrow(); expect(f.sig().length).toBeGreaterThan(3000); }
  });
  it('tanpa canvas 2D (jsdom) mengembalikan string kosong sehingga gradasi CSS lama jadi cadangan', () => {
    clearSceneCache();
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(sceneDataUrl('halaman', 'thumb')).toBe(''); spy.mockRestore();
  });
});
