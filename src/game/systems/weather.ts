import Phaser from 'phaser';
import type { WeatherKind } from '../data/stages';
import type { BoardLayout } from './layout';

interface Particle { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; s: number; a: number }

/** Cuaca visual berbasis pool tetap (tanpa alokasi per frame). */
export class WeatherSystem {
  private ps: Particle[] = [];
  private layout: BoardLayout;
  private t = 0;
  constructor(private scene: Phaser.Scene, private kind: WeatherKind, layout: BoardLayout) {
    this.layout = layout;
    this.build();
  }

  private build(): void {
    const { width: W, height: H, cell } = this.layout;
    const add = (key: string, n: number, init: (i: number) => Omit<Particle, 'img'>, depth: number, alpha = 1) => {
      for (let i = 0; i < n; i++) { const o = init(i); const img = this.scene.add.image(o.x, o.y, key).setDepth(depth).setAlpha(alpha); this.ps.push({ ...o, img }); }
    };
    const r = Math.random;
    if (this.kind === 'rain') add('fx:rain', Math.min(90, Math.round(W * H / 9000)), () => ({ x: r() * W, y: r() * H, vx: -0.12, vy: 0.9 + r() * 0.4, s: 1, a: 0.7 }), 9, 0.7);
    if (this.kind === 'fireflies') add('fx:glow', 16, () => ({ x: r() * W, y: this.layout.y0 + r() * this.layout.boardH, vx: (r() - 0.5) * 0.02, vy: (r() - 0.5) * 0.02, s: 0.6 + r() * 0.6, a: r() * 6 }), 9);
    if (this.kind === 'mist') add('fx:mist', 6, (i) => ({ x: (i / 6) * W, y: this.layout.y0 + (i % 3) * this.layout.boardH * 0.38, vx: 0.012 + (i % 3) * 0.004, vy: 0, s: Math.max(1.5, W / 256), a: 0 }), 8, 0.55);
    if (this.kind === 'wind') add('fx:leaf', 10, () => ({ x: r() * W, y: r() * H * 0.9, vx: 0.05 + r() * 0.05, vy: 0.012 + r() * 0.02, s: 0.8 + r() * 0.6, a: r() * 6 }), 9, 0.85);
    this.ps.forEach((p) => { p.img.setScale(p.s * (this.kind === 'fireflies' ? cell / 24 : 1)); });
  }

  /** Posisi awal sudah acak; update menggerakkan saat gerak diizinkan. */
  update(dt: number, moving: boolean): void {
    if (!moving) return;
    this.t += dt;
    const { width: W, height: H } = this.layout;
    for (const p of this.ps) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (this.kind === 'fireflies') { p.img.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(this.t / 700 + p.a))); p.x += Math.sin(this.t / 900 + p.a) * 0.03 * dt; }
      if (this.kind === 'wind') { p.y += Math.sin(this.t / 600 + p.a) * 0.02 * dt; }
      if (p.x > W + 40) p.x = -40; if (p.x < -40) p.x = W + 40;
      if (p.y > H + 30) p.y = -30; if (p.y < -30) p.y = H + 30;
      p.img.setPosition(p.x, p.y);
    }
  }

  destroy(): void { this.ps.forEach((p) => p.img.destroy()); this.ps = []; }
}
