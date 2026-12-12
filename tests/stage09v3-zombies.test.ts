import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { ZOMBIES } from '../src/game/data/zombies';
import { ALL_SPRITES, ARMORED, hasVariant, renderSprite } from '../src/game/art/sprites';
import { drawZombie, drawArmorPart, type ZombiePose, type ArmorStage } from '../src/game/art/drawZombies';
import { zface, type ZMood } from '../src/game/art/primitives';
import { setOverride } from '../src/game/art/overrides';

/** Ctx palsu: menerima semua panggilan Canvas2D dan merekam tanda tangannya (sama seperti tes V2). */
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
    ellipse(...a: unknown[]) { this.add('e', a); } roundRect(...a: unknown[]) { this.add('r', a); } closePath() { this.ops.push('z'); } addPath(p: FakePath) { this.ops.push(...p.ops); } }
  (globalThis as unknown as { Path2D: unknown }).Path2D = FakePath;
});

const POSES: readonly ZombiePose[] = ['normal', 'eat', 'hurt', 'dead'];
const sigOf = (id: string, pose: ZombiePose, arm: ArmorStage = 0): string => {
  const f = fakeCtx(); drawZombie(f.c, ZOMBIES.find((z) => z.id === id)!, pose, arm); return f.sig();
};

describe('Stage 09-V3: gambar 12 zombie', () => {
  it('semua zombie × semua pose digambar tanpa galat dan tidak kosong', () => {
    for (const d of ZOMBIES) for (const p of POSES) {
      const f = fakeCtx();
      expect(() => drawZombie(f.c, d, p), `${d.id}/${p}`).not.toThrow();
      expect(f.sig().length, `${d.id}/${p} kosong`).toBeGreaterThan(400);
    }
  });
  it('tahap armor Budi dan Tono semuanya digambar dan saling berbeda', () => {
    for (const id of ['budi', 'tono']) {
      const sigs = ([0, 1, 2, 3] as const).map((a) => sigOf(id, 'normal', a));
      expect(new Set(sigs).size, id).toBe(4);
    }
  });
  it('ekspresi berbeda menghasilkan gambar berbeda (biasa, makan, meringis, KO)', () => {
    for (const d of ZOMBIES) expect(new Set(POSES.map((p) => sigOf(d.id, p))).size, d.id).toBe(POSES.length);
  });
  it('gambar deterministik (dua kali gambar = sama persis)', () => {
    for (const d of ZOMBIES) expect(sigOf(d.id, 'normal')).toBe(sigOf(d.id, 'normal'));
  });
  it('tiap zombie punya siluet/komposisi sendiri: tidak ada dua zombie identik', () => {
    expect(new Set(ZOMBIES.map((d) => sigOf(d.id, 'normal'))).size).toBe(ZOMBIES.length);
  });
  it('kompatibel dengan pemanggil lama: argumen boolean (dead) tetap diterima', () => {
    const d = ZOMBIES[0]!;
    const a = fakeCtx(); expect(() => drawZombie(a.c, d, true)).not.toThrow();
    const b = fakeCtx(); drawZombie(b.c, d, 'dead'); expect(a.sig()).toBe(b.sig());
    const n = fakeCtx(); drawZombie(n.c, d, false); expect(n.sig()).toBe(sigOf(d.id, 'normal'));
  });
  it('pecahan armor (Budi, Tono) digambar; zombie lain tidak punya pecahan', () => {
    for (const id of ['budi', 'tono']) { const f = fakeCtx(); drawArmorPart(f.c, ZOMBIES.find((z) => z.id === id)!); expect(f.sig().length, id).toBeGreaterThan(200); }
    const f = fakeCtx(); drawArmorPart(f.c, ZOMBIES[0]!); expect(f.sig()).toBe('');
  });
  it('wajah zombie: tiap suasana menghasilkan gambar berbeda', () => {
    const moods: ZMood[] = ['groan', 'angry', 'eat', 'hurt', 'dead'];
    const sigs = moods.map((m) => { const f = fakeCtx(); zface(f.c, 64, 40, 1, m); return f.sig(); });
    expect(new Set(sigs).size).toBe(moods.length);
  });
});

