import { describe, it, expect } from 'vitest';
import { exportProgress, importProgress, SAVE_PREFIX, MAX_SAVE_CHARS } from '../src/app/saveTransfer';
import { freshProgress, parseProgress, ProgressStore, PROGRESS_KEY, type Progress } from '../src/app/progress';
import type { KV } from '../src/app/storage';

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); }
}
const sample: Progress = { v: 1, levels: { '1-1': { stars: 3, best: 90 }, '1-2': { stars: 1 } }, survival: { s1: { waves: 7, kills: 120 } }, seen: ['plant:lutio', 'zombie:abdul'], challenges: { c1: { stars: 2, best: 150 } } };

describe('ekspor/impor progres (Stage 09 B)', () => {
  it('bolak-balik: hasil impor sama dengan progres asal', () => {
    const text = exportProgress(sample);
    expect(text.startsWith(`${SAVE_PREFIX}.`)).toBe(true);
    expect(text).not.toMatch(/\s/);
    const r = importProgress(text);
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.progress).toEqual(parseProgress(sample)); expect(r.kept).toBe(4); }
  });
  it('progres kosong tetap bisa diekspor dan diimpor', () => {
    const r = importProgress(exportProgress(freshProgress()));
    expect(r.ok && r.kept === 0).toBe(true);
  });
  it('spasi/baris baru hasil tempel (mis. dari chat) diabaikan', () => {
    const t = exportProgress(sample); const wrapped = `  ${t.slice(0, 30)}\n${t.slice(30)}  \n`;
    expect(importProgress(wrapped).ok).toBe(true);
  });
  it('teks terpotong atau diubah ditolak lewat checksum', () => {
    const t = exportProgress(sample);
    expect(importProgress(t.slice(0, t.length - 12)).ok).toBe(false);
    const parts = t.split('.'); const tampered = `${parts[0]}.${parts[1]!.slice(0, -2)}AA.${parts[2]}`;
    const r = importProgress(tampered); expect(r.ok).toBe(false);
  });
  it('input aneh tidak pernah melempar dan memberi pesan galat', () => {
    for (const bad of ['', '   ', 'halo', 'LVE1.', 'LVE1.a.b', 'LVE2.abc.00000000', '{', '[]', 'null', '{"v":2,"levels":{}}', '{"v":1}', '{"v":1,"levels":5}', 'x'.repeat(MAX_SAVE_CHARS + 1)]) {
      const r = importProgress(bad); expect(r.ok, JSON.stringify(bad).slice(0, 40)).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(5);
    }
  });
  it('JSON mentah (simpanan lama) diterima dan disaring lewat parseProgress: id asing & bintang tak sah dibuang', () => {
    const r = importProgress(JSON.stringify({ v: 1, levels: { '1-1': { stars: 2 }, '9-9': { stars: 3 }, '1-2': { stars: 7 } }, hack: 1 }));
    expect(r.ok).toBe(true);
    if (r.ok) { expect(Object.keys(r.progress.levels)).toEqual(['1-1']); expect(JSON.stringify(r.progress)).not.toContain('hack'); }
  });
  it('simpanan lama Stage 07 (tanpa survival/seen/challenges) bisa diekspor dan diimpor utuh', () => {
    const old = { v: 1, levels: { '1-1': { stars: 3, best: 80 }, '2-1': { stars: 2 } } };
    const r = importProgress(exportProgress(parseProgress(old)));
    expect(r.ok && r.progress.levels['2-1']?.stars === 2 && r.progress.survival === undefined).toBe(true);
  });
});

describe('ProgressStore.replace / reset', () => {
  it('replace menyimpan hasil yang disaring; sesi baru membaca yang sama', () => {
    const kv = new MemKV(); const s = new ProgressStore(kv);
    s.win('1-1', 0, 0, 100);
    s.replace({ v: 1, levels: { '1-3': { stars: 2 }, 'zzz': { stars: 3 } } } as unknown as Progress);
    expect(Object.keys(s.get().levels)).toEqual(['1-3']);
    expect(Object.keys(new ProgressStore(kv).get().levels)).toEqual(['1-3']);
  });
  it('reset mengosongkan progres dan seen, juga di penyimpanan', () => {
    const kv = new MemKV(); const s = new ProgressStore(kv);
    s.win('1-1', 0, 0, 100); s.see(['plant:lutio']);
    s.reset();
    expect(s.get()).toEqual(freshProgress());
    expect(JSON.parse(kv.getItem(PROGRESS_KEY)!)).toEqual(freshProgress());
  });
  it('penyimpanan rusak: replace/reset tidak melempar', () => {
    const boom: KV = { getItem() { throw new Error('x'); }, setItem() { throw new Error('kuota'); }, removeItem() { throw new Error('x'); } };
    const s = new ProgressStore(boom);
    expect(() => { s.replace(sample); s.reset(); }).not.toThrow();
  });
});
