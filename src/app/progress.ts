import { LEVELS, starsFor } from '../game/data/levels';
import { STAGES } from '../game/data/stages';
import { betterScore, type SurvivalScore } from '../game/data/survival';
import { PLANTS, type PlantId } from '../game/data/plants';
import { ZOMBIES, type ZombieId } from '../game/data/zombies';
import { seenKey } from '../game/data/tips';
import { CHALLENGES } from '../game/data/challenges';

/* Skema progres TETAP versi 1: level disimpan per id ('1-1', '2-3', ...). Id bab 2 baru dikenali `parseProgress`
   karena diturunkan dari LEVELS, sehingga simpanan lama dari Stage 07 terbaca apa adanya (tanpa migrasi). */
import { readJson, writeJson, type KV } from './storage';
export { SETTINGS_KEY } from './storage';

export const PROGRESS_KEY = 'lve.progress.v1';

export type Stars = 0 | 1 | 2 | 3;
/** `survival` (opsional, ditambahkan Stage 08): rekor per id lingkungan ('s1'…). Simpanan lama tanpa kunci ini tetap sah. */
export interface Progress {
  v: 1; levels: Record<string, { stars: Stars; best?: number }>; survival?: Record<string, SurvivalScore>;
  /** Opsional (Stage 08 Bagian C): hal yang sudah dikenalkan/ditampilkan ('plant:id', 'zombie:id', 'level:id'). Simpanan lama tanpa kunci ini tetap sah. */
  seen?: string[];
  /** Opsional (Stage 09 Bagian A): hasil Challenge per id ('c1'…). Simpanan lama tanpa kunci ini tetap sah. */
  challenges?: Record<string, { stars: Stars; best?: number }>;
}
export type LevelStatus = 'locked' | 'open' | 'done';

export const freshProgress = (): Progress => ({ v: 1, levels: {} });

const ids = new Set(LEVELS.map((l) => l.id));
const stageIds = new Set(STAGES.map((s) => s.id));
const challengeIds = new Set(CHALLENGES.map((c) => c.id));
const seenIds = new Set<string>([...PLANTS.map((p) => seenKey.plant(p.id)), ...ZOMBIES.map((z) => seenKey.zombie(z.id)), ...LEVELS.map((l) => seenKey.level(l.id))]);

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
  const sv = (raw as { survival?: unknown }).survival;
  if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
    const rec: Record<string, SurvivalScore> = {};
    for (const [id, val] of Object.entries(sv as Record<string, unknown>)) {
      if (!stageIds.has(id) || !val || typeof val !== 'object') continue;
      const { waves, kills } = val as { waves?: unknown; kills?: unknown };
      if (typeof waves !== 'number' || !Number.isInteger(waves) || waves < 0 || waves > 100000) continue;
      if (typeof kills !== 'number' || !Number.isInteger(kills) || kills < 0 || kills > 10000000) continue;
      if (waves === 0 && kills === 0) continue;
      rec[id] = { waves, kills };
    }
    if (Object.keys(rec).length) out.survival = rec;
  }
  const seen = (raw as { seen?: unknown }).seen;
  if (Array.isArray(seen)) {
    const ok = [...new Set(seen.filter((k): k is string => typeof k === 'string' && seenIds.has(k)))];
    if (ok.length) out.seen = ok;
  }
  const ch = (raw as { challenges?: unknown }).challenges;
  if (ch && typeof ch === 'object' && !Array.isArray(ch)) {
    const rec: Record<string, { stars: Stars; best?: number }> = {};
    for (const [id, val] of Object.entries(ch as Record<string, unknown>)) {
      if (!challengeIds.has(id) || !val || typeof val !== 'object') continue;
      const s = (val as { stars?: unknown }).stars;
      if (s !== 1 && s !== 2 && s !== 3) continue;
      const best = (val as { best?: unknown }).best;
      rec[id] = typeof best === 'number' && Number.isFinite(best) && best > 0 ? { stars: s, best } : { stars: s };
    }
    if (Object.keys(rec).length) out.challenges = rec;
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
  return { progress: { ...p, v: 1, levels: { ...p.levels, [id]: { stars: nextStars, best } } }, stars, improved: !old || stars > old.stars };
}

export const totalStars = (p: Progress): number => Object.values(p.levels).reduce((n, l) => n + l.stars, 0);

/** Bintang diraih / maksimum / level selesai untuk satu bab. */
export function chapterStats(p: Progress, chapter: 1 | 2): { stars: number; max: number; done: number; total: number } {
  const lv = LEVELS.filter((l) => l.chapter === chapter);
  return { stars: lv.reduce((n, l) => n + (p.levels[l.id]?.stars ?? 0), 0), max: lv.length * 3, done: lv.filter((l) => p.levels[l.id]).length, total: lv.length };
}

/** Rekor Survival terbaik untuk satu lingkungan (atau undefined). */
export const survivalBest = (p: Progress, stageId: string): SurvivalScore | undefined => p.survival?.[stageId];

/** Catat hasil Survival; rekor hanya naik. Mengembalikan progres baru (tidak mengubah yang lama). */
export function recordSurvival(p: Progress, stageId: string, score: SurvivalScore): { progress: Progress; record: boolean } {
  const waves = Math.max(0, Math.floor(score.waves)), kills = Math.max(0, Math.floor(score.kills));
  const next = { waves, kills };
  if (!stageIds.has(stageId) || (waves === 0 && kills === 0) || !betterScore(next, p.survival?.[stageId])) return { progress: p, record: false };
  return { progress: { ...p, survival: { ...p.survival, [stageId]: next } }, record: true };
}

