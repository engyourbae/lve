import { describe, it, expect } from 'vitest';
import { Simulation } from '../src/game/sim/Simulation';
import { ZOMBIE_COMBAT } from '../src/game/data/combat';
import { ZOMBIES, type ZombieId } from '../src/game/data/zombies';

const mk = (zid: ZombieId) => new Simulation({ seed: 1, map: { id: 't', name: 't', loadout: ['barabiji', 'pakuperisai'], startSun: 9999, skySun: false,
  waves: [{ at: 40, spawns: [{ zid, count: 1, gap: 0, row: 2 }] }] } });
const run = (s: Simulation, sec: number) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); };
const first = (s: Simulation) => [...s.zombies.values()][0]!;
const spawn = (zid: ZombieId) => { const s = mk(zid); run(s, 40.1); return s; };

describe('zombie', () => {
  it('12 data tempur dengan sfx unik', () => {
    expect(ZOMBIE_COMBAT.map((z) => z.id)).toEqual(ZOMBIES.map((z) => z.id));
    expect(new Set(ZOMBIE_COMBAT.map((z) => z.sfx)).size).toBe(12);
  });
  it.each(ZOMBIES.map((z) => z.id))('%s bisa dikalahkan tanaman lalu dibersihkan', (zid) => {
    const s = mk(zid);
    let by = '';
    s.on((e) => { if (e.type === 'zombie-defeated' && e.zid === zid) by = e.by; });
    for (let c = 0; c < 4; c++) { expect(s.place('barabiji', 2, c).ok).toBe(true); run(s, 9); }
    // Roni pindah lajur: siapkan penembak di lajur sebelahnya juga
    if (zid === 'roni') for (const r of [1, 3]) for (let c = 0; c < 2; c++) { s.place('barabiji', r, c); run(s, 9); }
    run(s, 200);
    expect(by).toBe('projectile');
    expect([...s.zombies.values()].every((z) => z.life === 'dying')).toBe(true);
    expect(s.status).toBe('won');
  });
  it.each(['budi', 'tono'] as const)('%s menahan tembakan dengan pelindung', (zid) => {
    const s = spawn(zid); const z = first(s); z.x = 8; s.place('barabiji', 2, 0);
    const before = z.guardHp!; run(s, 5);
    expect(z.guardHp!).toBeLessThan(before); expect(z.hp).toBe(z.maxHp);
  });
  it('siti memanggil maksimal 2', () => { const s = spawn('siti'); first(s).x = 8; run(s, 30); expect(s.zombies.size).toBe(3); });
  it('roni pindah lajur sekali', () => { const s = spawn('roni'); first(s).x = 5.9; run(s, 1); expect(first(s).row).not.toBe(2); });
  it('dedi melewati satu tanaman', () => { const s = spawn('dedi'); s.place('pakuperisai', 2, 5); first(s).x = 6.1; run(s, 4); expect(first(s).x).toBeLessThan(5); });
  it.each(['agus', 'boskampung'] as const)('%s merusak tanaman', (zid) => {
    const s = spawn(zid); s.place('pakuperisai', 2, 4); first(s).x = zid === 'agus' ? 7 : 5.5; run(s, 9);
    const p = [...s.plants.values()][0]!; expect(p.hp).toBeLessThan(p.maxHp);
  });
  it('bang jago mengamuk di bawah setengah HP', () => {
    const s = spawn('bangjago'); const z = first(s); z.x = 8; run(s, 1); const a = 8 - z.x; z.hp = 100; const x = z.x; run(s, 1);
    expect(x - z.x).toBeGreaterThan(a * 1.4);
  });
  it('aura pak RT mempercepat rekan', () => {
    const s = spawn('pakrt'); const rt = first(s); rt.x = 8;
    s.zombies.set(999, { ...rt, id: 999, zid: 'abdul', x: 8 }); run(s, 1);
    expect(8 - s.zombies.get(999)!.x).toBeGreaterThan(0.27);
  });
});
