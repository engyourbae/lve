import type { AnimSpec, AnimState } from '../data/visual';

/** Fondasi animasi: fungsi murni (waktu → offset). Dipakai scene & bisa diuji. */
export interface Pose { dx: number; dy: number; rot: number; sx: number; sy: number; tint: number | null; alpha: number }
export const NEUTRAL: Pose = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, tint: null, alpha: 1 };

const TAU = Math.PI * 2;

export function idlePose(spec: AnimSpec, t: number, phase: number, reduced: boolean): Pose {
  if (reduced) return NEUTRAL;
  const k = ((t / spec.period) + phase) * TAU;
  // napas: naik-turun + squash/stretch ringan agar tanaman/zombie terasa hidup
  return { ...NEUTRAL, dy: Math.sin(k) * spec.idleBob * -1, rot: Math.sin(k * 0.5 + 1) * spec.idleSway, sx: 1 + 0.028 * Math.sin(k), sy: 1 - 0.034 * Math.sin(k) };
}

export function walkPose(spec: AnimSpec, walkPeriod: number, t: number, phase: number, reduced: boolean): Pose {
  if (reduced) return NEUTRAL;
  const k = ((t / walkPeriod) + phase) * TAU;
  const step = Math.abs(Math.sin(k));
  // langkah jelas: tubuh naik saat melangkah, menekan (squash) saat kaki menyentuh tanah, miring ke arah langkah
  return { ...NEUTRAL, dx: Math.sin(k) * 1.6, dy: -step * spec.idleBob * 2.6, rot: Math.sin(k) * spec.idleSway * 1.5, sy: 1 - (1 - step) * 0.045, sx: 1 + (1 - step) * 0.04 };
}

/** Terkena serangan: terhuyung ke belakang + kilat putih. elapsed dalam ms. Selesai setelah HURT_MS. */
export const HURT_MS = 380;
export function hurtPose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / HURT_MS);
  const flash = p < 0.35 ? 0xffffff : null;
  if (reduced) return { ...NEUTRAL, tint: flash };
  const wob = Math.sin(p * Math.PI);
  return { ...NEUTRAL, rot: 10 * wob, dx: 5 * wob, dy: -3 * wob, sx: 1 - 0.1 * wob, sy: 1 + 0.06 * wob, tint: flash };
}

export const ATTACK_MS = 420;
/**
 * Serang: aba-aba (menekan sedikit ke belakang) lalu melesat ke depan dan kembali. `dir` = arah depan:
 * -1 zombie (menghadap kiri, bawaan), +1 tanaman (menghadap kanan).
 */
export function attackPose(elapsed: number, reduced: boolean, dir: 1 | -1 = -1): Pose {
  const p = Math.min(1, elapsed / ATTACK_MS);
  if (reduced) return NEUTRAL;
  const wind = p < 0.28 ? Math.sin((p / 0.28) * Math.PI * 0.5) : Math.max(0, 1 - (p - 0.28) / 0.2); // 0→1→0 (aba-aba)
  const w = p < 0.28 ? 0 : Math.sin(((p - 0.28) / 0.72) * Math.PI); // lesatan 0→1→0
  return { ...NEUTRAL, sx: 1 - 0.07 * wind + 0.2 * w, sy: 1 + 0.05 * wind - 0.13 * w, dx: dir * (-3 * wind + 6 * w), dy: 2 * w, rot: dir * (-3 * wind + 6 * w) };
}

/** Tanam: tumbuh dari tanah dengan membal (overshoot) lalu mantap. Alasnya di titik pijak. */
export const GROW_MS = 460;
export function growPose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / GROW_MS);
  if (reduced) return { ...NEUTRAL, alpha: Math.min(1, 0.4 + p * 0.6) };
  const e = p < 0.6 ? (p / 0.6) * 1.12 : 1.12 - 0.12 * ((p - 0.6) / 0.4); // 0→1.12→1
  const f = Math.max(0.05, e);
  return { ...NEUTRAL, sx: 1 - (f - 1) * 0.35, sy: f, alpha: Math.min(1, p * 4) };
}

export const DIE_MS = 900;
export function diePose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / DIE_MS);
  if (reduced) return { ...NEUTRAL, alpha: 1 - p };
  // tanpa rotasi: runtuh pipih ke tanah (squash melebar) sambil tergelincir ke belakang
  return { ...NEUTRAL, dx: 14 * p, dy: 10 * p * p, sx: 1 + 0.22 * p, sy: 1 - 0.5 * p * p, alpha: p >= 1 ? 0 : Math.max(0, 1 - Math.max(0, (p - 0.55) / 0.45)) };
}

export function stateDuration(s: AnimState): number {
  return s === 'hurt' ? HURT_MS : s === 'attack' ? ATTACK_MS : s === 'die' ? DIE_MS : s === 'grow' ? GROW_MS : Infinity;
}
