import { describe, it, expect } from 'vitest';
import { SURVIVAL, survivalWave, waveBudget, waveStartAt, intervalAfter, isBigWave, survivalLevel, survivalMap, unlockedStageIds, survivalId, betterScore } from '../src/game/data/survival';
import { LEVELS } from '../src/game/data/levels';
import { STAGES } from '../src/game/data/stages';
import { ZOMBIE_COMBAT_BY_ID, SIM } from '../src/game/data/combat';
import { validateMap, appendWave, compileSchedule } from '../src/game/sim/waves';
import { Simulation } from '../src/game/sim/Simulation';
import { playBot } from './bot';

const open = () => false;                       // semua level terbuka
const BAL = ['suryasprout', 'barabiji', 'pakuperisai', 'petirpandan', 'embunmadu', 'kabutmelati', 'akarjerat', 'meriamnangka'] as const;
const SEEDS = [1, 2, 3, 4, 5, 6];
const count = (n: number) => survivalWave(n).spawns.reduce((a, s) => a + s.count, 0);
const costOf = (n: number) => survivalWave(n).spawns.reduce((a, s) => a + s.count * SURVIVAL.zombies.find((z) => z.zid === s.zid)!.cost, 0);

describe('Survival: generator gelombang dari data', () => {
  it('murni dan deterministik: gelombang n yang sama selalu menghasilkan hasil sama', () => {
    for (const n of [1, 2, 5, 9, 14, 20, 37]) expect(survivalWave(n)).toEqual(survivalWave(n));
  });
  it('semua zombie punya data tempur; tidak ada zombie sebelum gelombang `from`-nya; batas `cap` dihormati', () => {
    for (let n = 1; n <= 60; n++) {
      for (const s of survivalWave(n).spawns) {
        expect(ZOMBIE_COMBAT_BY_ID.has(s.zid), s.zid).toBe(true);
        const def = SURVIVAL.zombies.find((z) => z.zid === s.zid)!;
        expect(n >= def.from, `${s.zid} di gelombang ${n}`).toBe(true);
        if (def.cap !== undefined) expect(s.count, `${s.zid} cap`).toBeLessThanOrEqual(def.cap);
        expect(s.count).toBeGreaterThanOrEqual(1); expect(s.gap).toBeGreaterThanOrEqual(SURVIVAL.gap.min); expect(s.gap).toBeLessThanOrEqual(SURVIVAL.gap.max);
      }
    }
  });
  it('gelombang besar tiap 5 gelombang (bendera big) dan anggarannya lebih besar dari gelombang di sebelahnya', () => {
    for (let n = 1; n <= 60; n++) {
      expect(!!survivalWave(n).big, `gelombang ${n}`).toBe(n % 5 === 0);
      expect(isBigWave(n)).toBe(n % 5 === 0);
      if (n % 5 === 0) { expect(waveBudget(n)).toBeGreaterThan(waveBudget(n - 1)); expect(waveBudget(n)).toBeGreaterThan(waveBudget(n + 1) - 1); }
    }
  });
  it('makin sulit: anggaran tidak turun di antara gelombang biasa, gelombang besar tumbuh, jeda menyempit sampai batas', () => {
    let prevNormal = 0, prevBig = 0;
    for (let n = 1; n <= 80; n++) {
      const b = waveBudget(n);
      if (isBigWave(n)) { expect(b, `besar ${n}`).toBeGreaterThan(prevBig); prevBig = b; } else { expect(b, `biasa ${n}`).toBeGreaterThanOrEqual(prevNormal); prevNormal = b; }
      expect(costOf(n), `biaya nyata ${n}`).toBeLessThanOrEqual(b);
      expect(costOf(n), `terpakai ${n}`).toBeGreaterThan(b - 6); // sisa anggaran kecil
    }
    expect(intervalAfter(1)).toBe(SURVIVAL.interval.start);
    expect(intervalAfter(500)).toBe(SURVIVAL.interval.min);
    expect(waveBudget(30)).toBeGreaterThan(waveBudget(10) * 2);
    expect(count(20)).toBeGreaterThan(count(5));
  });
  it('waktu mulai gelombang naik ketat dan sama dengan jumlah jeda', () => {
    expect(waveStartAt(1)).toBe(SURVIVAL.firstAt);
    for (let n = 1; n < 50; n++) { expect(waveStartAt(n + 1)).toBeGreaterThan(waveStartAt(n)); expect(waveStartAt(n + 1) - waveStartAt(n)).toBeCloseTo(intervalAfter(n), 9); expect(survivalWave(n).at).toBe(waveStartAt(n)); }
  });
  it('awal ramah (gelombang 1 hanya Abdul & sedikit); mini bos baru muncul belakangan; Bos Kampung hanya sejak gelombang 20', () => {
    expect(survivalWave(1).spawns.every((s) => s.zid === 'abdul')).toBe(true);
    expect(count(1)).toBeLessThanOrEqual(3);
    for (let n = 1; n < 9; n++) expect(survivalWave(n).spawns.some((s) => s.zid === 'tono' || s.zid === 'pakrt' || s.zid === 'bangjago' || s.zid === 'boskampung'), `${n}`).toBe(false);
    expect(Array.from({ length: 80 }, (_, i) => survivalWave(i + 1)).some((w) => w.spawns.some((s) => s.zid === 'boskampung'))).toBe(true);
  });
  it('tabel zombie valid: id unik, biaya & bobot > 0', () => {
    expect(new Set(SURVIVAL.zombies.map((z) => z.zid)).size).toBe(SURVIVAL.zombies.length);
    for (const z of SURVIVAL.zombies) { expect(z.cost).toBeGreaterThan(0); expect(z.weight).toBeGreaterThan(0); expect(z.from).toBeGreaterThanOrEqual(1); }
    expect(SURVIVAL.zombies.some((z) => z.from === 1)).toBe(true);
  });
});

