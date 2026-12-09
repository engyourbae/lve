import type { AnimSpec, AnimState } from '../data/visual';

/** Fondasi animasi: fungsi murni (waktu → offset). Dipakai scene & bisa diuji. */
export interface Pose { dy: number; rot: number; sx: number; sy: number; tint: number | null; alpha: number }
export const NEUTRAL: Pose = { dy: 0, rot: 0, sx: 1, sy: 1, tint: null, alpha: 1 };

const TAU = Math.PI * 2;

export function idlePose(spec: AnimSpec, t: number, phase: number, reduced: boolean): Pose {
  if (reduced) return NEUTRAL;
  const k = ((t / spec.period) + phase) * TAU;
  return { ...NEUTRAL, dy: Math.sin(k) * spec.idleBob * -1, rot: Math.sin(k * 0.5 + 1) * spec.idleSway };
}

export function walkPose(spec: AnimSpec, walkPeriod: number, t: number, phase: number, reduced: boolean): Pose {
  if (reduced) return NEUTRAL;
  const k = ((t / walkPeriod) + phase) * TAU;
  const step = Math.abs(Math.sin(k));
  return { ...NEUTRAL, dy: -step * spec.idleBob * 1.8, rot: Math.sin(k) * spec.idleSway * 0.9, sy: 1 - step * 0.02, sx: 1 + step * 0.02 };
}

/** Terkena serangan: terhuyung ke belakang + kilat putih. elapsed dalam ms. Selesai setelah HURT_MS. */
export const HURT_MS = 380;
export function hurtPose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / HURT_MS);
  const flash = p < 0.35 ? 0xffffff : null;
  if (reduced) return { ...NEUTRAL, tint: flash };
  const wob = Math.sin(p * Math.PI);
  return { ...NEUTRAL, rot: 12 * wob, dy: -3 * wob, sx: 1 - 0.06 * wob, tint: flash };
}

export const ATTACK_MS = 420;
export function attackPose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / ATTACK_MS);
  if (reduced) return NEUTRAL;
  const w = Math.sin(p * Math.PI);
  return { ...NEUTRAL, sx: 1 + 0.16 * w, sy: 1 - 0.1 * w, dy: 2 * w };
}

export const DIE_MS = 900;
export function diePose(elapsed: number, reduced: boolean): Pose {
  const p = Math.min(1, elapsed / DIE_MS);
  if (reduced) return { ...NEUTRAL, alpha: 1 - p };
  return { ...NEUTRAL, rot: -78 * p * p, dy: 14 * p, sy: 1 - 0.25 * p, alpha: p >= 1 ? 0 : Math.max(0, 1 - Math.max(0, (p - 0.55) / 0.45)) };
}

export function stateDuration(s: AnimState): number {
  return s === 'hurt' ? HURT_MS : s === 'attack' ? ATTACK_MS : s === 'die' ? DIE_MS : Infinity;
}
