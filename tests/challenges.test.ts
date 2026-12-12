import { describe, it, expect } from 'vitest';
import { CHALLENGES, CHALLENGE_BY_ID, challengeLevel, starsForChallenge, ruleText } from '../src/game/data/challenges';
import { LEVELS, mapFor, stageOf, defaultLoadout } from '../src/game/data/levels';
import { PLANT_BY_ID } from '../src/game/data/plants';
import { ZOMBIE_COMBAT_BY_ID } from '../src/game/data/combat';
import { validateMap } from '../src/game/sim/waves';
import { SIM } from '../src/game/data/combat';
import { STAGES } from '../src/game/data/stages';
import { parseProgress, freshProgress, challengeStatus, recordChallenge, chapter1Done, ProgressStore, PROGRESS_KEY, type Progress } from '../src/app/progress';
import { playBot } from './bot';

const ch1Done = (): Progress => ({ v: 1, levels: Object.fromEntries(LEVELS.filter((l) => l.chapter === 1).map((l) => [l.id, { stars: 1 as const }])) });

describe('Challenge: data (Stage 09 A)', () => {
  it('minimal 8 tantangan, id unik, nomor berurutan, semua data valid', () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    expect(CHALLENGES.map((c) => c.number)).toEqual(CHALLENGES.map((_, i) => i + 1));
    for (const c of CHALLENGES) {
      expect(STAGES.some((s) => s.id === c.stageId), c.id).toBe(true);
      expect(c.goal.length).toBeGreaterThan(10); expect(c.wakwe.length).toBeGreaterThan(10); expect(c.rules.length).toBeGreaterThan(0);
      expect(c.cards.max).toBeGreaterThanOrEqual(1); expect(c.cards.max).toBeLessThanOrEqual(8); expect(c.cards.max).toBeLessThanOrEqual(c.cards.list.length);
      if (c.cards.fixed) expect(c.cards.max, `${c.id} fixed`).toBe(c.cards.list.length);
      for (const p of c.cards.list) expect(PLANT_BY_ID.has(p), `${c.id} ${p}`).toBe(true);
      expect(new Set(c.cards.list).size).toBe(c.cards.list.length);
      for (const w of c.waves) for (const s of w.spawns) expect(ZOMBIE_COMBAT_BY_ID.has(s.zid), `${c.id} ${s.zid}`).toBe(true);
      expect(c.waves.length).toBeGreaterThanOrEqual(4); expect(c.waves.length).toBeLessThanOrEqual(6); // satu level pendek
      expect(c.waves.at(-1)!.big, `${c.id} gelombang akhir besar`).toBe(true);
      const l = challengeLevel(c);
      expect(() => validateMap(mapFor(l), SIM.rows)).not.toThrow();
      expect(mapFor(l).skySun).toBe(c.skySun); expect(mapFor(l).startSun).toBe(c.startSun);
      expect(defaultLoadout(l).length).toBe(c.cards.max);
    }
  });
  it('variasi aturan: kartu ditentukan, tanpa Sun langit, Sun awal kecil, satu jenis zombie, gelombang rapat', () => {
    expect(CHALLENGES.some((c) => c.cards.fixed)).toBe(true);
    expect(CHALLENGES.some((c) => !c.skySun)).toBe(true);
    expect(CHALLENGES.some((c) => c.startSun <= 50)).toBe(true);
    expect(CHALLENGES.some((c) => new Set(c.waves.flatMap((w) => w.spawns.map((s) => s.zid))).size === 1)).toBe(true);
    expect(CHALLENGES.some((c) => c.waves.every((w, i) => i === 0 || w.at - c.waves[i - 1]!.at <= 20))).toBe(true);
  });
  it('level semu tidak mengotori kampanye', () => {
    expect(LEVELS.every((l) => l.mode === undefined)).toBe(true);
    expect(challengeLevel(CHALLENGES[0]!).mode).toBe('challenge');
  });
  it('bintang: 0 kalah, 1 menang, 2 memenuhi syarat dua, 3 memenuhi dua dan tiga; syarat tiga lebih ketat dari syarat dua', () => {
    const c = CHALLENGE_BY_ID.get('c1')!;
    expect(starsForChallenge(c, false, 0, 0, 10)).toBe(0);
    expect(starsForChallenge(c, true, 5, 99, 999)).toBe(1);
    expect(starsForChallenge(c, true, 2, 99, 999)).toBe(2);
    expect(starsForChallenge(c, true, 0, 4, 999)).toBe(3);
    expect(starsForChallenge(c, true, 0, 5, 999)).toBe(2);
    expect(starsForChallenge({ two: { maxTime: 100 }, three: { maxGuardsUsed: 0 } }, true, 0, 0, 120)).toBe(1);
    for (const x of CHALLENGES) expect((x.three.maxGuardsUsed ?? 9) <= (x.two.maxGuardsUsed ?? 9), x.id).toBe(true);
    expect(ruleText({})).toBe('menang'); expect(ruleText({ maxGuardsUsed: 0, maxTime: 90 })).toContain('90 detik');
  });
});

