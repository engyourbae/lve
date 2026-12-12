import type { PlantId } from './plants';
import type { ZombieId } from './zombies';
import type { SimMapDef, SpawnSpec, WaveDef } from '../sim/waves';
import { Rng } from '../sim/rng';
import { LEVELS, type LevelDef } from './levels';
import { STAGES, type StageDef } from './stages';

/**
 * Mode Survival (Stage 08 Bagian B): gelombang tanpa akhir yang makin sulit di satu lingkungan.
 * SEMUA angka kesulitan ada di `SURVIVAL` di bawah; generator tidak punya cabang per id zombie atau lingkungan.
 * Generator murni & deterministik: gelombang ke-n selalu sama (RNG kecil berbiji dari n), sehingga uji bisa mereproduksi.
 */

/** Satu jenis zombie yang boleh muncul di Survival. */
export interface SurvivalZombie {
  zid: ZombieId;
  /** Harga dalam "anggaran gelombang": zombie tangguh lebih mahal sehingga muncul lebih sedikit. */
  cost: number;
  /** Gelombang pertama zombie ini boleh muncul. */
  from: number;
  /** Bobot pemilihan relatif terhadap jenis lain yang sudah terbuka. */
  weight: number;
  /** Batas jumlah per gelombang (mini bos). */
  cap?: number;
}

export interface SurvivalTuning {
  /** Detik hingga gelombang 1. */
  firstAt: number;
  /** Jeda antar gelombang: mulai, turun `step` tiap gelombang, tidak kurang dari `min`. */
  interval: { start: number; step: number; min: number };
  /** Anggaran = base + perWave·n + quad·n², lalu × bigMult pada gelombang besar. */
  budget: { base: number; perWave: number; quad: number };
  /** Gelombang besar tiap sekian gelombang (5, 10, 15, …). */
  bigEvery: number;
  bigBudgetMult: number;
  /** Jeda antar kemunculan dalam satu gelombang: `spread` × jeda gelombang ÷ jumlah zombie, dijepit min..max. */
  gap: { spread: number; min: number; max: number };
  /** Batas zombie hidup bersamaan di papan (spawn ditunda, tidak dibuang). Menjaga FPS di HP pada gelombang tinggi. */
  maxAlive: number;
  zombies: readonly SurvivalZombie[];
}

export const SURVIVAL: SurvivalTuning = {
  firstAt: 24,
  interval: { start: 34, step: 0.6, min: 22 },
  budget: { base: 1.2, perWave: 1.1, quad: 0.11 },
  bigEvery: 5,
  bigBudgetMult: 1.5,
  gap: { spread: 0.7, min: 0.9, max: 4 },
  maxAlive: 48,
  zombies: [
    { zid: 'abdul', cost: 1, from: 1, weight: 10 },
    { zid: 'udin', cost: 1, from: 2, weight: 5 },
    { zid: 'budi', cost: 2, from: 3, weight: 5 },
    { zid: 'roni', cost: 2, from: 4, weight: 3 },
    { zid: 'siti', cost: 2, from: 5, weight: 3 },
    { zid: 'dedi', cost: 2, from: 6, weight: 3 },
    { zid: 'agus', cost: 2, from: 6, weight: 3 },
    { zid: 'joko', cost: 4, from: 7, weight: 3, cap: 2 },
    { zid: 'tono', cost: 5, from: 9, weight: 2, cap: 1 },
    { zid: 'pakrt', cost: 5, from: 11, weight: 2, cap: 1 },
    { zid: 'bangjago', cost: 8, from: 14, weight: 2, cap: 2 },
    { zid: 'boskampung', cost: 22, from: 20, weight: 1, cap: 1 }
  ]
};

/** Jeda antar gelombang ke-n → n+1 (detik). */
export const intervalAfter = (n: number, t: SurvivalTuning = SURVIVAL): number => Math.max(t.interval.min, t.interval.start - t.interval.step * (n - 1));

/** Waktu mulai gelombang ke-n (n ≥ 1). */
export function waveStartAt(n: number, t: SurvivalTuning = SURVIVAL): number {
  let at = t.firstAt;
  for (let k = 1; k < n; k++) at += intervalAfter(k, t);
  return at;
}

export const isBigWave = (n: number, t: SurvivalTuning = SURVIVAL): boolean => n > 0 && n % t.bigEvery === 0;

/** Anggaran zombie gelombang ke-n. */
export function waveBudget(n: number, t: SurvivalTuning = SURVIVAL): number {
  const b = t.budget.base + t.budget.perWave * n + t.budget.quad * n * n;
  return Math.round(b * (isBigWave(n, t) ? t.bigBudgetMult : 1));
}

