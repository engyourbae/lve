import { describe, it, expect } from 'vitest';
import { playBot } from './bot';

describe('ronde penuh peta uji (bot memakai API perintah publik)', () => {
  it('pemain yang aktif menang di berbagai seed; tanpa menanam pasti kalah (loop menang/kalah nyata)', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const win = playBot(seed, { strategy: 'balanced' });
      expect(win.status, `seed ${seed}`).toBe('won');
      expect(win.stats.zombiesDefeated).toBeGreaterThanOrEqual(35); // Siti bisa memanggil tambahan
      const lose = playBot(seed, { strategy: 'idle' });
      expect(lose.status, `seed ${seed}`).toBe('lost');
    }
  });
  it('tidak ada kebocoran entitas setelah menang: proyektil/Sun terbatas', () => {
    const r = playBot(3, { strategy: 'balanced' });
    expect(r.sim.projectiles.size).toBeLessThan(40);
    expect(r.sim.suns.size).toBeLessThan(40);
  });
});
