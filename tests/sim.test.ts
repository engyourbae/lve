import { describe, it, expect } from 'vitest';
import { Simulation } from '../src/game/sim/Simulation';
import { Grid } from '../src/game/sim/grid';
import { Rng } from '../src/game/sim/rng';
import { FixedStepClock } from '../src/game/sim/clock';
import { compileSchedule, validateMap, type SimMapDef, type WaveDef } from '../src/game/sim/waves';
import { PLANT_COMBAT_BY_ID, SIM, ZOMBIE_COMBAT_BY_ID, plantCooldown, plantCost, validateCombatData } from '../src/game/data/combat';
import { TEST_MAP } from '../src/game/data/testmap';
import type { GameEvent, EventOf } from '../src/game/sim/types';

const STEP = SIM.step;
const mkMap = (waves: WaveDef[], over: Partial<SimMapDef> = {}): SimMapDef => ({
  id: 't', name: 't', loadout: ['suryasprout', 'barabiji', 'pakuperisai'], startSun: 500, skySun: false, waves, ...over
});
const ONE_ZOMBIE: WaveDef[] = [{ at: 1, spawns: [{ zid: 'abdul', count: 1, row: 2, gap: 0 }] }];
const run = (sim: Simulation, seconds: number) => { const n = Math.round(seconds / STEP); for (let i = 0; i < n; i++) sim.step(STEP); };
const collect = (sim: Simulation) => { const ev: GameEvent[] = []; sim.on((e) => ev.push(e)); return ev; };
const of = <T extends GameEvent['type']>(ev: GameEvent[], t: T) => ev.filter((e): e is EventOf<T> => e.type === t);
/** Majukan sampai zombie pertama muncul, lalu kembalikan. */
const firstZombie = (sim: Simulation) => { while (sim.zombies.size === 0) sim.step(STEP); return [...sim.zombies.values()][0]!; };

describe('data tempur', () => {
  it('valid; semua tanaman loadout peta uji punya perilaku dan zombie punya data', () => {
    expect(() => validateCombatData()).not.toThrow();
    for (const id of TEST_MAP.loadout) expect(PLANT_COMBAT_BY_ID.has(id)).toBe(true);
    for (const w of TEST_MAP.waves) for (const s of w.spawns) expect(ZOMBIE_COMBAT_BY_ID.has(s.zid)).toBe(true);
  });
  it('peta uji: ≥ 5 lajur, ≥ 3 jenis zombie, jadwal valid', () => {
    expect(SIM.rows).toBeGreaterThanOrEqual(5);
    expect(new Set(TEST_MAP.waves.flatMap((w) => w.spawns.map((s) => s.zid))).size).toBeGreaterThanOrEqual(3);
    expect(() => validateMap(TEST_MAP, SIM.rows)).not.toThrow();
  });
  it('loadout dengan tanaman tanpa perilaku ditolak', () => {
    expect(() => new Simulation({ map: mkMap(ONE_ZOMBIE, { loadout: ['tidakada' as never] }), seed: 1 })).toThrow(/perilaku/);
  });
});

describe('grid: batas & okupansi', () => {
  it('batas petak 5×9, koordinat non-integer / negatif ditolak', () => {
    const g = new Grid(5, 9);
    expect(g.inBounds(0, 0) && g.inBounds(4, 8)).toBe(true);
    for (const [r, c] of [[-1, 0], [0, -1], [5, 0], [0, 9], [0.5, 1], [1, NaN]] as const) expect(g.inBounds(r, c), `${r},${c}`).toBe(false);
  });
  it('satu penghuni per petak; release hanya oleh pemilik; clear mengosongkan', () => {
    const g = new Grid(5, 9);
    expect(g.occupy(2, 3, 7)).toBe(true);
    expect(g.occupy(2, 3, 8)).toBe(false);
    expect(g.get(2, 3)).toBe(7);
    expect(g.release(2, 3, 99)).toBe(false);
    expect(g.release(2, 3, 7)).toBe(true);
    expect(g.isEmpty(2, 3)).toBe(true);
    g.occupy(0, 0, 1); g.occupy(4, 8, 2);
    expect(g.list()).toEqual([{ row: 0, col: 0 }, { row: 4, col: 8 }]);
    g.clear(); expect(g.occupied).toBe(0);
    expect(g.occupy(9, 9, 1)).toBe(false);
  });
});

