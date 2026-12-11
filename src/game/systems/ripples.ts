import type Phaser from 'phaser';
import { PARTICLE_BUDGET, type MotionPolicy } from './motion';
import { cellRect, type BoardLayout } from './layout';

interface Ripple { img: Phaser.GameObjects.Image; t: number; max: number }

/** Riak air saat hujan menimpa tanah (kolam tetap ≤ PARTICLE_BUDGET.ripples). Muncul di genangan lebih sering. */
export class RippleSystem {
  private rs: Ripple[] = [];
  private next = 0;
  constructor(scene: Phaser.Scene, private layout: BoardLayout, private puddles: readonly (readonly [number, number])[], private active: boolean) {
    if (!active) return;
    for (let i = 0; i < PARTICLE_BUDGET.ripples; i++) this.rs.push({ img: scene.add.image(0, 0, 'fx:ripple').setDepth(2).setVisible(false), t: 0, max: 0 });
  }
  get count(): number { return this.rs.length; }
  visibleCount(): number { return this.rs.reduce((n, r) => n + (r.img.visible ? 1 : 0), 0); }

  update(dt: number, policy: MotionPolicy, paused: boolean): void {
    if (!this.active) return;
    if (!policy.particles) { for (const r of this.rs) { r.t = 0; r.img.setVisible(false); } return; }
    if (paused) return;
    this.next -= dt;
    const l = this.layout;
    if (this.next <= 0) {
      this.next = 120 + Math.random() * 140;
      const r = this.rs.find((q) => q.t <= 0);
      if (r) {
        let x: number, y: number;
        if (this.puddles.length && Math.random() < 0.7) {
          const [row, col] = this.puddles[Math.floor(Math.random() * this.puddles.length)]!;
          const rc = cellRect(l, row, col); x = rc.x + rc.w * (0.25 + Math.random() * 0.5); y = rc.y + rc.h * (0.6 + Math.random() * 0.3);
        } else { x = l.x0 + Math.random() * l.boardW; y = l.y0 + Math.random() * l.boardH; }
        r.max = r.t = 650; r.img.setPosition(x, y).setVisible(true);
      }
    }
    for (const r of this.rs) {
      if (r.t <= 0) continue;
      r.t -= dt;
      if (r.t <= 0) { r.img.setVisible(false); continue; }
      const k = 1 - r.t / r.max;
      r.img.setScale((0.25 + k * 0.9) * (l.cell / 52)).setAlpha(0.7 * (1 - k));
    }
  }
  destroy(): void { this.rs.forEach((r) => r.img.destroy()); this.rs = []; }
}
