import { LEVELS, starsFor } from '../game/data/levels';

/* Skema progres TETAP versi 1: level disimpan per id ('1-1', '2-3', ...). Id bab 2 baru dikenali `parseProgress`
   karena diturunkan dari LEVELS, sehingga simpanan lama dari Stage 07 terbaca apa adanya (tanpa migrasi). */
import { readJson, writeJson, type KV } from './storage';
export { SETTINGS_KEY } from './storage';

export const PROGRESS_KEY = 'lve.progress.v1';

export type Stars = 0 | 1 | 2 | 3;
export interface Progress { v: 1; levels: Record<string, { stars: Stars; best?: number }> }
export type LevelStatus = 'locked' | 'open' | 'done';

export const freshProgress = (): Progress => ({ v: 1, levels: {} });

const ids = new Set(LEVELS.map((l) => l.id));

/** Validasi ketat: data rusak/aneh → progres baru (tanpa melempar). Bintang di luar 1..3 dan id tak dikenal dibuang. */
export function parseProgress(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return freshProgress();
  const o = raw as { v?: unknown; levels?: unknown };
  if (o.v !== 1 || !o.levels || typeof o.levels !== 'object' || Array.isArray(o.levels)) return freshProgress();
  const out = freshProgress();
  for (const [id, val] of Object.entries(o.levels as Record<string, unknown>)) {
    if (!ids.has(id) || !val || typeof val !== 'object') continue;
    const s = (val as { stars?: unknown }).stars;
    if (s !== 1 && s !== 2 && s !== 3) continue;
    const best = (val as { best?: unknown }).best;
    out.levels[id] = typeof best === 'number' && Number.isFinite(best) && best > 0 ? { stars: s, best } : { stars: s };
  }
  return out;
}

export function statusOf(p: Progress, id: string): LevelStatus {
  if (p.levels[id]) return 'done';
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i < 0) return 'locked';
  return i === 0 || p.levels[LEVELS[i - 1]!.id] ? 'open' : 'locked';
}

/** Catat hasil menang; bintang & waktu terbaik hanya naik/membaik. Mengembalikan progres baru (tidak mengubah yang lama). */
export function recordWin(p: Progress, id: string, guardsUsed: number, plantsLost: number, time: number): { progress: Progress; stars: Stars; improved: boolean } {
  const stars = starsFor(true, guardsUsed, plantsLost);
  const old = p.levels[id];
  const nextStars = Math.max(old?.stars ?? 0, stars) as Stars;
  const best = old?.best !== undefined ? Math.min(old.best, time) : time;
  return { progress: { v: 1, levels: { ...p.levels, [id]: { stars: nextStars, best } } }, stars, improved: !old || stars > old.stars };
}

export const totalStars = (p: Progress): number => Object.values(p.levels).reduce((n, l) => n + l.stars, 0);

/** Bintang diraih / maksimum / level selesai untuk satu bab. */
export function chapterStats(p: Progress, chapter: 1 | 2): { stars: number; max: number; done: number; total: number } {
  const lv = LEVELS.filter((l) => l.chapter === chapter);
  return { stars: lv.reduce((n, l) => n + (p.levels[l.id]?.stars ?? 0), 0), max: lv.length * 3, done: lv.filter((l) => p.levels[l.id]).length, total: lv.length };
}

export class ProgressStore {
  private p: Progress;
  constructor(private kv: KV | null) { this.p = parseProgress(readJson(kv, PROGRESS_KEY)); }
  get(): Progress { return this.p; }
  win(id: string, guardsUsed: number, plantsLost: number, time: number): { stars: Stars; improved: boolean } {
    const r = recordWin(this.p, id, guardsUsed, plantsLost, time);
    this.p = r.progress; writeJson(this.kv, PROGRESS_KEY, this.p);
    return { stars: r.stars, improved: r.improved };
  }
  reset(): void { this.p = freshProgress(); writeJson(this.kv, PROGRESS_KEY, this.p); }
}