describe('penempatan & Sun', () => {
  it('berhasil: kurangi Sun, mulai cooldown, tandai petak, emit event', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); const ev = collect(sim);
    const r = sim.place('barabiji', 2, 3);
    expect(r.ok).toBe(true);
    expect(sim.sun).toBe(500 - plantCost('barabiji'));
    expect(sim.cooldownLeft('barabiji')).toBe(plantCooldown('barabiji'));
    expect(sim.grid.isEmpty(2, 3)).toBe(false);
    expect(of(ev, 'plant-placed')).toHaveLength(1);
    expect(of(ev, 'resource-changed')[0]).toMatchObject({ delta: -plantCost('barabiji'), reason: 'place' });
  });
  it('ditolak dengan alasan tepat dan TANPA efek samping', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { startSun: 60 }), seed: 1 }); const ev = collect(sim);
    expect(sim.place('barabiji', 0, 0)).toEqual({ ok: false, reason: 'insufficient-sun' });
    expect(sim.place('suryasprout', 5, 0)).toEqual({ ok: false, reason: 'out-of-bounds' });
    expect(sim.place('suryasprout', 0, 9)).toEqual({ ok: false, reason: 'out-of-bounds' });
    expect(sim.place('lutio', 0, 0)).toEqual({ ok: false, reason: 'not-available' });
    expect(sim.sun).toBe(60); expect(sim.grid.occupied).toBe(0); expect(sim.cooldownLeft('barabiji')).toBe(0);
    expect(sim.place('suryasprout', 0, 0).ok).toBe(true);
    expect(sim.place('pakuperisai', 0, 0)).toEqual({ ok: false, reason: 'occupied' });
    expect(sim.place('suryasprout', 1, 0)).toEqual({ ok: false, reason: 'cooldown' });
    expect(of(ev, 'placement-rejected').map((e) => e.reason)).toEqual(['insufficient-sun', 'out-of-bounds', 'out-of-bounds', 'not-available', 'occupied', 'cooldown']);
  });
  it('cooldown selesai → kartu siap lagi', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 });
    sim.place('suryasprout', 0, 0);
    run(sim, plantCooldown('suryasprout') - 0.5); expect(sim.place('suryasprout', 1, 0).ok).toBe(false);
    run(sim, 0.6); expect(sim.cooldownLeft('suryasprout')).toBe(0); expect(sim.place('suryasprout', 1, 0).ok).toBe(true);
  });
  it('cabut tanaman mengembalikan 50% (dibulatkan ke bawah), petak bebas, cooldown tidak berubah', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { startSun: 200 }), seed: 1 });
    sim.place('barabiji', 1, 1);
    run(sim, 2);
    const cd = sim.cooldownLeft('barabiji');
    expect(sim.remove(1, 1)).toEqual({ ok: true, refund: Math.floor(plantCost('barabiji') * SIM.refundRatio) });
    expect(sim.sun).toBe(200 - plantCost('barabiji') + 50);
    expect(sim.grid.isEmpty(1, 1)).toBe(true); expect(sim.plants.size).toBe(0);
    expect(sim.cooldownLeft('barabiji')).toBe(cd);
    expect(sim.remove(1, 1)).toEqual({ ok: false, reason: 'empty' });
    expect(sim.remove(9, 9)).toEqual({ ok: false, reason: 'out-of-bounds' });
  });
  it('Sun dibatasi maxSun', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { startSun: SIM.maxSun - 10 }), seed: 1 });
    sim.place('pakuperisai', 0, 0); sim.sun = SIM.maxSun - 10;
    sim.remove(0, 0);
    expect(sim.sun).toBe(SIM.maxSun);
  });
  it('Sun langit: jatuh berkala, bisa dikumpulkan, kedaluwarsa jika dibiarkan', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { skySun: true, startSun: 0 }), seed: 3 }); const ev = collect(sim);
    run(sim, SIM.skyFirstAt + 0.2);
    expect(sim.suns.size).toBe(1);
    const s = [...sim.suns.values()][0]!;
    expect(s.source).toBe('sky'); expect(s.value).toBe(SIM.sunValue);
    expect(sim.collectSun(s.id)).toBe(SIM.sunValue);
    expect(sim.sun).toBe(SIM.sunValue); expect(sim.stats.sunCollected).toBe(SIM.sunValue);
    expect(sim.collectSun(s.id)).toBe(0); // tidak bisa dua kali
    expect(of(ev, 'sun-collected')).toHaveLength(1);
    run(sim, SIM.skyFallTime + SIM.sunGroundLife + 12);
    expect(of(ev, 'sun-expired').length).toBeGreaterThanOrEqual(1);
  });
  it('malam tanpa Sun langit (skySun=false) tidak menjatuhkan Sun', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { skySun: false }), seed: 3 });
    run(sim, 30); expect(sim.suns.size).toBe(0);
  });
  it('SuryaSprout menghasilkan Sun sesuai jadwal; collectAll mengumpulkan semua', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE, { startSun: 100 }), seed: 1 }); const ev = collect(sim);
    sim.place('suryasprout', 0, 0);
    const def = PLANT_COMBAT_BY_ID.get('suryasprout')!; if (def.kind !== 'producer') throw new Error();
    run(sim, def.firstAfter - 0.3); expect(sim.suns.size).toBe(0);
    run(sim, 0.5); expect(sim.suns.size).toBe(1);
    run(sim, def.every);
    expect(of(ev, 'sun-spawned')).toHaveLength(2);       // Sun pertama sudah kedaluwarsa (tidak diambil), kedua masih ada
    expect(of(ev, 'sun-expired')).toHaveLength(1);
    expect(sim.suns.size).toBe(1);
    const before = sim.sun;
    expect(sim.collectAllSun()).toBe(def.value); expect(sim.sun).toBe(before + def.value); expect(sim.suns.size).toBe(0);
  });
});

