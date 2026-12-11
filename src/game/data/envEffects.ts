import type { PlantId } from './plants';

/**
 * Efek lingkungan Stage 06 — SEMUA berbasis data. Simulasi hanya membaca `EnvEffects`; tidak ada `if (env.id === ...)`.
 * Angka di sini adalah nilai awal (lihat docs/BALANCE.md bagian "Efek lingkungan Stage 06").
 */
export type PlantTag = 'fire' | 'lightning' | 'explosive' | 'mushroom' | 'light';

export const PLANT_TAGS: Readonly<Record<PlantId, readonly PlantTag[]>> = {
  suryasprout: ['light'],
  barabiji: ['fire'],
  pakuperisai: [],
  embunmadu: [],
  akarjerat: [],
  petirpandan: ['lightning'],
  meriamnangka: ['explosive'],
  kabutmelati: ['mushroom'],
  rotanranger: [],
  lutio: ['light']
};

/** Pengubah per tag. Pengali 1 = tidak berubah. */
export interface TagMod { cost?: number; damage?: number }

export interface FogRule {
  /** Berapa petak di depan tanaman yang bisa dibidik tanpa penerangan. */
  sight: number;
  /** Tanaman bertag `light` memberi tambahan sight pada tanaman dalam radius petak ini. */
  lightRadius: number;
  lightBonus: number;
  /** Zombie dengan x <= nilai ini selalu terlihat (dekat rumah). */
  nearX: number;
}

export interface EnvEffects {
  /** Pengali jeda Sun langit. 1 = normal, >1 lebih jarang, `null` = tidak ada Sun langit. */
  skyEvery: number | null;
  /** Pengubah per tag tanaman (biaya/damage). */
  tagMods: Partial<Record<PlantTag, TagMod>>;
  /** Jumlah petak bergenangan (posisi deterministik dari `puddleSeed`), dan pengali kecepatan zombie di genangan. */
  puddles: number;
  puddleSlow: number;
  fog: FogRule | null;
  /** Sun awal tambahan (kompensasi bila Sun langit tidak ada). */
  startSunBonus: number;
}

export const NO_EFFECTS: EnvEffects = { skyEvery: 1, tagMods: {}, puddles: 0, puddleSlow: 1, fog: null, startSunBonus: 0 };

const fx = (e: Partial<EnvEffects>): EnvEffects => ({ ...NO_EFFECTS, ...e });

export const EFFECTS = {
  siang: fx({}),
  sore: fx({ skyEvery: 1.25 }),
  tanahBasah: fx({ puddles: 8, puddleSlow: 0.8 }),
  malam: fx({ skyEvery: 2.4, tagMods: { mushroom: { cost: 0.8, damage: 1.25 } } }),
  kabut: fx({ fog: { sight: 4.5, lightRadius: 1, lightBonus: 3, nearX: 3.5 } }),
  hujan: fx({ puddles: 10, puddleSlow: 0.78, tagMods: { fire: { damage: 0.7 }, explosive: { damage: 0.85 }, lightning: { damage: 1.3 } } }),
  bos: fx({ skyEvery: null, startSunBonus: 200 })
} as const satisfies Record<string, EnvEffects>;

/** Pengali gabungan semua tag tanaman untuk satu kunci. */
export function tagFactor(fxr: EnvEffects, plant: PlantId, key: keyof TagMod): number {
  let f = 1;
  for (const t of PLANT_TAGS[plant]) f *= fxr.tagMods[t]?.[key] ?? 1;
  return f;
}

/** Petak genangan: deterministik dari id lingkungan (sama untuk simulasi dan latar). Berpasangan [row, col]. */
export function puddleCells(envId: string, count: number, rows = 5, cols = 9): readonly (readonly [number, number])[] {
  let s = 0;
  for (let i = 0; i < envId.length; i++) s = (Math.imul(s, 31) + envId.charCodeAt(i)) | 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out: [number, number][] = [];
  const taken = new Set<number>();
  const max = Math.min(count, rows * cols);
  // kolom 0 dikecualikan agar petak awal pemain tetap bersih
  while (out.length < max) {
    const row = Math.floor(rnd() * rows), col = 1 + Math.floor(rnd() * (cols - 1));
    const k = row * cols + col;
    if (taken.has(k)) continue;
    taken.add(k); out.push([row, col]);
  }
  return out;
}
