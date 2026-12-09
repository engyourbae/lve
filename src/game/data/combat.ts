import { PLANT_BY_ID, type PlantId } from './plants';
import type { ZombieId } from './zombies';

/**
 * Data tempur untuk simulasi (Stage 03). Satuan: kolom papan (1 = satu petak), detik, poin HP.
 * SEMUA angka di sini adalah nilai awal peta uji, BUKAN keputusan balance final (lihat docs/BALANCE.md; Stage 09).
 * Biaya & cooldown tanaman dibaca dari data kartu (`plants.ts`) agar tidak ada dua sumber kebenaran.
 */
export const SIM = {
  /** Langkah simulasi tetap. */
  step: 1 / 60,
  /** Batas delta per frame (detik) → lonjakan setelah tab tersembunyi tidak meledak. */
  maxFrameDelta: 0.25,
  /** Batas langkah per frame; sisa waktu dibuang agar tidak terjadi spiral kematian. */
  maxStepsPerFrame: 6,

  rows: 5,
  cols: 9,
  /** Posisi spawn zombie (kolom; di luar sisi kanan papan). */
  spawnX: 9.45,
  /** Zombie hanya bisa dibidik jika x ≤ nilai ini (sudah terlihat di papan). */
  targetableX: 9.2,

  startSun: 150,
  maxSun: 9990,
  sunValue: 25,
  skyFirstAt: 5,
  skyEvery: [7, 10] as readonly [number, number],
  skyFallTime: 3,
  sunGroundLife: 9,
  plantSunPopTime: 0.6,
  sunPickRadius: 0.42,

  /** Pengembalian saat tanaman dicabut = rasio × biaya (dibulatkan ke bawah). */
  refundRatio: 0.5,

  /** Lama animasi mati sebelum entitas dibuang (detik). Disamakan dengan DIE_MS visual. */
  dyingTime: 0.9,
  /** Setengah lebar hurtbox zombie / jarak gigit. */
  zombieHalfWidth: 0.3,
  biteReach: 0.85,

  /** Pengaman lajur (gerobak): aktif saat zombie mencapai garis rumah. */
  guardTriggerX: 0.1,
  breachX: -0.3,
  guardSpeed: 7,
  guardReach: 0.45
} as const;

export type PlantBehavior =
  | { kind: 'producer'; hp: number; firstAfter: number; every: number; value: number }
  | { kind: 'shooter'; hp: number; interval: number; damage: number; projectileSpeed: number; arm: number }
  | { kind: 'wall'; hp: number }
  /** Kemampuan berkala. range = kolom di depan; radius = percikan; chain = jumlah target. */
  | { kind: 'heal'; hp: number; interval: number; amount: number }
  | { kind: 'strike'; hp: number; interval: number; damage: number; range: number; chain?: number; radius?: number; slow?: number; slowTime?: number; ult?: Ultimate };

export interface Ultimate { every: number; damage: number; minTargets: number }
export type PlantCombatDef = PlantBehavior & { id: PlantId };

/** Tanaman yang sudah punya perilaku nyata di Stage 03. Sisanya (Stage 04) tidak ada di loadout peta uji. */
export const PLANT_COMBAT: readonly PlantCombatDef[] = [
  { id: 'suryasprout', kind: 'producer', hp: 300, firstAfter: 6, every: 12, value: 25 },
  { id: 'barabiji', kind: 'shooter', hp: 300, interval: 1.4, damage: 20, projectileSpeed: 5.5, arm: 0.6 },
  { id: 'pakuperisai', kind: 'wall', hp: 1200 },
  { id: 'embunmadu', kind: 'heal', hp: 300, interval: 4, amount: 60 },
  { id: 'akarjerat', kind: 'strike', hp: 350, interval: 2, damage: 8, range: 2.5, chain: 9, slow: 0.5, slowTime: 2.5 },
  { id: 'petirpandan', kind: 'strike', hp: 300, interval: 2, damage: 25, range: 5, chain: 3 },
  { id: 'meriamnangka', kind: 'strike', hp: 300, interval: 6, damage: 120, range: 9, radius: 1.2 },
  { id: 'kabutmelati', kind: 'strike', hp: 300, interval: 2.5, damage: 15, range: 3, chain: 9, slow: 0.8, slowTime: 1.5 },
  { id: 'rotanranger', kind: 'shooter', hp: 250, interval: 2.2, damage: 35, projectileSpeed: 8, arm: 1 },
  { id: 'lutio', kind: 'strike', hp: 900, interval: 1.2, damage: 45, range: 6, radius: 0.6, ult: { every: 30, damage: 300, minTargets: 3 } }
];
export const PLANT_COMBAT_BY_ID: ReadonlyMap<PlantId, PlantCombatDef> = new Map(PLANT_COMBAT.map((p) => [p.id, p]));

export interface ZombieCombatDef {
  id: ZombieId;
  hp: number;
  speed: number;        // kolom/detik
  biteDamage: number;
  biteInterval: number; // detik
}

/** Zombie placeholder peta uji: hanya statistik dasar. Kemampuan khusus = Stage 05. */
export const ZOMBIE_COMBAT: readonly ZombieCombatDef[] = [
  { id: 'abdul', hp: 200, speed: 0.22, biteDamage: 15, biteInterval: 0.5 },
  { id: 'udin', hp: 120, speed: 0.46, biteDamage: 15, biteInterval: 0.5 },
  { id: 'joko', hp: 640, speed: 0.14, biteDamage: 40, biteInterval: 0.6 }
];
export const ZOMBIE_COMBAT_BY_ID: ReadonlyMap<ZombieId, ZombieCombatDef> = new Map(ZOMBIE_COMBAT.map((z) => [z.id, z]));

export function plantCost(id: PlantId): number {
  const d = PLANT_BY_ID.get(id);
  if (!d) throw new Error(`Tanaman tidak dikenal: ${id}`);
  return d.provisionalCost;
}
export function plantCooldown(id: PlantId): number {
  const d = PLANT_BY_ID.get(id);
  if (!d) throw new Error(`Tanaman tidak dikenal: ${id}`);
  return d.provisionalCooldown;
}

/** Validasi data tempur (dipanggil dari tes & saat membuat Simulation). Melempar jika tidak valid. */
export function validateCombatData(): void {
  for (const p of PLANT_COMBAT) {
    if (!PLANT_BY_ID.has(p.id)) throw new Error(`PLANT_COMBAT: id tidak dikenal ${p.id}`);
    if (!(p.hp > 0)) throw new Error(`${p.id}: hp harus > 0`);
    if (p.kind === 'shooter' && !(p.interval > 0 && p.damage > 0 && p.projectileSpeed > 0)) throw new Error(`${p.id}: statistik penembak tidak valid`);
    if (p.kind === 'producer' && !(p.every > 0 && p.value > 0 && p.firstAfter >= 0)) throw new Error(`${p.id}: statistik produsen tidak valid`);
  }
  for (const z of ZOMBIE_COMBAT) {
    if (!(z.hp > 0 && z.speed > 0 && z.biteDamage > 0 && z.biteInterval > 0)) throw new Error(`${z.id}: statistik zombie tidak valid`);
  }
}