describe('penargetan, proyektil, damage, kematian', () => {
  it('penembak tidak menembak tanpa zombie; tidak menembak zombie di lajur lain atau di belakangnya', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 });
    sim.place('barabiji', 0, 4);                 // lajur 0; zombie di lajur 2
    run(sim, 10); expect(sim.projectiles.size).toBe(0);
    const z = firstZombie(sim); z.x = 6;
    run(sim, 3); expect(sim.projectiles.size).toBe(0);   // lajur berbeda
    sim.place('barabiji', 2, 7);                 // zombie di x=6 berada di belakang (kiri) tanaman
    run(sim, 0.3); expect(sim.projectiles.size).toBe(0);
  });
  it('menembak zombie di lajur sama; proyektil mengenai: damage tepat, proyektil hilang, event hit', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); const ev = collect(sim);
    const z = firstZombie(sim); z.x = 7;
    sim.place('barabiji', 2, 1);
    const atk = PLANT_COMBAT_BY_ID.get('barabiji')!; if (atk.kind !== 'shooter') throw new Error();
    let guard = 0;
    while (of(ev, 'projectile-hit').length === 0 && guard++ < 600) sim.step(STEP);
    expect(of(ev, 'projectile-fired')).toHaveLength(1);
    expect(of(ev, 'projectile-hit')).toHaveLength(1);
    expect(z.hp).toBe(z.maxHp - atk.damage);
    expect(sim.projectiles.size).toBe(0);
    expect(of(ev, 'zombie-damaged')[0]).toMatchObject({ amount: atk.damage, by: 'projectile' });
  });
  it('proyektil tidak menembus zombie meski langkah besar (swept)', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 });
    const z = firstZombie(sim); z.x = 5;
    sim.projectiles.set(999, { id: 999, row: 2, x: 4.0, speed: 5.5, damage: 20, from: 0 });
    sim.step(0.5); // maju 2.75 kolom dalam satu langkah
    expect(sim.projectiles.has(999)).toBe(false);
    expect(z.hp).toBe(z.maxHp - 20);
  });
  it('proyektil mengenai zombie terdepan saja (yang paling kiri pada lajur)', () => {
    const sim = new Simulation({ map: mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 2, row: 2, gap: 0 }] }]), seed: 1 });
    while (sim.zombies.size < 2) sim.step(STEP);
    const [a, b] = [...sim.zombies.values()]; a!.x = 6; b!.x = 5;
    sim.projectiles.set(900, { id: 900, row: 2, x: 4, speed: 20, damage: 20, from: 0 });
    sim.step(0.2);
    expect(b!.hp).toBe(b!.maxHp - 20); expect(a!.hp).toBe(a!.maxHp);
  });
  it('proyektil yang lewat batas papan kedaluwarsa dan dibersihkan', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); const ev = collect(sim);
    sim.projectiles.set(5, { id: 5, row: 0, x: 8.9, speed: 5, damage: 1, from: 0 });
    run(sim, 0.3);
    expect(sim.projectiles.size).toBe(0); expect(of(ev, 'projectile-expired')).toHaveLength(1);
  });
  it('zombie mati: hp 0 → dying → dibuang setelah dyingTime; statistik & hitungan gelombang benar', () => {
    // dua zombie agar permainan belum menang saat satu mati
    const sim = new Simulation({ map: mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 2, row: 2, gap: 0 }] }]), seed: 1 }); const ev = collect(sim);
    while (sim.zombies.size < 2) sim.step(STEP);
    const [z, other] = [...sim.zombies.values()] as [ReturnType<typeof firstZombie>, ReturnType<typeof firstZombie>];
    z.x = 5; z.hp = 20; other.x = 8;
    sim.projectiles.set(1, { id: 1, row: 2, x: 4.9, speed: 5, damage: 20, from: 0 });
    sim.step(STEP);
    expect(z.life).toBe('dying'); expect(sim.stats.zombiesDefeated).toBe(1);
    expect(of(ev, 'zombie-defeated')[0]).toMatchObject({ id: z.id, by: 'projectile' });
    const x0 = z.x; run(sim, 0.3); expect(z.x).toBe(x0);            // zombie mati tidak bergerak
    expect(sim.zombies.has(z.id)).toBe(true);
    run(sim, SIM.dyingTime + 0.1);
    expect(sim.zombies.has(z.id)).toBe(false);
    expect(of(ev, 'entity-removed').some((e) => e.kind === 'zombie' && e.id === z.id)).toBe(true);
  });
  it('zombie memakan tanaman: HP berkurang per gigitan, tanaman mati, petak bebas, zombie lanjut jalan', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); const ev = collect(sim);
    sim.place('suryasprout', 2, 4);
    const z = firstZombie(sim); z.x = 4.8;
    const zd = ZOMBIE_COMBAT_BY_ID.get('abdul')!;
    run(sim, zd.biteInterval * 0.5 + 0.05);
    expect(z.eating).not.toBeNull();
    expect(of(ev, 'zombie-bite').length).toBeGreaterThanOrEqual(1);
    const p = [...sim.plants.values()][0]!;
    expect(p.hp).toBeLessThan(p.maxHp);
    run(sim, 20);
    expect(of(ev, 'plant-died')).toHaveLength(1);
    expect(sim.grid.isEmpty(2, 4)).toBe(true);
    expect(z.eating).toBeNull(); expect(z.x).toBeLessThan(4.6);
    expect(sim.stats.plantsLost).toBe(1);
  });
  it('PakuPerisai bertahan jauh lebih lama daripada SuryaSprout', () => {
    const t = (plant: 'suryasprout' | 'pakuperisai') => {
      const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); sim.place(plant, 2, 4);
      const z = firstZombie(sim); z.x = 4.8; let s = 0;
      while (sim.plants.size > 0 && s++ < 60 * 200) { sim.step(STEP); if (z.x < 4.5) break; }
      return sim.time;
    };
    expect(t('pakuperisai')).toBeGreaterThan(t('suryasprout') * 3);
  });
});