describe('Survival: level semu, peta, dan lingkungan terbuka', () => {
  it('lingkungan terbuka mengikuti kampanye: progres baru hanya membuka lingkungan 1-1; selesai 1-1 membuka 1-2', () => {
    const lockedFresh = (id: string) => id !== '1-1';
    expect(unlockedStageIds(lockedFresh)).toEqual(['s1']);
    const after = (id: string) => id !== '1-1' && id !== '1-2';
    expect(unlockedStageIds(after)).toEqual(['s1', 's2']);
    expect(unlockedStageIds(open)).toHaveLength(STAGES.length);
  });
  it('survivalLevel: id, mode, kartu terbatas pada tanaman yang sudah terbuka, maks 8, tanpa gelombang tetap', () => {
    const fresh = survivalLevel('s1', (id) => id !== '1-1');
    expect(fresh.id).toBe(survivalId('s1')); expect(fresh.mode).toBe('survival'); expect(fresh.stageId).toBe('s1');
    expect([...fresh.available].sort()).toEqual(['barabiji', 'suryasprout']);
    expect(fresh.waves).toHaveLength(0);
    const all = survivalLevel('s5', open);
    expect(all.available).toHaveLength(10); expect(all.maxCards).toBe(8);
    expect(() => survivalLevel('s99', open)).toThrow();
  });
  it('survivalMap: endless, loadout dipangkas ke yang terbuka & maks kartu, lolos validateMap', () => {
    const L = survivalLevel('s4', open);
    const m = survivalMap(L, ['suryasprout', 'barabiji', 'barabiji', 'tidakada' as never, ...BAL]);
    expect(m.endless).toBeTruthy(); expect(m.waves).toHaveLength(0);
    expect(m.loadout.length).toBeLessThanOrEqual(8); expect(new Set(m.loadout).size).toBe(m.loadout.length);
    expect(() => validateMap(m, SIM.rows)).not.toThrow();
    expect(() => validateMap({ ...m, endless: undefined }, SIM.rows)).toThrow();
  });
  it('rekor: lebih banyak gelombang menang; seri dipecah jumlah zombie', () => {
    expect(betterScore({ waves: 3, kills: 1 }, undefined)).toBe(true);
    expect(betterScore({ waves: 4, kills: 1 }, { waves: 3, kills: 99 })).toBe(true);
    expect(betterScore({ waves: 3, kills: 10 }, { waves: 3, kills: 9 })).toBe(true);
    expect(betterScore({ waves: 3, kills: 9 }, { waves: 3, kills: 9 })).toBe(false);
    expect(betterScore({ waves: 2, kills: 99 }, { waves: 3, kills: 1 })).toBe(false);
  });
  it('tidak ada level kampanye yang rusak karena level semu (LEVELS tidak berisi mode survival)', () => {
    expect(LEVELS.every((l) => l.mode === undefined)).toBe(true);
  });
});