/* ===== Challenge (Stage 09 Bagian A) ===== */
/** Bab 1 selesai = semua level bab 1 punya bintang. Challenge baru terbuka setelah itu. */
export const chapter1Done = (p: Progress): boolean => LEVELS.filter((l) => l.chapter === 1).every((l) => p.levels[l.id]);

/** Terbuka bertahap: tantangan 1 setelah bab 1 selesai, tiap tantangan berikutnya setelah sebelumnya selesai. */
export function challengeStatus(p: Progress, id: string): LevelStatus {
  if (p.challenges?.[id]) return 'done';
  const i = CHALLENGES.findIndex((c) => c.id === id);
  if (i < 0 || !chapter1Done(p)) return 'locked';
  return i === 0 || p.challenges?.[CHALLENGES[i - 1]!.id] ? 'open' : 'locked';
}

/** Catat hasil menang Challenge; bintang naik / waktu membaik saja. Mengembalikan progres baru. */
export function recordChallenge(p: Progress, id: string, stars: Stars, time: number): { progress: Progress; improved: boolean } {
  if (!challengeIds.has(id) || stars < 1) return { progress: p, improved: false };
  const old = p.challenges?.[id];
  const best = old?.best !== undefined ? Math.min(old.best, time) : time;
  const next = { stars: Math.max(old?.stars ?? 0, stars) as Stars, best };
  return { progress: { ...p, challenges: { ...p.challenges, [id]: next } }, improved: !old || stars > old.stars };
}

export const challengeStars = (p: Progress): number => Object.values(p.challenges ?? {}).reduce((n, c) => n + c.stars, 0);

export const hasSeen = (p: Progress, key: string): boolean => !!p.seen?.includes(key);

/** Tandai beberapa kunci sebagai sudah dilihat. Mengembalikan objek yang sama bila tidak ada yang berubah. */
export function markSeen(p: Progress, keys: readonly string[]): Progress {
  const fresh = [...new Set(keys)].filter((k) => seenIds.has(k) && !hasSeen(p, k));
  return fresh.length ? { ...p, seen: [...(p.seen ?? []), ...fresh] } : p;
}

/** Tanaman yang sudah terbuka di progres: gabungan kartu level kampanye yang tidak terkunci (urutan sama dengan daftar tanaman). */
export function unlockedPlants(p: Progress): PlantId[] {
  const open = new Set<PlantId>(LEVELS.filter((l) => statusOf(p, l.id) !== 'locked').flatMap((l) => l.available));
  return PLANTS.map((x) => x.id).filter((id) => open.has(id));
}

/** Zombie yang sudah dikenal: diperkenalkan di level yang terbuka, atau muncul di jadwal level yang sudah selesai. */
export function knownZombies(p: Progress): ZombieId[] {
  const known = new Set<ZombieId>();
  for (const l of LEVELS) {
    const st = statusOf(p, l.id);
    if (st === 'locked') continue;
    for (const z of l.newZombies) known.add(z);
    if (st === 'done') for (const w of l.waves) for (const sp of w.spawns) known.add(sp.zid);
  }
  return ZOMBIES.map((x) => x.id).filter((id) => known.has(id));
}

/** Status level kampanye 'locked' untuk id tertentu (dipakai Survival untuk menentukan lingkungan terbuka). */
export const isLevelLocked = (p: Progress) => (id: string): boolean => statusOf(p, id) === 'locked';

export class ProgressStore {
  private p: Progress;
  constructor(private kv: KV | null) { this.p = parseProgress(readJson(kv, PROGRESS_KEY)); }
  get(): Progress { return this.p; }
  win(id: string, guardsUsed: number, plantsLost: number, time: number): { stars: Stars; improved: boolean } {
    const r = recordWin(this.p, id, guardsUsed, plantsLost, time);
    this.p = r.progress; writeJson(this.kv, PROGRESS_KEY, this.p);
    return { stars: r.stars, improved: r.improved };
  }
  /** Catat skor Survival; true bila rekor baru. Aman bila penyimpanan rusak. */
  survival(stageId: string, score: SurvivalScore): boolean {
    const r = recordSurvival(this.p, stageId, score);
    if (r.record) { this.p = r.progress; writeJson(this.kv, PROGRESS_KEY, this.p); }
    return r.record;
  }
  /** Catat kemenangan Challenge; kembalikan true bila bintang baru/lebih tinggi. */
  challengeWin(id: string, stars: Stars, time: number): boolean {
    const r = recordChallenge(this.p, id, stars, time);
    if (r.progress !== this.p) { this.p = r.progress; writeJson(this.kv, PROGRESS_KEY, this.p); }
    return r.improved;
  }
  hasSeen(key: string): boolean { return hasSeen(this.p, key); }
  /** Tandai dilihat dan simpan (aman bila penyimpanan rusak). */
  see(keys: readonly string[]): void {
    const next = markSeen(this.p, keys);
    if (next !== this.p) { this.p = next; writeJson(this.kv, PROGRESS_KEY, this.p); }
  }
  reset(): void { this.p = freshProgress(); writeJson(this.kv, PROGRESS_KEY, this.p); }
  /** Ganti seluruh progres (impor). Selalu disaring ulang lewat `parseProgress` sebelum disimpan. */
  replace(next: Progress): void { this.p = parseProgress(next); writeJson(this.kv, PROGRESS_KEY, this.p); }
}
