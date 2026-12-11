import { describe, it, expect } from 'vitest';
import { playBot } from './bot';
import { Simulation } from '../src/game/sim/Simulation';
import { SIM, plantCost } from '../src/game/data/combat';
import { ENVIRONMENTS, STAGES } from '../src/game/data/stages';
import { EFFECTS, NO_EFFECTS, PLANT_TAGS, puddleCells, tagFactor, type EnvEffects } from '../src/game/data/envEffects';
import { PLANTS, type PlantId } from '../src/game/data/plants';
import type { SimMapDef } from '../src/game/sim/waves';

const map = (loadout: PlantId[], skySun = true, spawns = [{ zid: 'abdul' as const, count: 1, gap: 0, row: 2 }]): SimMapDef => ({
  id: 't', name: 't', loadout, startSun: 999, skySun, waves: [{ at: 0.1, spawns }]
});
const mk = (fx: EnvEffects, loadout: PlantId[] = ['barabiji'], envId = 'x', skySun = true) => new Simulation({ seed: 7, map: map(loadout, skySun), fx, envId });
const run = (sim: Simulation, sec: number) => { for (let t = 0; t < sec; t += SIM.step) sim.step(); };
const countSky = (fx: EnvEffects, sec = 200) => { const sim = mk(fx); let n = 0; sim.on((e) => { if (e.type === 'sun-spawned' && e.source === 'sky') n++; }); run(sim, sec); return n; };