describe('Survival: simulasi tanpa akhir', () => {
  const stage = STAGES[0]!;
  /** Sim dengan pertahanan kuat (penaruhan QA) agar bertahan sampai gelombang yang diuji. */
  const mk = (seed = 1) => {
    const sim = new Simulation({ map: survivalMap(survivalLevel('s1', open), [...BAL]), seed, fx: stage.env.fx, envId: stage.env.id });
    for (let r = 0; r < SIM.rows; r++) for (let c = 1; c <= 5; c++) sim.qaAddPlant(c === 5 ? 'pakuperisai' : 'barabiji', r, c);
    return sim;
  };
  it('batas aman maxAlive: zombie hidup tidak pernah melebihi batas, spawn ditunda (bukan dibuang), dan SURVIVAL.maxAlive terpasang di peta', () => {
    expect(survivalMap(survivalLevel('s1', open), [...BAL]).maxAlive).toBe(SURVIVAL.maxAlive);
    const cap = 12;
    const base = survivalMap(survivalLevel('s1', open), [...BAL]);
    const map = { ...base, maxAlive: cap, endless: (n: number) => ({ at: 5 * n, spawns: [{ zid: 'abdul' as const, count: 60, gap: 0.05 }] }) };
    const sim = new Simulation({ map, seed: 1, fx: stage.env.fx, envId: stage.env.id });
    for (let r = 0; r < SIM.rows; r++) for (let c = 1; c <= 5; c++) sim.qaAddPlant(c === 5 ? 'pakuperisai' : 'barabiji', r, c);
    let spawned = 0, peak = 0;
    sim.on((e) => { if (e.type === 'zombie-spawned') spawned++; });
    for (let i = 0; i < 60 * 120 && sim.status === 'running'; i++) {
      sim.step(SIM.step); sim.collectAllSun();
      let alive = 0; for (const z of sim.zombies.values()) if (z.life === 'alive') alive++;
      peak = Math.max(peak, alive);
    }
    expect(peak).toBeLessThanOrEqual(cap);
    expect(spawned).toBeGreaterThan(cap);
  });
  it('appendWave menjaga urutan spawn dan tidak menyentuh spawn yang sudah dipakai', () => {
    const sch = compileSchedule({ id: 't', name: 't', loadout: ['barabiji'], startSun: 0, skySun: false, waves: [{ at: 10, spawns: [{ zid: 'abdul', count: 3, gap: 20 }] }] });
    appendWave(sch, { at: 20, spawns: [{ zid: 'udin', count: 2, gap: 1 }] }, 1);
    expect(sch.starts.map((s) => s.wave)).toEqual([1, 2]); expect(sch.perWave).toEqual([3, 2]);
    expect(sch.spawns[0]!.t).toBe(10);
    const ts = sch.spawns.map((s) => s.t); expect([...ts].sort((a, b) => a - b)).toEqual(ts);
  });
  it('gelombang terjadwal beberapa di depan; totalWaves = 0 (tanpa total); status tidak pernah "won"', () => {
    const sim = mk();
    expect(sim.endless).toBe(true); expect(sim.totalWaves).toBe(0);
    const seen: string[] = []; sim.on((e) => { if (e.type === 'stage-won') seen.push('won'); });
    for (let i = 0; i < 60 * 240 && sim.status === 'running'; i++) { sim.step(SIM.step); sim.collectAllSun(); }
    expect(sim.wavesStarted).toBeGreaterThanOrEqual(5);
    expect(seen).toHaveLength(0); expect(sim.status).not.toBe('won');
  });
  it('gelombang besar mengirim peringatan tepat sebelum gelombang 5', () => {
    const sim = mk();
    const ev: { type: string; wave?: number; big?: boolean }[] = [];
    sim.on((e) => { if (e.type === 'wave-warning' || e.type === 'wave-started') ev.push({ type: e.type, wave: e.wave, big: 'big' in e ? e.big : undefined }); });
    while (sim.wavesStarted < 5 && sim.time < 400 && sim.status === 'running') sim.step(SIM.step);
    expect(sim.wavesStarted).toBe(5);
    const w5 = ev.filter((e) => e.wave === 5);
    expect(w5.map((e) => e.type)).toEqual(['wave-warning', 'wave-started']); expect(w5[1]!.big).toBe(true);
  });
  it('jadwal dan larik gelombang tidak tumbuh tanpa batas pada sesi panjang (spawn terpakai dibuang)', () => {
    const sim = playBot(2, { strategy: 'balanced', map: survivalMap(survivalLevel('s1', open), [...BAL]), fx: stage.env.fx, envId: stage.env.id, maxSeconds: 700 }).sim;
    expect(sim.wavesStarted).toBeGreaterThan(15);
    const priv = sim as unknown as { schedule: { spawns: unknown[]; starts: unknown[] }; spawnIdx: number };
    const spawnedSoFar = Array.from({ length: sim.wavesStarted }, (_, i) => count(i + 1)).reduce((a, b) => a + b, 0);
    expect(spawnedSoFar).toBeGreaterThan(300);                 // sesi cukup panjang sehingga pemangkasan terjadi
    expect(priv.spawnIdx).toBeLessThan(280);                   // spawn terpakai dibuang
    const ahead = Array.from({ length: 3 }, (_, i) => count(sim.wavesStarted + 1 + i)).reduce((a, b) => a + b, 0);
    expect(priv.schedule.spawns.length - priv.spawnIdx).toBeLessThanOrEqual(ahead + count(sim.wavesStarted));
    expect(priv.schedule.starts.length).toBeLessThanOrEqual(sim.wavesStarted + 3);
  }, 60_000);
  it('replay: seed & peta sama → hasil identik', () => {
    const a = playBot(3, { strategy: 'balanced', map: survivalMap(survivalLevel('s1', open), [...BAL]), fx: stage.env.fx, envId: stage.env.id, maxSeconds: 400 });
    const b = playBot(3, { strategy: 'balanced', map: survivalMap(survivalLevel('s1', open), [...BAL]), fx: stage.env.fx, envId: stage.env.id, maxSeconds: 400 });
    expect(a.time).toBe(b.time); expect(a.sim.wavesCompleted).toBe(b.sim.wavesCompleted); expect(a.stats).toEqual(b.stats);
  });
});

