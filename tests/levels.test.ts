import { describe, it, expect } from 'vitest';
import { LEVELS, LEVEL_BY_ID, mapFor, defaultLoadout, stageOf, starsFor } from '../src/game/data/levels';
import { validateMap } from '../src/game/sim/waves';
import { SIM, PLANT_COMBAT_BY_ID, ZOMBIE_COMBAT_BY_ID } from '../src/game/data/combat';
import { STAGES } from '../src/game/data/stages';
import { playBot } from './bot';

describe('Level kampanye 1-1…1-7 (Stage 07)', () => {
  it('7 level, id berurutan, tiap level memakai satu lingkungan berbeda dan urutan lingkungan Stage 06', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7']);
    expect(LEVELS.map((l) => stageOf(l).env.id)).toEqual(['halaman', 'belakang', 'tanahbasah', 'malam', 'kabut', 'hujan', 'bos']);
    expect(new Set(LEVELS.map((l) => l.stageId)).size).toBe(7);
    expect(STAGES.length).toBe(7);
    expect(LEVEL_BY_ID.get('1-4')!.name.length).toBeGreaterThan(2);
  });
  it('1-1 hanya SuryaSprout + BaraBiji + Abdul; fitur baru muncul bertahap', () => {
    const l = LEVELS[0]!;
    expect([...l.available].sort()).toEqual(['barabiji', 'suryasprout']);
    expect(new Set(l.waves.flatMap((w) => w.spawns.map((s) => s.zid)))).toEqual(new Set(['abdul']));
  });
  it('kartu terbuka kumulatif & tanaman/zombie baru benar-benar baru; semua 10 tanaman terbuka di 1-7', () => {
    const seenP = new Set<string>(), seenZ = new Set<string>();
    for (const l of LEVELS) {
      for (const p of l.available) expect(PLANT_COMBAT_BY_ID.has(p)).toBe(true);
      for (const p of l.newPlants) { if (l.number > 1) expect(seenP.has(p), `${l.id} ${p}`).toBe(false); seenP.add(p); }
      for (const z of l.newZombies) { expect(seenZ.has(z), `${l.id} ${z}`).toBe(false); seenZ.add(z); }
      for (const s of l.waves.flatMap((w) => w.spawns)) { expect(ZOMBIE_COMBAT_BY_ID.has(s.zid)).toBe(true); expect(seenZ.has(s.zid), `${l.id} memakai ${s.zid} sebelum diperkenalkan`).toBe(true); }
      const prev = LEVELS[l.number - 2];
      if (prev) for (const p of prev.available) expect(l.available.includes(p), `${l.id} kehilangan ${p}`).toBe(true);
    }
    expect(LEVELS[6]!.available).toHaveLength(10);
    expect(seenZ.size).toBe(12);
  });
  it('struktur jadwal valid, gelombang besar di akhir, jumlah gelombang menaik', () => {
    for (const l of LEVELS) {
      expect(() => validateMap(mapFor(l), SIM.rows), l.id).not.toThrow();
      expect(l.waves[l.waves.length - 1]!.big, l.id).toBe(true);
      expect(l.maxCards).toBeGreaterThanOrEqual(Math.min(2, l.available.length));
      expect(l.maxCards).toBeLessThanOrEqual(l.available.length);
    }
    expect(LEVELS[6]!.waves.length).toBeGreaterThanOrEqual(LEVELS[0]!.waves.length);
  });
  it('mapFor memangkas pilihan: hanya yang terbuka, tanpa duplikat, ≤ maxCards', () => {
    const l = LEVELS[1]!;
    const m = mapFor(l, ['lutio', 'suryasprout', 'suryasprout', 'barabiji', 'pakuperisai', 'petirpandan']);
    expect(m.loadout).toEqual(['suryasprout', 'barabiji', 'pakuperisai']);
    expect(mapFor(LEVELS[6]!, [...LEVELS[6]!.available]).loadout.length).toBe(8);
    expect(defaultLoadout(l)).toEqual(['suryasprout', 'barabiji', 'pakuperisai']);
    expect(defaultLoadout(LEVELS[6]!)).toHaveLength(8);
    expect(defaultLoadout(LEVELS[6]!).slice(0, 2)).toEqual(['suryasprout', 'barabiji']);
  });
  it('bintang: 0 jika kalah; 3 = tanpa gerobak & ≤3 tanaman hilang; 2 = ≤2 gerobak; 1 = lainnya', () => {
    expect(starsFor(false, 0, 0)).toBe(0);
    expect(starsFor(true, 0, 3)).toBe(3);
    expect(starsFor(true, 0, 4)).toBe(2);
    expect(starsFor(true, 2, 0)).toBe(2);
    expect(starsFor(true, 3, 0)).toBe(1);
    expect(starsFor(true, 5, 20)).toBe(1);
  });
  it('balance: bot seimbang menang ≥ 4 dari 6 seed di SETIAP level; bot idle selalu kalah', () => {
    for (const l of LEVELS) {
      const st = stageOf(l), map = mapFor(l);
      const wins = [1, 2, 3, 4, 5, 6].filter((seed) => playBot(seed, { strategy: 'balanced', map, fx: st.env.fx, envId: st.env.id }).status === 'won').length;
      expect(wins, `${l.id} menang ${wins}/6`).toBeGreaterThanOrEqual(4);
      for (const seed of [1, 2, 3]) expect(playBot(seed, { strategy: 'idle', map, fx: st.env.fx, envId: st.env.id }).status, `${l.id} idle`).toBe('lost');
    }
  }, 120_000); // bot di 7 level: hampir 5 dtk di CI, beri batas waktu longgar
});