describe('Stage 06 — efek lingkungan berbasis data', () => {
  it('semua lingkungan punya fx dan teks efek tanpa kalimat "belum diterapkan"', () => {
    expect(ENVIRONMENTS).toHaveLength(7);
    for (const e of ENVIRONMENTS) {
      expect(e.fx).toBeDefined();
      for (const t of e.effects) expect(/belum diterapkan/i.test(t)).toBe(false);
    }
  });
  it('lingkungan bergenangan konsisten antara flag visual dan data aturan', () => {
    for (const e of ENVIRONMENTS) expect(e.puddles).toBe(e.fx.puddles > 0);
    expect(STAGES.every((s) => s.env.fx === ENVIRONMENTS.find((e) => e.id === s.env.id)!.fx)).toBe(true);
  });

  describe('Sun langit', () => {
    it('siang normal, sore lebih jarang, malam jauh lebih jarang, arena bos tidak ada', () => {
      const day = countSky(EFFECTS.siang), eve = countSky(EFFECTS.sore), night = countSky(EFFECTS.malam), boss = countSky(EFFECTS.bos);
      expect(day).toBeGreaterThan(eve);
      expect(eve).toBeGreaterThan(night);
      expect(night).toBeGreaterThan(0);          // malam berkurang, bukan hilang
      expect(boss).toBe(0);
    });
    it('tanpa fx perilaku lama tidak berubah (deterministik)', () => {
      const a = mk(NO_EFFECTS), b = new Simulation({ seed: 7, map: map(['barabiji']) });
      run(a, 30); run(b, 30);
      expect(a.stateHash()).toBe(b.stateHash());
    });
  });

  describe('Malam: jamur', () => {
    it('KabutMelati lebih murah dan lebih kuat; tanaman lain tidak berubah', () => {
      const night = mk(EFFECTS.malam, ['kabutmelati', 'barabiji']);
      expect(night.costOf('kabutmelati')).toBe(Math.round(plantCost('kabutmelati') * 0.8));
      expect(night.costOf('barabiji')).toBe(plantCost('barabiji'));
      expect(tagFactor(EFFECTS.malam, 'kabutmelati', 'damage')).toBe(1.25);
      const r = night.place('kabutmelati', 2, 3);
      expect(r.ok && r.cost).toBe(night.costOf('kabutmelati'));
      expect(night.sun).toBe(999 - night.costOf('kabutmelati'));
    });
    it('damage jamur malam benar-benar lebih besar daripada siang', () => {
      const dmg = (fx: EnvEffects) => {
        const sim = mk(fx, ['kabutmelati']); sim.place('kabutmelati', 2, 3);
        sim.step(0.2); for (const z of sim.zombies.values()) z.x = 4.5;
        let total = 0; sim.on((e) => { if (e.type === 'zombie-damaged') total += e.amount; }); run(sim, 3); return total;
      };
      expect(dmg(EFFECTS.malam)).toBeGreaterThan(dmg(EFFECTS.siang));
    });
  });

  describe('Hujan: api/ledakan melemah, petir menguat', () => {
    const shot = (fx: EnvEffects, plant: PlantId) => {
      const sim = mk(fx, [plant]); sim.place(plant, 2, 1);
      sim.step(0.2); for (const z of sim.zombies.values()) z.x = 5;
      let first = 0; sim.on((e) => { if (e.type === 'zombie-damaged' && !first) first = e.amount; });
      run(sim, 8); return first;
    };
    it('BaraBiji (api) lebih lemah saat hujan', () => { expect(shot(EFFECTS.hujan, 'barabiji')).toBeLessThan(shot(EFFECTS.siang, 'barabiji')); });
    it('MeriamNangka (ledakan) lebih lemah saat hujan', () => { expect(shot(EFFECTS.hujan, 'meriamnangka')).toBeLessThan(shot(EFFECTS.siang, 'meriamnangka')); });
    it('PetirPandan (petir) lebih kuat saat hujan', () => { expect(shot(EFFECTS.hujan, 'petirpandan')).toBeGreaterThan(shot(EFFECTS.siang, 'petirpandan')); });
    it('tag tanaman terdaftar untuk semua tanaman', () => { for (const p of PLANTS) expect(PLANT_TAGS[p.id]).toBeDefined(); });
  });

  describe('Genangan', () => {
    it('posisi deterministik, unik, di luar kolom 0, dan jumlah sesuai data', () => {
      const a = puddleCells('hujan', 10), b = puddleCells('hujan', 10);
      expect(a).toEqual(b);
      expect(new Set(a.map(([r, c]) => r * 9 + c)).size).toBe(10);
      expect(a.every(([, c]) => c >= 1)).toBe(true);
      expect(mk(EFFECTS.hujan, ['barabiji'], 'hujan').puddleSet.size).toBe(10);
      expect(mk(EFFECTS.siang).puddleSet.size).toBe(0);
    });
    it('zombie di petak genangan lebih lambat dibanding di tanah kering', () => {
      const travel = (fx: EnvEffects) => {
        const sim = mk(fx, ['barabiji'], 'hujan'); sim.step(0.2);
        const z = [...sim.zombies.values()][0]!;
        const cell = [...sim.puddleSet][0] ?? 20; // bila tidak ada genangan, petak mana saja
        z.row = Math.floor(cell / 9); z.x = Math.floor(cell % 9) + 0.9;
        const x0 = z.x; run(sim, 1); return x0 - z.x;
      };
      expect(travel(EFFECTS.hujan)).toBeLessThan(travel(EFFECTS.siang));
      expect(travel(EFFECTS.hujan) / travel(EFFECTS.siang)).toBeCloseTo(EFFECTS.hujan.puddleSlow, 1);
    });
  });

  describe('Kabut', () => {
    const lane = (fx: EnvEffects, withLight: boolean) => {
      const sim = mk(fx, ['barabiji', 'suryasprout']); sim.place('barabiji', 2, 1);
      if (withLight) sim.place('suryasprout', 1, 1);
      sim.step(0.2);
      const z = [...sim.zombies.values()][0]!; z.x = 7; z.row = 2;
      return { sim, z };
    };
    it('tanpa kabut zombie jauh dibidik; dalam kabut tidak (di luar jangkauan)', () => {
      const clear = lane(NO_EFFECTS, false); let fired = false; clear.sim.on((e) => { if (e.type === 'projectile-fired') fired = true; }); run(clear.sim, 2);
      expect(fired).toBe(true);
      const fog = lane(EFFECTS.kabut, false); let firedFog = false; fog.sim.on((e) => { if (e.type === 'projectile-fired') firedFog = true; }); fog.z.x = 7.5; run(fog.sim, 0.3);
      expect(firedFog).toBe(false);
    });
    it('zombie masuk jangkauan → dibidik dan tetap bisa diserang', () => {
      const fog = lane(EFFECTS.kabut, false); fog.z.x = 4;
      let hit = false; fog.sim.on((e) => { if (e.type === 'projectile-hit') hit = true; }); run(fog.sim, 3);
      expect(hit).toBe(true);
    });
    it('tanaman penerang memperluas jangkauan', () => {
      const dark = lane(EFFECTS.kabut, false), lit = lane(EFFECTS.kabut, true);
      const bara = (s: Simulation) => [...s.plants.values()].find((p) => p.plant === 'barabiji')!;
      expect(lit.sim.sightOf(bara(lit.sim))).toBe(dark.sim.sightOf(bara(dark.sim)) + EFFECTS.kabut.fog!.lightBonus);
    });
    it('zombie tampak samar hanya jika jauh dan tak terjangkau; dekat rumah selalu terlihat', () => {
      const { sim, z } = lane(EFFECTS.kabut, false);
      z.x = 8; expect(sim.isFogged(z)).toBe(true);
      z.x = 3; expect(sim.isFogged(z)).toBe(false);
      z.x = 4; expect(sim.isFogged(z)).toBe(false); // dalam jangkauan BaraBiji (1+0.5+4.5)
      expect(NO_EFFECTS.fog).toBeNull();
      const clear = lane(NO_EFFECTS, false); clear.z.x = 8; expect(clear.sim.isFogged(clear.z)).toBe(false);
    });
  });

  it('lanesUnderAttack menandai lajur yang sedang digigit', () => {
    const sim = mk(NO_EFFECTS, ['pakuperisai']); sim.place('pakuperisai', 2, 3); sim.step(0.2);
    const z = [...sim.zombies.values()][0]!; z.x = 3.5; z.row = 2; run(sim, 1);
    expect(sim.lanesUnderAttack()[2]).toBe(true);
    expect(sim.lanesUnderAttack()[0]).toBe(false);
  });

  it('Sun awal arena bos mendapat bonus data; lingkungan lain tidak', () => {
    expect(mk(EFFECTS.bos).sun).toBe(999 + 200);
    expect(mk(EFFECTS.siang).sun).toBe(999);
  });

  it('bot aktif tetap bisa menang di setiap lingkungan pada mayoritas seed (balance tidak rusak); idle selalu kalah', () => {
    for (const e of ENVIRONMENTS) {
      const wins = [1, 2, 3, 4, 5, 6].filter((seed) => playBot(seed, { strategy: 'balanced', fx: e.fx, envId: e.id }).status === 'won').length;
      expect(wins, e.id).toBeGreaterThanOrEqual(4);
      expect(playBot(1, { strategy: 'idle', fx: e.fx, envId: e.id }).status, e.id).toBe('lost');
    }
  }, 120_000); // simulasi bot penuh di 7 lingkungan: lambat di CI (default 5 dtk tidak cukup)
});