describe('Survival: balance dengan bot (6 seed, semua 7 lingkungan)', () => {
  for (const st of STAGES) {
    it(`${st.id} ${st.name}: bot seimbang bertahan ≥ 8 gelombang di ≥ 4 dari 6 seed; bot idle selalu kalah sebelum gelombang 3 selesai`, () => {
      const map = survivalMap(survivalLevel(st.id, open), [...BAL]);
      const bal = SEEDS.map((seed) => playBot(seed, { strategy: 'balanced', map, fx: st.env.fx, envId: st.env.id, maxSeconds: 1500 }));
      const okRuns = bal.filter((r) => r.sim.wavesCompleted >= 8).length;
      expect(okRuns, `${st.id}: ${bal.map((r) => r.sim.wavesCompleted).join(',')}`).toBeGreaterThanOrEqual(4);
      for (const seed of SEEDS) {
        const r = playBot(seed, { strategy: 'idle', map: survivalMap(survivalLevel(st.id, open), ['suryasprout', 'barabiji']), fx: st.env.fx, envId: st.env.id, maxSeconds: 1500 });
        expect(r.status, `${st.id} idle seed ${seed}`).toBe('lost');
        expect(r.sim.wavesCompleted, `${st.id} idle seed ${seed}`).toBeLessThanOrEqual(2);
      }
    }, 120_000);   // 6 run seimbang + 6 idle per lingkungan: ±2–6 dtk, di atas batas bawaan 5 dtk
  }
  it('bot seimbang akhirnya kalah (tidak ada akhir kemenangan; kesulitan menang atas bot)', () => {
    const st = STAGES[0]!;
    const r = playBot(1, { strategy: 'balanced', map: survivalMap(survivalLevel(st.id, open), [...BAL]), fx: st.env.fx, envId: st.env.id, maxSeconds: 2400 });
    expect(r.status).toBe('lost');
  }, 120_000);
});
