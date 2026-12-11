import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';
import { loadArtOverrides, overrideImage, overrideCount, setOverride } from '../src/game/art/overrides';
import { renderSprite } from '../src/game/art/sprites';
import { SPRITE_SIZE } from '../src/game/data/visual';

/**
 * Sistem PNG public/art/: 1 berkas nyata (plant-barabiji.png, 256×256) + 1 berkas rusak (plant-rotanranger.png, terpotong).
 * Image palsu mendekode berkas fixture sungguhan: tanda tangan PNG + panjang + CRC tiap chunk harus valid
 * (seperti dekoder browser yang menolak PNG rusak lewat onerror). Kanvas palsu merekam panggilan gambar.
 */
// Path dari akar proyek (di Vitest+jsdom, import.meta.url bukan file://).
const DIR = join(process.cwd(), 'tests', 'fixtures', 'art');
const fixture = (name: string): string => join(DIR, name);

function decodes(buf: Buffer): { w: number; h: number } | null {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) return null;
  let off = 8, w = 0, h = 0, sawEnd = false;
  while (off + 12 <= buf.length) {
    const len = buf.readUInt32BE(off), type = buf.subarray(off + 4, off + 8);
    if (off + 12 + len > buf.length) return null;                  // terpotong
    if (crc32(buf.subarray(off + 4, off + 8 + len)) !== buf.readUInt32BE(off + 8 + len)) return null;
    if (type.toString() === 'IHDR') { w = buf.readUInt32BE(off + 8); h = buf.readUInt32BE(off + 12); }
    if (type.toString() === 'IEND') sawEnd = true;
    off += 12 + len;
  }
  return sawEnd && w > 0 && h > 0 ? { w, h } : null;
}

class FakeImage {
  onload: (() => void) | null = null; onerror: (() => void) | null = null;
  naturalWidth = 0; naturalHeight = 0; width = 0; height = 0;
  set src(url: string) {
    const name = url.split('art/')[1]!;
    queueMicrotask(() => {
      const u = fixture(name);
      if (!existsSync(u)) { this.onerror?.(); return; }
      const d = decodes(readFileSync(u));
      if (!d) { this.onerror?.(); return; }
      this.naturalWidth = this.width = d.w; this.naturalHeight = this.height = d.h; this.onload?.();
    });
  }
}

function fakeCanvas() {
  const calls: string[] = [];
  const ctx: Record<string, unknown> = new Proxy({}, {
    get: (_t, k: string) => {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return (...a: unknown[]) => { calls.push(k); void a; };
    },
    set: () => true
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx, toDataURL: () => 'data:' };
  return { canvas, calls };
}

/** Di jsdom `globalThis.document` tidak bisa diganti; cukup ganti createElement('canvas') dengan kanvas palsu. */
function useCanvas(c: { canvas: unknown }): void {
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => (tag === 'canvas' ? c.canvas : Document.prototype.createElement.call(document, tag))) as never);
}

describe('Sistem PNG public/art/ (Stage 06 Bagian 0.4)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('fixture: berkas nyata valid 256×256, berkas rusak ditolak dekoder', () => {
    expect(decodes(readFileSync(fixture('plant-barabiji.png')))).toEqual({ w: 256, h: 256 });
    expect(decodes(readFileSync(fixture('plant-rotanranger.png')))).toBeNull();
  });

  it('memuat yang nyata, melewati yang rusak/tidak ada tanpa galat (peringatan saja)', async () => {
    (globalThis as unknown as { Image: unknown }).Image = FakeImage;
    const warns: string[] = []; const orig = console.warn; console.warn = (m: string) => { warns.push(String(m)); };
    try {
      const n = await loadArtOverrides(['plant-barabiji.png', 'plant-rotanranger.png', 'plant-hilang.png', 'readme.txt'], '/');
      expect(n).toBe(1);
      expect(overrideImage('plant-barabiji')).toBeDefined();
      expect(overrideImage('plant-rotanranger')).toBeUndefined();
      expect(overrideImage('plant-hilang')).toBeUndefined();
      expect(warns.length).toBe(2);
    } finally { console.warn = orig; }
  });

  it('render: PNG nyata dipakai (drawImage); rusak → fallback ke gambar kode tanpa galat', () => {
    const real = fakeCanvas();
    useCanvas(real);
    const a = renderSprite('plant', 'barabiji');
    expect(a).toBe(real.canvas);
    expect(real.calls.filter((c) => c === 'drawImage')).toHaveLength(1);
    expect(real.calls.filter((c) => c === 'fill' || c === 'stroke').length).toBe(0);

    const code = fakeCanvas();
    vi.restoreAllMocks(); useCanvas(code);
    expect(() => renderSprite('plant', 'rotanranger')).not.toThrow();   // rusak → tidak terdaftar → gambar kode
    expect(code.calls.includes('drawImage')).toBe(false);
    expect(code.calls.filter((c) => c === 'fill').length).toBeGreaterThan(10);
  });

  it('NPC: bila hanya npc-<id>.png disediakan, dipakai untuk semua ekspresi; tanpa PNG → gambar kode', () => {
    const img = { naturalWidth: 256, naturalHeight: 256 } as HTMLImageElement;
    setOverride('npc-wakwe', img);
    try {
      for (const v of ['normal', 'happy', 'sad', 'scared'] as const) {
        const c = fakeCanvas(); vi.restoreAllMocks(); useCanvas(c);
        renderSprite('npc', 'wakwe', v);
        expect(c.calls.filter((x) => x === 'drawImage'), v).toHaveLength(1);
      }
    } finally { setOverride('npc-wakwe', undefined); }
    const c = fakeCanvas(); vi.restoreAllMocks(); useCanvas(c);
    renderSprite('npc', 'nia', 'happy');
    expect(c.calls.includes('drawImage')).toBe(false);
    expect(c.calls.filter((x) => x === 'fill').length).toBeGreaterThan(5);
    expect(overrideCount()).toBeGreaterThanOrEqual(1);
    expect(SPRITE_SIZE).toBe(128);
  });
});