describe('pengaman lajur, menang & kalah', () => {
  it('zombie mencapai rumah → pengaman lajur aktif, membunuh zombie di lajur itu saja, lalu habis', () => {
    const sim = new Simulation({ map: mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 2, row: 2, gap: 0 }, { zid: 'abdul', count: 1, row: 3, gap: 0 }] }]), seed: 1 }); const ev = collect(sim);
    while (sim.zombies.size < 3) sim.step(STEP);
    const zs = [...sim.zombies.values()];
    zs[0]!.x = 0.1; zs[1]!.x = 6; zs[2]!.x = 6;
    run(sim, 0.2);
    expect(of(ev, 'guard-triggered')).toEqual([{ type: 'guard-triggered', row: 2 }]);
    expect(zs[0]!.life).toBe('dying'); expect(zs[2]!.life).toBe('alive');
    run(sim, 1.2);                                                  // gerobak melaju ke kanan di lajur 2
    expect(zs[1]!.life).toBe('dying'); expect(zs[2]!.life).toBe('alive');
    expect(sim.guardsReady).toBe(SIM.rows - 1);
    expect(of(ev, 'zombie-defeated').every((e) => e.by === 'guard' || e.id === zs[2]!.id)).toBe(true);
    run(sim, (SIM.cols + 2) / SIM.guardSpeed + 0.5);
    expect(sim.guards[2]!.state).toBe('spent'); expect(of(ev, 'guard-finished')).toHaveLength(1);
    expect(sim.status).toBe('running');
  });
  it('pengaman sudah habis → zombie yang menembus membuat kalah; simulasi berhenti', () => {
    const sim = new Simulation({ map: mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 1, row: 1, gap: 0 }] }]), seed: 1 }); const ev = collect(sim);
    sim.guards[1]!.state = 'spent';
    const z = firstZombie(sim); z.x = 0.05;
    run(sim, 3);
    expect(sim.status).toBe('lost'); expect(of(ev, 'stage-lost')).toEqual([{ type: 'stage-lost', row: 1 }]);
    const t = sim.time; run(sim, 1); expect(sim.time).toBe(t);
    expect(sim.place('suryasprout', 0, 0)).toEqual({ ok: false, reason: 'not-running' });
  });
  it('jadwal gelombang: urutan event, wave-completed, lalu stage-won', () => {
    const sim = new Simulation({ map: mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 1, row: 0, gap: 0 }] }, { at: 4, big: true, spawns: [{ zid: 'udin', count: 1, row: 1, gap: 0 }] }]), seed: 1 });
    const ev = collect(sim);
    for (let i = 0; i < 60 * 30 && sim.status === 'running'; i++) {
      sim.step(STEP);
      for (const z of sim.zombies.values()) if (z.life === 'alive') z.x = 3;
      for (const z of sim.zombies.values()) if (z.life === 'alive' && sim.time > 6) sim.projectiles.set(1000 + i, { id: 1000 + i, row: z.row, x: z.x - 0.1, speed: 5, damage: 9999, from: 0 });
    }
    const types = ev.map((e) => e.type).filter((t) => ['wave-warning', 'wave-started', 'wave-completed', 'stage-won'].includes(t));
    expect(types[0]).toBe('wave-started');
    expect(types).toContain('wave-warning');
    expect(types.filter((t) => t === 'wave-started')).toHaveLength(2);
    expect(types.filter((t) => t === 'wave-completed')).toHaveLength(2);
    expect(types[types.length - 1]).toBe('stage-won');
    expect(sim.status).toBe('won');
  });
  it('wave-completed menunggu semua zombie gelombang itu mati; tidak menang selagi masih ada zombie', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 });
    run(sim, 3);
    expect(sim.wavesStarted).toBe(1); expect(sim.wavesCompleted).toBe(0); expect(sim.status).toBe('running');
  });
});