describe('Stage 09-V3: daftar sprite dan data', () => {
  it('zombie tanpa armor punya normal/dead/eat/hurt; zombie berarmor tetap memakai tahap armor', () => {
    for (const d of ZOMBIES) {
      const v = ALL_SPRITES.find((s) => s.kind === 'zombie' && s.id === d.id)!.variants;
      if (ARMORED.has(d.id)) expect(v).toEqual(['normal', 'dead', 'crack1', 'crack2', 'bare']);
      else expect(v).toEqual(['normal', 'dead', 'eat', 'hurt']);
    }
    expect(hasVariant('zombie', 'abdul', 'eat')).toBe(true);
    expect(hasVariant('zombie', 'budi', 'eat')).toBe(false);
    expect(hasVariant('plant', 'lutio', 'eat')).toBe(false);
  });
  it('data tampilan/hitbox/kecepatan langkah zombie TIDAK berubah oleh perombakan (sim/balance aman)', () => {
    expect(ZOMBIES.map((z) => [z.id, z.displayScale, z.walkPeriod, z.hitbox.x, z.hitbox.y, z.hitbox.w, z.hitbox.h])).toEqual(
      [['abdul', 1, 900, 38, 14, 56, 104], ['udin', 0.9, 420, 40, 20, 50, 98], ['budi', 1.05, 1000, 24, 14, 76, 104], ['joko', 1.3, 1500, 20, 6, 88, 112],
        ['siti', 1, 950, 36, 12, 62, 106], ['roni', 1, 850, 36, 0, 58, 118], ['dedi', 1, 1100, 36, 16, 60, 102], ['agus', 1, 1000, 34, 14, 66, 104],
        ['tono', 1.15, 1250, 26, 8, 78, 110], ['pakrt', 1.15, 1050, 30, 6, 72, 112], ['bangjago', 1.25, 800, 22, 2, 86, 116], ['boskampung', 1.55, 1600, 12, 0, 104, 118]]);
  });
  it('12 zombie dengan nama yang sama seperti sebelumnya', () => {
    expect(ZOMBIES.map((z) => z.name)).toEqual(['Abdul', 'Udin', 'Budi', 'Joko', 'Siti', 'Roni', 'Dedi', 'Agus', 'Tono', 'Pak RT', 'Bang Jago', 'Bos Kampung']);
  });
});

describe('Stage 09-V3: PNG pengganti tetap kompatibel', () => {
  afterEach(() => { vi.restoreAllMocks(); setOverride('zombie-abdul', undefined); setOverride('zombie-udin', undefined); setOverride('zombie-udin-eat', undefined); });
  function useFakeCanvas(): string[] {
    const calls: string[] = [];
    const ctx = new Proxy({}, { get: (_t, k: string) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a: unknown[]) => { calls.push(k); void a; }), set: () => true });
    const canvas = { width: 0, height: 0, getContext: () => ctx, toDataURL: () => 'data:' };
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => (tag === 'canvas' ? canvas : Document.prototype.createElement.call(document, tag))) as never);
    return calls;
  }
  it('hanya zombie-<id>.png disediakan → dipakai juga untuk ekspresi eat/hurt (bukan digambar ulang dari kode)', () => {
    setOverride('zombie-abdul', { naturalWidth: 256, naturalHeight: 256 } as HTMLImageElement);
    for (const v of ['normal', 'eat', 'hurt'] as const) {
      vi.restoreAllMocks(); const calls = useFakeCanvas();
      renderSprite('zombie', 'abdul', v);
      expect(calls.filter((c) => c === 'drawImage'), v).toHaveLength(1);
      expect(calls.filter((c) => c === 'fill').length, v).toBe(0);
    }
  });
  it('PNG khusus zombie-<id>-eat.png didahulukan atas zombie-<id>.png', () => {
    const base = { naturalWidth: 256, naturalHeight: 256, tag: 'base' } as unknown as HTMLImageElement;
    const eat = { naturalWidth: 256, naturalHeight: 256, tag: 'eat' } as unknown as HTMLImageElement;
    setOverride('zombie-udin', base); setOverride('zombie-udin-eat', eat);
    const args: unknown[] = [];
    vi.restoreAllMocks();
    const ctx = new Proxy({}, { get: (_t, k: string) => (k === 'drawImage' ? (img: unknown) => { args.push(img); } : () => undefined), set: () => true });
    const canvas = { width: 0, height: 0, getContext: () => ctx, toDataURL: () => 'data:' };
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => (tag === 'canvas' ? canvas : Document.prototype.createElement.call(document, tag))) as never);
    renderSprite('zombie', 'udin', 'eat');
    expect(args).toEqual([eat]);
  });
  it('tanpa PNG: ekspresi eat digambar dari kode', () => {
    const calls = useFakeCanvas();
    renderSprite('zombie', 'agus', 'eat'); // id berbeda tiap tes: renderSprite men-cache hasilnya per karakter/pose
    expect(calls.includes('drawImage')).toBe(false);
    expect(calls.filter((c) => c === 'fill').length).toBeGreaterThan(10);
  });
});
