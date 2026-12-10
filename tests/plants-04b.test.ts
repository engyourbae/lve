import { describe, it, expect } from 'vitest';
import { Simulation } from '../src/game/sim/Simulation';
import { PLANT_COMBAT, SIM, plantCost, plantCooldown } from '../src/game/data/combat';
import { PLANT_COUNTER, plantSfx, plantStats } from '../src/game/data/plantInfo';

const make = (id: (typeof PLANT_COMBAT)[number]['id']) => new Simulation({ seed: 1, map: { id: 't', name: 't', loadout: [id], startSun: 999, skySun: false,
  waves: [{ at: 0.1, spawns: [{ zid: 'joko', count: 1, gap: 0, row: 0 }] }] } as never });

describe('tiap tanaman', () => {
  for (const d of PLANT_COMBAT) {
    it(`${d.id}: biaya, cooldown, cleanup, info`, () => {
      const s = make(d.id);
      expect(s.place(d.id, 2, 4).ok).toBe(true);
      expect(s.sun).toBe(999 - plantCost(d.id));
      expect(s.cooldownLeft(d.id)).toBe(plantCooldown(d.id));
      s.remove(2, 4);
      expect(s.plants.size).toBe(0);
      expect(plantStats(d.id).length > 0 && PLANT_COUNTER[d.id].length > 0 && plantSfx(d.id).length > 0).toBe(true);
    });
    it(`${d.id}: tidak melukai lajur lain`, () => {
      if (d.id === 'lutio') return; // ultimate memang seluruh papan
      const s = make(d.id);
      s.place(d.id, 2, 4);
      for (let t = 0; t < 8; t += SIM.step) s.step();
      expect([...s.zombies.values()][0]!.hp).toBe(640);
    });
  }
  it('tidak ada penyerang yang kalah di semua aspek', () => {
    const rows = PLANT_COMBAT.flatMap((d) => d.kind === 'shooter' || d.kind === 'strike'
      ? [[-plantCost(d.id), d.hp, d.damage / d.interval, d.kind === 'strike' ? d.range : 9, d.kind === 'strike' && (d.chain || d.radius) ? 3 : 1]] : []);
    const dominated = rows.filter((a) => rows.some((b) => a !== b && a.every((v, i) => b[i]! >= v)));
    expect(dominated.length).toBe(0);
  });
});