describe('jadwal (compileSchedule) & validasi', () => {
  it('urut menurut waktu; jeda antar spawn; baris acak ditandai null; total per gelombang', () => {
    const s = compileSchedule(TEST_MAP);
    expect(s.starts).toHaveLength(TEST_MAP.waves.length);
    expect(s.spawns.map((x) => x.t)).toEqual([...s.spawns.map((x) => x.t)].sort((a, b) => a - b));
    expect(s.perWave.reduce((a, b) => a + b, 0)).toBe(s.spawns.length);
    expect(s.spawns[0]).toMatchObject({ wave: 1, zid: 'abdul', t: TEST_MAP.waves[0]!.at, row: null });
    expect(s.spawns[1]!.t).toBeCloseTo(TEST_MAP.waves[0]!.at + TEST_MAP.waves[0]!.spawns[0]!.gap, 9);
    expect(s.starts[s.starts.length - 1]!.big).toBe(true);
  });
  it('validateMap menolak gelombang tidak urut, kosong, atau lajur di luar batas', () => {
    expect(() => validateMap(mkMap([{ at: 5, spawns: [{ zid: 'abdul', count: 1, gap: 0 }] }, { at: 5, spawns: [{ zid: 'abdul', count: 1, gap: 0 }] }]), 5)).toThrow();
    expect(() => validateMap(mkMap([{ at: 1, spawns: [] }]), 5)).toThrow();
    expect(() => validateMap(mkMap([{ at: 1, spawns: [{ zid: 'abdul', count: 1, row: 7, gap: 0 }] }]), 5)).toThrow();
    expect(() => validateMap(mkMap([]), 5)).toThrow();
  });
  it('lajur acak memakai seluruh lajur seiring waktu dan tetap dalam batas', () => {
    const sim = new Simulation({ map: mkMap([{ at: 0.5, spawns: [{ zid: 'abdul', count: 60, gap: 0.05 }] }]), seed: 11 });
    const rows = new Set<number>(); const ev = collect(sim);
    run(sim, 5);
    for (const e of of(ev, 'zombie-spawned')) { expect(e.row).toBeGreaterThanOrEqual(0); expect(e.row).toBeLessThan(SIM.rows); rows.add(e.row); }
    expect(rows.size).toBe(SIM.rows);
  });
});