describe('Challenge: progres (skema tetap v1, kunci opsional)', () => {
  it('simpanan lama tanpa kunci challenges terbaca utuh', () => {
    const old = { v: 1, levels: { '1-1': { stars: 3, best: 120 } }, survival: { s1: { waves: 4, kills: 20 } }, seen: ['plant:barabiji'] };
    const p = parseProgress(old);
    expect(p.levels['1-1']).toEqual({ stars: 3, best: 120 }); expect(p.survival).toEqual({ s1: { waves: 4, kills: 20 } }); expect(p.seen).toEqual(['plant:barabiji']);
    expect(p.challenges).toBeUndefined(); expect(p.v).toBe(1);
  });
  it('validasi ketat: id tak dikenal, bintang aneh, bentuk salah dibuang; yang sah dibaca', () => {
    const p = parseProgress({ v: 1, levels: {}, challenges: { c1: { stars: 2, best: 90 }, c2: { stars: 9 }, nope: { stars: 1 }, c3: 'x', c4: { stars: 1, best: -5 } } });
    expect(p.challenges).toEqual({ c1: { stars: 2, best: 90 }, c4: { stars: 1 } });
    expect(parseProgress({ v: 1, levels: {}, challenges: [1, 2] }).challenges).toBeUndefined();
    expect(parseProgress({ v: 1, levels: {}, challenges: 'rusak' }).challenges).toBeUndefined();
  });
  it('terbuka bertahap: terkunci sebelum Bab 1 selesai, lalu satu per satu', () => {
    expect(chapter1Done(freshProgress())).toBe(false);
    expect(CHALLENGES.every((c) => challengeStatus(freshProgress(), c.id) === 'locked')).toBe(true);
    let p = ch1Done();
    expect(chapter1Done(p)).toBe(true);
    expect(challengeStatus(p, 'c1')).toBe('open'); expect(challengeStatus(p, 'c2')).toBe('locked');
    p = recordChallenge(p, 'c1', 2, 100).progress;
    expect(challengeStatus(p, 'c1')).toBe('done'); expect(challengeStatus(p, 'c2')).toBe('open'); expect(challengeStatus(p, 'c3')).toBe('locked');
  });
  it('recordChallenge: bintang hanya naik, waktu hanya membaik, kalah/id tak dikenal tidak mencatat', () => {
    const p0 = ch1Done();
    const a = recordChallenge(p0, 'c1', 2, 100);
    expect(a.improved).toBe(true); expect(a.progress.challenges!.c1).toEqual({ stars: 2, best: 100 });
    const b = recordChallenge(a.progress, 'c1', 1, 80);
    expect(b.improved).toBe(false); expect(b.progress.challenges!.c1).toEqual({ stars: 2, best: 80 });
    expect(recordChallenge(a.progress, 'c1', 3, 120).progress.challenges!.c1).toEqual({ stars: 3, best: 100 });
    expect(recordChallenge(p0, 'zzz', 3, 1).progress).toBe(p0);
    expect(recordChallenge(p0, 'c1', 0 as never, 1).progress).toBe(p0);
    expect(a.progress.levels).toEqual(p0.levels); expect(p0.challenges).toBeUndefined();
  });
  it('ProgressStore menyimpan dan membaca ulang; penyimpanan rusak tidak melempar', () => {
    const mem = new Map<string, string>();
    const kv = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const s = new ProgressStore(kv as never);
    expect(s.challengeWin('c1', 3, 77)).toBe(true); expect(s.challengeWin('c1', 2, 70)).toBe(false);
    expect(new ProgressStore(kv as never).get().challenges).toEqual({ c1: { stars: 3, best: 70 } });
    expect(JSON.parse(mem.get(PROGRESS_KEY)!).v).toBe(1);
    expect(() => new ProgressStore(null).challengeWin('c1', 1, 5)).not.toThrow();
  });
});

describe('Challenge: balance dengan bot', () => {
  it('bot seimbang menang ≥ 4 dari 6 seed di tiap tantangan yang dirancang bisa dimenangkan; bot idle selalu kalah', () => {
    for (const c of CHALLENGES) {
      const l = challengeLevel(c), st = stageOf(l), map = mapFor(l);
      if (c.botWinnable) {
        const wins = [1, 2, 3, 4, 5, 6].filter((seed) => playBot(seed, { strategy: 'balanced', map, fx: st.env.fx, envId: st.env.id }).status === 'won').length;
        expect(wins, `${c.id} menang ${wins}/6`).toBeGreaterThanOrEqual(4);
      }
      for (const seed of [1, 2, 3]) expect(playBot(seed, { strategy: 'idle', map, fx: st.env.fx, envId: st.env.id }).status, `${c.id} idle`).toBe('lost');
    }
  }, 240_000);
});
