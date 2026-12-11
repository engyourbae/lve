import type Phaser from 'phaser';
import { PARTICLE_BUDGET } from './motion';

interface P { img: Phaser.GameObjects.Image; life: number; max: number; vx: number; vy: number; s0: number; s1: number; a0: number }

export interface BurstOpts { tint: number; count: number; speed: number; size: number; life?: number; gravity?: number }

/** Pool partikel berukuran tetap (tanpa alokasi per frame, batas keras). Hanya visual → boleh pakai Math.random. */
export class FxPool {
  private ps: P[] = [];
  private gravity = 0;
  constructor(scene: Phaser.Scene, readonly size: number = PARTICLE_BUDGET.burst) {
    for (let i = 0; i < size; i++) {
      const img = scene.add.image(0, 0, 'fx:puff').setDepth(40).setVisible(false);
      this.ps.push({ img, life: 0, max: 1, vx: 0, vy: 0, s0: 1, s1: 0, a0: 1 });
    }
  }

  get active(): number { return this.ps.reduce((n, p) => n + (p.life > 0 ? 1 : 0), 0); }

  burst(x: number, y: number, o: BurstOpts, reduced: boolean): void {
    if (reduced) return; // reduced motion: tidak ada partikel sama sekali (Stage 06)
    const n = o.count;
    let made = 0;
    for (const p of this.ps) {
      if (made >= n) break;
      if (p.life > 0) continue;
      const a = Math.random() * Math.PI * 2, sp = o.speed * (0.4 + Math.random() * 0.6);
      p.life = p.max = o.life ?? 520; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - o.speed * 0.25;
      p.s0 = o.size / 48; p.s1 = p.s0 * 0.25; p.a0 = 0.95;
      this.gravity = o.gravity ?? 0;
      p.img.setPosition(x, y).setTint(o.tint).setScale(p.s0).setAlpha(p.a0).setVisible(true);
      made++;
    }
  }

  update(dt: number): void {
    for (const p of this.ps) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.img.setVisible(false); continue; }
      const k = 1 - p.life / p.max;
      p.img.x += p.vx * dt / 1000; p.img.y += p.vy * dt / 1000 + this.gravity * dt / 1000 * k;
      p.img.setScale(p.s0 + (p.s1 - p.s0) * k).setAlpha(p.a0 * (1 - k));
    }
  }

  clear(): void { for (const p of this.ps) { p.life = 0; p.img.setVisible(false); } }
  destroy(): void { for (const p of this.ps) p.img.destroy(); this.ps = []; }
}