describe('jeda, jam tetap, RNG', () => {
  it('jeda menghentikan waktu, penempatan ditolak; lanjut memulihkan', () => {
    const sim = new Simulation({ map: mkMap(ONE_ZOMBIE), seed: 1 }); const ev = collect(sim);
    run(sim, 2); const t = sim.time;
    sim.setPaused(true); run(sim, 5);
    expect(sim.time).toBe(t);
    expect(sim.place('suryasprout', 0, 0)).toEqual({ ok: false, reason: 'paused' });
    expect(sim.remove(0, 0)).toEqual({ ok: false, reason: 'paused' });
    sim.setPaused(true); // idempoten
    sim.setPaused(false); run(sim, 1);
    expect(sim.time).toBeCloseTo(t + 1, 6);
    expect(of(ev, 'paused').map((e) => e.paused)).toEqual([true, false]);
  });
  it('FixedStepClock: akumulasi, batas delta, batas langkah, nol/NaN diabaikan', () => {
    const c = new FixedStepClock(1 / 60, 0.25, 6);
    expect(c.consume(1 / 60)).toBe(1);
    expect(c.consume(0.5 / 60)).toBe(0); expect(c.consume(0.5 / 60)).toBe(1);
    expect(c.consume(10)).toBe(6);            // lonjakan 10 dtk (tab disembunyikan) → paling banyak 6 langkah
    expect(c.pending).toBe(0);
    expect(c.consume(0)).toBe(0); expect(c.consume(-1)).toBe(0); expect(c.consume(NaN)).toBe(0);
    const c2 = new FixedStepClock(1 / 60, 0.25, 100);
    expect(c2.consume(10)).toBe(15);          // dijepit 0.25 dtk = 15 langkah
  });
  it('Rng: deterministik, rentang benar', () => {
    const a = new Rng(42), b = new Rng(42), c = new Rng(43);
    const sa = Array.from({ length: 20 }, () => a.next()), sb = Array.from({ length: 20 }, () => b.next());
    expect(sa).toEqual(sb); expect(sa).not.toEqual(Array.from({ length: 20 }, () => c.next()));
    for (const v of sa) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
    const r = new Rng(1); for (let i = 0; i < 500; i++) { const n = r.int(5); expect(n >= 0 && n < 5 && Number.isInteger(n)).toBe(true); }
  });
});

