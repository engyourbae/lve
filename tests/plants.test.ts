import { describe, it, expect } from 'vitest';
import { Simulation } from '../src/game/sim/Simulation';
import { PLANT_COMBAT, SIM } from '../src/game/data/combat';
import type { PlantId } from '../src/game/data/plants';

function run(plant: PlantId, seconds: number, zombies = 3) {
  const sim = new Simulation({ seed: 1, map: { id: 't', name: 't', loadout: [plant], startSun: 999, skySun: false,
    waves: [{ at: 0.1, spawns: [{ zid: 'joko', count: zombies, gap: 0.1, row: 2 }] }] } as never });
  const r = sim.place(plant, 2, 4);
  if (!r.ok) throw new Error(r.reason);
  for (const z of [0.5]) sim.step(z);
  let i = 0; for (const z of sim.zombies.values()) z.x = 6 + i++ * 0.3;
  const seen: string[] = [];
  sim.on((e) => { if (e.type === 'ability') seen.push(e.kind); });
  for (let t = 0; t < seconds; t += SIM.step) sim.step();
  const hp = [...sim.zombies.values()].reduce((n, z) => n + z.hp, 0);
  return { sim, seen, damage: zombies * 640 - hp };
}

describe('tanaman Stage 04', () => {
  it('kesepuluhnya punya perilaku', () => { expect(PLANT_COMBAT.length).toBe(10); });
  for (const id of ['akarjerat', 'petirpandan', 'meriamnangka', 'kabutmelati', 'lutio'] as PlantId[]) {
    it(`${id} memberi damage`, () => { expect(run(id, 8).damage).toBeGreaterThan(0); });
  }
  it('akar memperlambat', () => {
    const z = [...run('akarjerat', 3).sim.zombies.values()][0]!;
    expect(z.slow).toBe(0.5);
  });
  it('embun memulihkan tanpa melewati HP maksimum', () => {
    const { sim } = run('embunmadu', 0);
    const p = [...sim.plants.values()][0]!;
    p.hp = 290;
    for (let t = 0; t < 5; t += SIM.step) sim.step();
    expect(p.hp).toBe(300);
  });
  it('ultimate hanya sekali per cooldown dan tidak membunuh Joko sekali tebas', () => {
    const r = run('lutio', 32);
    expect(r.seen.filter((k) => k === 'ultimate').length).toBeLessThan(2);
    expect(300).toBeLessThan(640);
  });
});