/** Gelombang ke-n (murni; n sama → hasil sama). */
export function survivalWave(n: number, t: SurvivalTuning = SURVIVAL): WaveDef {
  const pool = t.zombies.filter((z) => z.from <= n);
  const rng = new Rng((n * 2654435761 + 0x9e3779b9) >>> 0);
  const counts = new Map<ZombieId, number>();
  const order: ZombieId[] = [];
  let left = waveBudget(n, t);
  let total = 0;
  for (;;) {
    const ok = pool.filter((z) => z.cost <= left && (counts.get(z.zid) ?? 0) < (z.cap ?? Infinity));
    if (ok.length === 0) break;
    const sum = ok.reduce((s, z) => s + z.weight, 0);
    let r = rng.next() * sum;
    let pick = ok[ok.length - 1]!;
    for (const z of ok) { r -= z.weight; if (r < 0) { pick = z; break; } }
    if (!counts.has(pick.zid)) order.push(pick.zid);
    counts.set(pick.zid, (counts.get(pick.zid) ?? 0) + 1);
    left -= pick.cost; total++;
  }
  const gap = Math.min(t.gap.max, Math.max(t.gap.min, (t.gap.spread * intervalAfter(n, t)) / Math.max(1, total)));
  const spawns: SpawnSpec[] = order.map((zid) => ({ zid, count: counts.get(zid)!, gap }));
  const w: WaveDef = { at: waveStartAt(n, t), spawns };
  return isBigWave(n, t) ? { ...w, big: true } : w;
}

/** Jenis zombie yang sudah terbuka pada gelombang n (untuk layar kalah / ensiklopedia). */
export const zombiesBy = (n: number, t: SurvivalTuning = SURVIVAL): ZombieId[] => t.zombies.filter((z) => z.from <= n).map((z) => z.zid);

// ===== Level semu Survival (agar layar pilih kartu & layar bermain dipakai ulang) =====
export const SURVIVAL_PREFIX = 'S-';
export const survivalId = (stageId: string): string => `${SURVIVAL_PREFIX}${stageId}`;
export const isSurvival = (l: Pick<LevelDef, 'mode'>): boolean => l.mode === 'survival';

/** Lingkungan yang sudah dibuka: yang dipakai level kampanye yang tidak terkunci (terbuka atau selesai). */
export function unlockedStageIds(isLocked: (levelId: string) => boolean): string[] {
  const open = new Set(LEVELS.filter((l) => !isLocked(l.id)).map((l) => l.stageId));
  return STAGES.filter((s) => open.has(s.id)).map((s) => s.id);
}

const MAX_CARDS = 8;

/**
 * LevelDef untuk Survival di satu lingkungan. Kartu yang boleh dibawa = gabungan tanaman dari semua level
 * kampanye yang tidak terkunci (jadi tidak membuka tanaman yang belum pernah dilihat pemain); maks 8 kartu.
 */
export function survivalLevel(stageId: string, isLocked: (levelId: string) => boolean): LevelDef {
  const stage = STAGES.find((s) => s.id === stageId);
  if (!stage) throw new Error(`Lingkungan tidak dikenal: ${stageId}`);
  const open = LEVELS.filter((l) => !isLocked(l.id));
  const available = [...new Set<PlantId>(open.flatMap((l) => [...l.available]))];
  const base = LEVELS[0]!;
  return {
    id: survivalId(stageId), chapter: 2, number: 0, mode: 'survival', name: `Survival · ${stage.name}`, stageId,
    available: available.length ? available : base.available, newPlants: [], newZombies: [],
    maxCards: Math.min(MAX_CARDS, Math.max(2, available.length)), startSun: 250, waves: [],
    wakwe: 'Bertahan selama mungkin, Nak. Gerobak pengaman cuma sekali pakai!'
  };
}

/** Peta simulasi Survival: tanpa daftar gelombang tetap; gelombang dibangkitkan `survivalWave`. */
export function survivalMap(level: LevelDef, picked: readonly PlantId[]): SimMapDef {
  const ok = picked.filter((p, i) => level.available.includes(p) && picked.indexOf(p) === i).slice(0, level.maxCards);
  return { id: level.id, name: level.name, loadout: ok, startSun: level.startSun, skySun: true, waves: [], endless: (n) => survivalWave(n), maxAlive: SURVIVAL.maxAlive };
}

export const stageById = (id: string): StageDef | undefined => STAGES.find((s) => s.id === id);

/** Skor Survival: gelombang dilewati dulu, lalu zombie dikalahkan. */
export interface SurvivalScore { waves: number; kills: number }
export const betterScore = (a: SurvivalScore, b: SurvivalScore | undefined): boolean => !b || a.waves > b.waves || (a.waves === b.waves && a.kills > b.kills);
