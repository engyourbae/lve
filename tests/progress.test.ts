import { describe, it, expect } from 'vitest';
import { parseProgress, statusOf, recordWin, ProgressStore, freshProgress, totalStars, PROGRESS_KEY } from '../src/app/progress';
import { loadSettings, persistSettings, SettingsStore, DEFAULT_SETTINGS } from '../src/app/settings';
import { SETTINGS_KEY, readJson, writeJson, type KV } from '../src/app/storage';

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); }
}
const boom: KV = { getItem() { throw new Error('diblokir'); }, setItem() { throw new Error('kuota'); }, removeItem() { throw new Error('x'); } };

describe('Progres kampanye', () => {
  it('level 1-1 selalu terbuka; level berikutnya terkunci sampai yang sebelumnya selesai', () => {
    const p = freshProgress();
    expect(statusOf(p, '1-1')).toBe('open'); expect(statusOf(p, '1-2')).toBe('locked'); expect(statusOf(p, '1-7')).toBe('locked');
    const w = recordWin(p, '1-1', 0, 0, 120).progress;
    expect(statusOf(w, '1-1')).toBe('done'); expect(statusOf(w, '1-2')).toBe('open'); expect(statusOf(w, '1-3')).toBe('locked');
    expect(statusOf(w, 'x-9')).toBe('locked');
  });
  it('bintang & waktu terbaik hanya membaik; progres lama tidak berubah (immutable)', () => {
    const p0 = freshProgress();
    const a = recordWin(p0, '1-1', 3, 5, 200); expect(a.stars).toBe(1); expect(a.improved).toBe(true); expect(p0.levels['1-1']).toBeUndefined();
    const b = recordWin(a.progress, '1-1', 0, 0, 150); expect(b.stars).toBe(3); expect(b.improved).toBe(true); expect(b.progress.levels['1-1']).toEqual({ stars: 3, best: 150 });
    const c = recordWin(b.progress, '1-1', 4, 9, 400); expect(c.stars).toBe(1); expect(c.improved).toBe(false); expect(c.progress.levels['1-1']).toEqual({ stars: 3, best: 150 });
    expect(totalStars(c.progress)).toBe(3);
  });
  it('simpan & muat lewat penyimpanan; sesi baru membaca progres yang sama', () => {
    const kv = new MemKV(); const s = new ProgressStore(kv);
    s.win('1-1', 0, 1, 100); s.win('1-2', 2, 0, 130);
    const s2 = new ProgressStore(kv);
    expect(s2.get()).toEqual(s.get()); expect(s2.get().levels['1-2']!.stars).toBe(2);
    s2.reset(); expect(new ProgressStore(kv).get()).toEqual(freshProgress());
  });
  it('data rusak/asing → progres baru tanpa galat; entri tak valid dibuang', () => {
    for (const bad of [null, undefined, 5, 'x', [], { v: 2, levels: {} }, { v: 1 }, { v: 1, levels: [] }, { v: 1, levels: 'a' }]) expect(parseProgress(bad)).toEqual(freshProgress());
    const mixed = parseProgress({ v: 1, levels: { '1-1': { stars: 3, best: 90 }, '1-2': { stars: 9 }, '9-9': { stars: 1 }, '1-3': null, '1-4': { stars: 2, best: -4 } } });
    expect(mixed.levels).toEqual({ '1-1': { stars: 3, best: 90 }, '1-4': { stars: 2 } });
    const kv = new MemKV(); kv.setItem(PROGRESS_KEY, '{tidak json'); expect(new ProgressStore(kv).get()).toEqual(freshProgress());
  });
  it('penyimpanan tidak tersedia / melempar galat: tetap berfungsi di memori', () => {
    for (const kv of [null, boom]) { const s = new ProgressStore(kv); expect(() => s.win('1-1', 0, 0, 90)).not.toThrow(); expect(s.get().levels['1-1']!.stars).toBe(3); }
    expect(readJson(boom, 'k')).toBeUndefined(); expect(writeJson(boom, 'k', 1)).toBe(false); expect(writeJson(null, 'k', 1)).toBe(false);
  });
});

describe('Pengaturan tersimpan', () => {
  it('perubahan otomatis disimpan lalu dimuat pada sesi berikutnya', () => {
    const kv = new MemKV(); const st = new SettingsStore(loadSettings(kv)); persistSettings(st, kv);
    st.set('musicVolume', 20); st.set('muted', true); st.set('reducedMotion', true);
    const next = loadSettings(kv);
    expect(next.musicVolume).toBe(20); expect(next.muted).toBe(true); expect(next.reducedMotion).toBe(true); expect(next.masterVolume).toBe(DEFAULT_SETTINGS.masterVolume);
  });
  it('tanpa data tersimpan → bawaan + fallback OS; data rusak per kolom diganti bawaan', () => {
    expect(loadSettings(null, { reducedMotion: true }).reducedMotion).toBe(true);
    const kv = new MemKV(); kv.setItem(SETTINGS_KEY, JSON.stringify({ masterVolume: 'keras', musicVolume: 500, muted: 'ya', language: 'fr', screenShake: false }));
    const s = loadSettings(kv);
    expect(s.masterVolume).toBe(DEFAULT_SETTINGS.masterVolume); expect(s.musicVolume).toBe(100); expect(s.muted).toBe(false); expect(s.language).toBe('id'); expect(s.screenShake).toBe(false);
    kv.setItem(SETTINGS_KEY, '###'); expect(loadSettings(kv)).toEqual({ ...DEFAULT_SETTINGS });
    expect(() => persistSettings(new SettingsStore(), boom)()).not.toThrow();
    const st = new SettingsStore(); persistSettings(st, boom); expect(() => st.set('muted', true)).not.toThrow();
  });
});
