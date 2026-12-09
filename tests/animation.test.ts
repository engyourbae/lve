import { describe, it, expect } from 'vitest';
import { idlePose, walkPose, hurtPose, attackPose, diePose, HURT_MS, DIE_MS, NEUTRAL } from '../src/game/art/animation';
import { PLANTS } from '../src/game/data/plants';

const spec = PLANTS[0]!.anim;

describe('fondasi animasi', () => {
  it('reduced motion menghasilkan pose netral (idle/walk/attack)', () => {
    expect(idlePose(spec, 1234, 0.3, true)).toEqual(NEUTRAL);
    expect(walkPose(spec, 900, 1234, 0.3, true)).toEqual(NEUTRAL);
    expect(attackPose(100, true)).toEqual(NEUTRAL);
  });
  it('idle bergerak seiring waktu & deterministik', () => {
    const a = idlePose(spec, 300, 0, false), b = idlePose(spec, 300, 0, false), c = idlePose(spec, 900, 0, false);
    expect(a).toEqual(b);
    expect(a.dy).not.toBe(c.dy);
    expect(Math.abs(a.dy)).toBeLessThanOrEqual(spec.idleBob + 1e-9);
  });
  it('hurt: kilat di awal lalu pulih sepenuhnya', () => {
    expect(hurtPose(10, false).tint).toBe(0xffffff);
    const end = hurtPose(HURT_MS, false);
    expect(end.tint).toBeNull(); expect(Math.abs(end.rot)).toBeLessThan(1e-9);
    expect(hurtPose(10, true).tint).toBe(0xffffff); // tetap ada umpan balik saat reduced motion
  });
  it('die: berakhir transparan, juga saat reduced motion', () => {
    expect(diePose(DIE_MS, false).alpha).toBe(0);
    expect(diePose(DIE_MS, true).alpha).toBe(0);
    expect(diePose(0, false).alpha).toBe(1);
  });
});
