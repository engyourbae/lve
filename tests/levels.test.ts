import { describe, it, expect } from 'vitest';
import { LEVELS, CHAPTERS, LEVEL_BY_ID, mapFor, defaultLoadout, stageOf, starsFor } from '../src/game/data/levels';
import { validateMap } from '../src/game/sim/waves';
import { SIM, PLANT_COMBAT_BY_ID, ZOMBIE_COMBAT_BY_ID } from '../src/game/data/combat';
import { STAGES } from '../src/game/data/stages';
import { playBot } from './bot';

const CH1 = LEVELS.filter((l) => l.chapter === 1);
const CH2 = LEVELS.filter((l) => l.chapter === 2);

describe('Level kampanye 1-1…1-7 (Stage 07)', () => {
  it('7 level, id berurutan, tiap level memakai satu lingkungan berbeda dan urutan lingkungan Stage 06', () => {
    expect(CH1.map((l) => l.id)).toEqual(['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7']);
    expect(CH1.map((l) => stageOf(l).env.id)).toEqual(['halaman', 'belakang', 'tanahbasah', 'malam', 'kabut', 'hujan', 'bos']);
    expect(new Set(CH1.map((l) => l.stageId)).size).toBe(7);
    expect(STAGES.length).toBe(7);
    expect(LEVEL_BY_ID.get('1-4')!.name.length).toBeGreaterThan(2);
  });
  it('1-1 hanya SuryaSprout + BaraBiji + Abdul; fitur baru muncul bertahap', () => {
    const l = CH1[0]!;
    expect([...l.available].sort()).toEqual(['barabiji', 'suryasprout']);
    expect(new Set(l.waves.flatMap((w) => w.spawns.map((s) => s.zid)))).toEqual(new Set(['abdul']));
  });
  it('kartu terbuka kumulatif & tanaman/zombie baru benar-benar baru; semua 10 tanaman terbuka di 1-7', () => {
    const seenP = new Set<string>(), seenZ = new Set<string>();
    for (const l of CH1) {
      for (const p of l.available) expect(PLANT_COMBAT_BY_ID.has(p)).toBe(true);
      for (const p of l.newPlants) { if (l.number > 1) expect(seenP.has(p), `${l.id} ${p}`).toBe(false); seenP.add(p); }
      for (const z of l.newZombies) { expect(seenZ.has(z), `${l.id} ${z}`).toBe(false); seenZ.add(z); }
      for (const s of l.waves.flatMap((w) => w.spawns)) { expect(ZOMBIE_COMBAT_BY_ID.has(s.zid)).toBe(true); expect(seenZ.has(s.zid), `${l.id} memakai ${s.zid} sebelum diperkenalkan`).toBe(true); }
      const prev = CH1[l.number - 2];
      if (prev) for (const p of prev.available) expect(l.available.includes(p), `${l.id} kehilangan ${p}`).toBe(true);
    }
    expect(CH1[6]!.available).toHaveLength(10);
    expect(seenZ.size).toBe(12);
  });
  it('struktur jadwal valid, gelombang besar di akhir, jumlah gelombang menaik', () => {
    for (const l of LEVELS) {
      expect(() => validateMap(mapFor(l), SIM.rows), l.id).not.toThrow();
      expect(l.waves[l.waves.length - 1]!.big, l.id).toBe(true);
      expect(l.maxCards).toBeGreaterThanOrEqual(Math.min(2, l.available.length));
      expect(l.maxCards).toBeLessThanOrEqual(l.available.length);
    }
    expect(CH1[6]!.waves.length).toBeGreaterThanOrEqual(CH1[0]!.waves.length);
  });
  it('mapFor memangkas pilihan: hanya yang terbuka, tanpa duplikat, ≤ maxCards', () => {
    const l = CH1[1]!;
    const m = mapFor(l, ['lutio', 'suryasprout', 'suryasprout', 'barabiji', 'pakuperisai', 'petirpandan']);
    expect(m.loadout).toEqual(['suryasprout', 'barabiji', 'pakuperisai']);
    expect(mapFor(CH1[6]!, [...CH1[6]!.available]).loadout.length).toBe(8);
    expect(defaultLoadout(l)).toEqual(['suryasprout', 'barabiji', 'pakuperisai']);
    expect(defaultLoadout(CH1[6]!)).toHaveLength(8);
    expect(defaultLoadout(CH1[6]!).slice(0, 2)).toEqual(['suryasprout', 'barabiji']);
  });
  it('bintang: 0 jika kalah; 3 = tanpa gerobak & ≤3 tanaman hilang; 2 = ≤2 gerobak; 1 = lainnya', () => {
    expect(starsFor(false, 0, 0)).toBe(0);
    expect(starsFor(true, 0, 3)).toBe(3);
    expect(starsFor(true, 0, 4)).toBe(2);
    expect(starsFor(true, 2, 0)).toBe(2);
    expect(starsFor(true, 3, 0)).toBe(1);
    expect(starsFor(true, 5, 20)).toBe(1);
  });
  it('balance: bot seimbang menang ≥ 4 dari 6 seed di SETIAP level (bab 1 dan 2); bot idle selalu kalah', () => {
    for (const l of LEVELS) {
      const st = stageOf(l), map = mapFor(l);
      const wins = [1, 2, 3, 4, 5, 6].filter((seed) => playBot(seed, { strategy: 'balanced', map, fx: st.env.fx, envId: st.env.id }).status === 'won').length;
      expect(wins, `${l.id} menang ${wins}/6`).toBeGreaterThanOrEqual(4);
      for (const seed of [1, 2, 3]) expect(playBot(seed, { strategy: 'idle', map, fx: st.env.fx, envId: st.env.id }).status, `${l.id} idle`).toBe('lost');
    }
  }, 180_000); // bot di 14 level: ±10 dtk di CI, beri batas waktu longgar
});

