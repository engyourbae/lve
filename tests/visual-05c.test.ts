import { describe, it, expect } from 'vitest';
import { armorStage } from '../src/game/views/ZombieFx';
import { overrideImage, setOverride, overrideCount } from '../src/game/art/overrides';
import { ARMORED, ALL_SPRITES } from '../src/game/art/sprites';
import { idlePose, walkPose, diePose, NEUTRAL } from '../src/game/art/animation';
import { PLANTS } from '../src/game/data/plants';

describe('Stage 05C: armor retak lalu lepas', () => {
  it('tahap armor mengikuti sisa HP armor', () => {
    expect(armorStage(250, 250)).toBe(0);
    expect(armorStage(120, 250)).toBe(1);
    expect(armorStage(40, 250)).toBe(2);
    expect(armorStage(0, 250)).toBe(3);
    expect(armorStage(undefined, 250)).toBe(3);
  });
  it('hanya zombie berarmor punya varian retak/lepas', () => {
    expect([...ARMORED].sort()).toEqual(['budi', 'tono']);
    const budi = ALL_SPRITES.find((s) => s.id === 'budi')!;
    expect(budi.variants).toEqual(expect.arrayContaining(['crack1', 'crack2', 'bare']));
    expect(ALL_SPRITES.find((s) => s.id === 'abdul')!.variants).not.toContain('bare');
  });
});

describe('Stage 05C: sistem aset PNG opsional', () => {
  it('tanpa PNG tidak ada override; override bisa didaftarkan dan dicabut', () => {
    expect(overrideImage('plant-barabiji')).toBeUndefined();
    const img = {} as HTMLImageElement;
    setOverride('plant-barabiji', img);
    expect(overrideImage('plant-barabiji')).toBe(img); expect(overrideCount()).toBe(1);
    setOverride('plant-barabiji', undefined);
    expect(overrideCount()).toBe(0);
  });
});

describe('Stage 05C: animasi', () => {
  const spec = PLANTS[0]!.anim;
  it('idle bernapas (squash/stretch) dan walk menekan tanah; reduced motion tetap netral', () => {
    const p = idlePose(spec, 600, 0, false);
    expect(p.sx).not.toBe(1); expect(p.sx * p.sy).toBeLessThan(1.01);
    expect(walkPose(spec, 900, 0, 0, true)).toEqual(NEUTRAL);
  });
  it('mati: runtuh pipih tanpa rotasi, lalu hilang', () => {
    const mid = diePose(450, false);
    expect(mid.rot).toBe(0); expect(mid.sy).toBeLessThan(1); expect(mid.sx).toBeGreaterThan(1);
    expect(diePose(900, false).alpha).toBe(0);
  });
});
