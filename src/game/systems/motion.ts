/**
 * Kebijakan gerak & anggaran efek. Satu sumber kebenaran untuk "reduced motion" dan batas partikel (maks 120 aktif).
 * Murni (tanpa Phaser) sehingga bisa diuji.
 */
export interface MotionPolicy {
  /** Partikel pecah/debu/cipratan. */
  particles: boolean;
  /** Getar kamera/banner. */
  shake: boolean;
  /** Lompat lajur (Roni) dianimasikan; jika false, pindah lajur seketika. */
  laneHop: boolean;
  /** Cuaca bergerak (hujan jatuh, kabut mengalir, daun, kunang-kunang). Jika false: gambar diam. */
  ambientMotion: boolean;
  /** Denyut/kedip peringatan. Jika false: tampilan statis yang tetap jelas. */
  pulse: boolean;
  /** Transisi fade antar lingkungan. */
  fade: boolean;
  /** Cincin/gelombang kejut kemampuan. */
  rings: boolean;
}

export function motionPolicy(reducedMotion: boolean, screenShake: boolean): MotionPolicy {
  const m = !reducedMotion;
  return { particles: m, shake: m && screenShake, laneHop: m, ambientMotion: m, pulse: m, fade: m, rings: m };
}

/** Anggaran total partikel aktif bersamaan. Jumlah semua kolam harus ≤ MAX_ACTIVE_PARTICLES. */
export const MAX_ACTIVE_PARTICLES = 120;
export const PARTICLE_BUDGET = {
  /** Ledakan sesaat (FxPool): tanam, kena, mati, debu gerobak, cipratan. */
  burst: 56,
  /** Cuaca (hujan/kabut/daun/kunang-kunang/bara). */
  weather: 56,
  /** Riak hujan di tanah. */
  ripples: 8
} as const;

/**
 * Stage 09-V5: efek berbentuk (petir, akar, ledakan, tebasan, ...) mengambil jatah dari anggaran `burst`, BUKAN tambahan di atasnya:
 * kolam partikel di scene berukuran BURST_POOL, bentuk-bentuk berukuran FX_SHAPE_SLOTS; jumlah keduanya = PARTICLE_BUDGET.burst.
 */
export const FX_SHAPE_SLOTS = 8;
export const BURST_POOL: number = PARTICLE_BUDGET.burst - FX_SHAPE_SLOTS;

export const totalParticleBudget = (): number => Object.values(PARTICLE_BUDGET).reduce((a, b) => a + b, 0);

/** Tinggi lompatan lajur (px) pada progres k (0..1); selalu 0 saat reduced motion. */
export const hopLift = (k: number, reduced: boolean): number => (reduced ? 0 : -Math.sin(Math.PI * k) * 34);