interface Cmd { tick: number; plant: 'suryasprout' | 'barabiji' | 'pakuperisai'; row: number; col: number }
function replay(seed: number, cmds: Cmd[], ticks: number) {
  const sim = new Simulation({ map: TEST_MAP, seed });
  const log: string[] = [];
  let i = 0;
  for (let t = 0; t < ticks; t++) {
    while (i < cmds.length && cmds[i]!.tick === t) { const c = cmds[i++]!; log.push(JSON.stringify(sim.place(c.plant, c.row, c.col))); }
    sim.step(STEP);
    if (t % 120 === 0) { sim.collectAllSun(); log.push(sim.stateHash()); }
  }
  return { hash: sim.stateHash(), log: log.join(','), sim };
}

describe('replay deterministik', () => {
  const cmds: Cmd[] = [
    { tick: 5, plant: 'suryasprout', row: 0, col: 0 }, { tick: 6, plant: 'suryasprout', row: 1, col: 0 },
    { tick: 500, plant: 'barabiji', row: 2, col: 2 }, { tick: 900, plant: 'pakuperisai', row: 3, col: 5 },
    { tick: 1400, plant: 'barabiji', row: 3, col: 3 }
  ];
  it('seed + perintah sama → hash & log identik; seed beda → berbeda', () => {
    const a = replay(777, cmds, 60 * 100), b = replay(777, cmds, 60 * 100), c = replay(778, cmds, 60 * 100);
    expect(a.hash).toBe(b.hash); expect(a.log).toBe(b.log);
    expect(c.hash).not.toBe(a.hash);
  });
  it('instance baru (restart) tidak mewarisi keadaan lama; dispose membersihkan', () => {
    const a = replay(5, cmds, 60 * 60).sim;
    expect(a.plants.size).toBeGreaterThan(0);
    const fresh = new Simulation({ map: TEST_MAP, seed: 5 });
    expect(fresh.time).toBe(0); expect(fresh.sun).toBe(TEST_MAP.startSun);
    expect(fresh.plants.size + fresh.zombies.size + fresh.projectiles.size + fresh.suns.size + fresh.grid.occupied).toBe(0);
    expect(fresh.guardsReady).toBe(SIM.rows);
    a.dispose();
    expect(a.plants.size + a.zombies.size + a.projectiles.size + a.suns.size + a.grid.occupied).toBe(0);
    const t = a.time; a.step(STEP); expect(a.time).toBe(t);
  });
});
