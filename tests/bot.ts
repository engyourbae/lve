import { Simulation } from '../src/game/sim/Simulation';
import { SIM, plantCooldown } from '../src/game/data/combat';
import { TEST_MAP } from '../src/game/data/testmap';
import type { SimMapDef } from '../src/game/sim/waves';
import type { PlantId } from '../src/game/data/plants';
import type { EnvEffects } from '../src/game/data/envEffects';

export interface BotResult { status: string; time: number; stats: Simulation['stats']; plants: number; guardsLeft: number; sim: Simulation }

/** Bot sederhana yang memainkan peta uji lewat API perintah publik (seperti pemain): kumpulkan Sun, tanam. */
export function playBot(seed: number, opts: { strategy: 'balanced' | 'idle'; maxSeconds?: number; fx?: EnvEffects; envId?: string; map?: SimMapDef }): BotResult {
  const sim = new Simulation({ map: opts.map ?? TEST_MAP, seed, fx: opts.fx, envId: opts.envId });
  const max = (opts.maxSeconds ?? 600) / SIM.step;
  const lanes = [2, 1, 3, 0, 4];
  const has = (p: PlantId) => (opts.map ?? TEST_MAP).loadout.includes(p);
  const tryPlace = (p: PlantId, r: number, c: number) => has(p) && sim.cooldownLeft(p) <= 0 && sim.canAfford(p) && sim.grid.isEmpty(r, c) && sim.place(p, r, c).ok;
  for (let t = 0; t < max && sim.status === 'running'; t++) {
    sim.step(SIM.step);
    if (opts.strategy === 'idle') continue;
    if (t % 30 === 0) sim.collectAllSun();
    if (t % 20 !== 0) continue;
    const sprouts = [...sim.plants.values()].filter((p) => p.plant === 'suryasprout').length;
    if (sprouts < 4 && tryPlace('suryasprout', [0, 4, 1, 3][sprouts]!, 0)) continue;
    // penembak pada lajur yang sedang diserang lebih dulu
    const threat = sim.laneThreats();
    const order = [...lanes].sort((a, b) => (threat[b] ?? 0) - (threat[a] ?? 0));
    for (const r of order) {
      const shooters = [...sim.plants.values()].filter((p) => p.plant === 'barabiji' && p.row === r).length;
      if (shooters < 4 && tryPlace('barabiji', r, shooters + 1)) break;
    }
    // penembak kedua (bila kartunya dibawa): PetirPandan di kolom 5 pada lajur yang terancam
    for (const r of order) if (threat[r]! > 0 && tryPlace('petirpandan', r, 5)) break;
    for (const r of order) if (threat[r]! > 0 && tryPlace('pakuperisai', r, 6)) break;
    void plantCooldown;
  }
  return { status: sim.status, time: sim.time, stats: sim.stats, plants: sim.plants.size, guardsLeft: sim.guardsReady, sim };
}