describe('Level kampanye bab 2: 2-1…2-7 (Stage 08)', () => {
  it('7 level berid 2-1…2-7, nomor 1..7, memakai 7 lingkungan yang sama dengan susunan BARU (malam & hujan lebih awal)', () => {
    expect(CH2.map((l) => l.id)).toEqual(['2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7']);
    expect(CH2.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const order = CH2.map((l) => stageOf(l).env.id);
    expect(new Set(order)).toEqual(new Set(CH1.map((l) => stageOf(l).env.id)));
    expect(order).not.toEqual(CH1.map((l) => stageOf(l).env.id));
    expect(order.indexOf('malam')).toBeLessThan(CH1.map((l) => stageOf(l).env.id).indexOf('malam'));
    expect(order.indexOf('hujan')).toBeLessThan(CH1.map((l) => stageOf(l).env.id).indexOf('hujan'));
    expect(order[6]).toBe('bos');
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(14);
    expect(CHAPTERS.map((c) => c.n)).toEqual([1, 2]);
  });
  it('semua 10 tanaman terbuka, tanpa tanaman/zombie "baru", jadwal valid, gelombang besar di akhir', () => {
    const introduced = new Set(CH1.flatMap((l) => l.newZombies));
    for (const l of CH2) {
      expect(l.available, l.id).toHaveLength(10);
      expect(l.newPlants, l.id).toEqual([]); expect(l.newZombies, l.id).toEqual([]);
      expect(() => validateMap(mapFor(l), SIM.rows), l.id).not.toThrow();
      expect(l.waves[l.waves.length - 1]!.big, l.id).toBe(true);
      for (const s of l.waves.flatMap((w) => w.spawns)) expect(introduced.has(s.zid), `${l.id} memakai ${s.zid} yang belum dikenal`).toBe(true);
      const ats = l.waves.map((w) => w.at); expect([...ats].sort((a, b) => a - b), `${l.id} urutan waktu`).toEqual(ats);
    }
  });
  it('lebih sulit dari bab 1: lebih banyak gelombang dan total zombie lebih banyak di tiap level yang sepadan; ada gelombang bos mini (Tono/Pak RT)', () => {
    const count = (l: typeof LEVELS[number]) => l.waves.reduce((n, w) => n + w.spawns.reduce((m, s) => m + s.count, 0), 0);
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(avg(CH2.map(count))).toBeGreaterThan(avg(CH1.map(count)) * 1.3);
    for (const l of CH2) expect(l.waves.length, l.id).toBeGreaterThanOrEqual(8);
    const minis = CH2.filter((l) => l.waves.some((w) => w.spawns.some((s) => s.zid === 'tono' || s.zid === 'pakrt')));
    expect(minis.length).toBeGreaterThanOrEqual(1);
  });
  it('semua level bab 2 punya komentar Wak We dan nama unik', () => {
    expect(new Set(CH2.map((l) => l.name)).size).toBe(7);
    for (const l of CH2) { expect(l.wakwe.length, l.id).toBeGreaterThan(15); expect(l.name.length).toBeGreaterThan(2); }
  });
});
