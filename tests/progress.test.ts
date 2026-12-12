import { describe, it, expect } from 'vitest';
import { parseProgress, statusOf, recordWin, recordSurvival, survivalBest, ProgressStore, freshProgress, totalStars, chapterStats, PROGRESS_KEY } from '../src/app/progress';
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

describe('Progres bab 2 (Stage 08) dan kompatibilitas skema versi 1', () => {
  const ch1Done = (): ReturnType<typeof freshProgress> => { let p = freshProgress(); for (let i = 1; i <= 7; i++) p = recordWin(p, `1-${i}`, 0, 0, 100 + i).progress; return p; };
  it('bab 2 terkunci sampai 1-7 selesai; 2-1 terbuka setelahnya; lalu berurutan', () => {
    let p = freshProgress();
    for (let i = 1; i <= 6; i++) p = recordWin(p, `1-${i}`, 0, 0, 100).progress;
    expect(statusOf(p, '1-7')).toBe('open'); expect(statusOf(p, '2-1')).toBe('locked');
    p = recordWin(p, '1-7', 0, 0, 100).progress;
    expect(statusOf(p, '2-1')).toBe('open'); expect(statusOf(p, '2-2')).toBe('locked');
    p = recordWin(p, '2-1', 1, 2, 300).progress;
    expect(statusOf(p, '2-1')).toBe('done'); expect(statusOf(p, '2-2')).toBe('open'); expect(statusOf(p, '2-7')).toBe('locked');
  });
  it('simpanan lama Stage 07 (v1, hanya 1-x) terbaca utuh tanpa migrasi; id bab 2 kini dikenali', () => {
    const old = { v: 1, levels: { '1-1': { stars: 3, best: 90 }, '1-2': { stars: 2, best: 120 }, '1-3': { stars: 1 } } };
    const p = parseProgress(JSON.parse(JSON.stringify(old)));
    expect(p).toEqual(old);
    const withCh2 = parseProgress({ v: 1, levels: { ...old.levels, '2-1': { stars: 3, best: 200 }, '2-9': { stars: 3 }, '3-1': { stars: 3 } } });
    expect(withCh2.levels['2-1']).toEqual({ stars: 3, best: 200 });
    expect(withCh2.levels['2-9']).toBeUndefined(); expect(withCh2.levels['3-1']).toBeUndefined();
    const kv = new MemKV(); kv.setItem(PROGRESS_KEY, JSON.stringify(old));
    expect(new ProgressStore(kv).get()).toEqual(old);
    expect(PROGRESS_KEY).toBe('lve.progress.v1');
  });
  it('bintang per bab dan total; bintang bab 2 memakai aturan yang sama', () => {
    let p = ch1Done();
    expect(chapterStats(p, 1)).toEqual({ stars: 21, max: 21, done: 7, total: 7 });
    expect(chapterStats(p, 2)).toEqual({ stars: 0, max: 21, done: 0, total: 7 });
    const a = recordWin(p, '2-1', 0, 3, 300); expect(a.stars).toBe(3);
    const b = recordWin(p, '2-2', 2, 0, 300); expect(b.stars).toBe(2);
    const c = recordWin(p, '2-3', 3, 0, 300); expect(c.stars).toBe(1);
    p = recordWin(recordWin(a.progress, '2-2', 2, 0, 300).progress, '2-3', 3, 0, 300).progress;
    expect(chapterStats(p, 2)).toEqual({ stars: 6, max: 21, done: 3, total: 7 });
    expect(totalStars(p)).toBe(27);
  });
});

describe('Rekor Survival (Stage 08 Bagian B) dalam skema versi 1', () => {
  it('rekor hanya naik; seri dipecah jumlah zombie; skor 0 dan lingkungan asing diabaikan; progres lama tidak berubah', () => {
    const p0 = freshProgress();
    const a = recordSurvival(p0, 's1', { waves: 5, kills: 20 }); expect(a.record).toBe(true); expect(survivalBest(a.progress, 's1')).toEqual({ waves: 5, kills: 20 }); expect(p0.survival).toBeUndefined();
    expect(recordSurvival(a.progress, 's1', { waves: 4, kills: 99 }).record).toBe(false);
    expect(recordSurvival(a.progress, 's1', { waves: 5, kills: 21 }).progress.survival!.s1).toEqual({ waves: 5, kills: 21 });
    expect(recordSurvival(a.progress, 's1', { waves: 5, kills: 20 }).record).toBe(false);
    expect(recordSurvival(a.progress, 's2', { waves: 1, kills: 3 }).progress.survival).toEqual({ s1: { waves: 5, kills: 20 }, s2: { waves: 1, kills: 3 } });
    expect(recordSurvival(p0, 's1', { waves: 0, kills: 0 }).record).toBe(false);
    expect(recordSurvival(p0, 'xx', { waves: 9, kills: 9 }).record).toBe(false);
  });
  it('rekor tidak menghapus bintang kampanye dan sebaliknya (recordWin mempertahankan rekor)', () => {
    let p = recordSurvival(freshProgress(), 's3', { waves: 7, kills: 40 }).progress;
    p = recordWin(p, '1-1', 0, 0, 100).progress;
    expect(p.survival).toEqual({ s3: { waves: 7, kills: 40 } }); expect(p.levels['1-1']!.stars).toBe(3);
    expect(totalStars(p)).toBe(3);
  });
  it('simpan & muat; simpanan Stage 07 (tanpa kunci survival) tetap terbaca; data rekor rusak dibuang tanpa galat', () => {
    const kv = new MemKV(); const s = new ProgressStore(kv);
    expect(s.survival('s2', { waves: 3, kills: 9 })).toBe(true); expect(s.survival('s2', { waves: 2, kills: 50 })).toBe(false);
    expect(new ProgressStore(kv).get().survival).toEqual({ s2: { waves: 3, kills: 9 } });
    const old = JSON.stringify({ v: 1, levels: { '1-1': { stars: 2, best: 120 } } });
    kv.setItem(PROGRESS_KEY, old); const loaded = new ProgressStore(kv).get();
    expect(loaded.levels['1-1']).toEqual({ stars: 2, best: 120 }); expect(loaded.survival).toBeUndefined();
    const bad = parseProgress({ v: 1, levels: {}, survival: { s1: { waves: 5, kills: 3 }, s2: { waves: -1, kills: 3 }, s3: { waves: 1.5, kills: 2 }, s4: 'x', s9: { waves: 1, kills: 1 }, s5: { waves: 0, kills: 0 }, s6: { waves: 'a', kills: 1 } } });
    expect(bad.survival).toEqual({ s1: { waves: 5, kills: 3 } });
    for (const junk of [5, 'x', [], null]) expect(parseProgress({ v: 1, levels: {}, survival: junk })).toEqual(freshProgress());
  });
  it('penyimpanan rusak/tidak ada: rekor tetap tercatat di memori tanpa melempar galat', () => {
    for (const kv of [null, boom]) { const s = new ProgressStore(kv); expect(() => s.survival('s1', { waves: 2, kills: 4 })).not.toThrow(); expect(s.get().survival!.s1).toEqual({ waves: 2, kills: 4 }); }
  });
  it('reset menghapus rekor', () => {
    const kv = new MemKV(); const s = new ProgressStore(kv); s.survival('s1', { waves: 2, kills: 4 }); s.reset();
    expect(s.get().survival).toBeUndefined(); expect(new ProgressStore(kv).get().survival).toBeUndefined();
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
