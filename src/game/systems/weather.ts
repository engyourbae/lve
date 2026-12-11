import type Phaser from 'phaser';
import type { WeatherKind } from '../data/stages';
import type { BoardLayout } from './layout';
import { PARTICLE_BUDGET, type MotionPolicy } from './motion';

interface Particle { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; s: number; a: number; layer: 0 | 1; base: number }

export interface WeatherCounts { rain: number; mist: number; fireflies: number; leaves: number; embers: number }
/** Jumlah objek cuaca per jenis (murni; dipakai tes anggaran partikel). */
export function weatherCounts(kind: WeatherKind, leaves: boolean, W: number, H: number): number {
  const c = counts(kind, leaves, W, H);
  return c.rain + c.mist + c.fireflies + c.leaves + c.embers;
}
function counts(kind: WeatherKind, leaves: boolean, W: number, H: number): WeatherCounts {
  const cap = PARTICLE_BUDGET.weather;
  const z: WeatherCounts = { rain: 0, mist: 0, fireflies: 0, leaves: 0, embers: 0 };
  if (kind === 'rain') z.rain = Math.min(cap - 2, Math.max(24, Math.round((W * H) / 6500)));
  if (kind === 'mist') z.mist = 8;
  if (kind === 'fireflies') z.fireflies = 18;
  if (kind === 'wind' || kind === 'none') z.leaves = leaves ? 10 : 0;
  if (kind === 'embers') z.embers = 26;
  return z;
}

/**
 * Cuaca visual berbasis pool tetap (tanpa alokasi per frame). Seluruh objek ≤ PARTICLE_BUDGET.weather.
 * Hujan bertingkat (lapis belakang kecil-lambat, lapis depan besar-cepat), kabut mengalir berlapis,
 * daun jatuh berayun, kunang-kunang berkedip, bara naik di arena bos. Reduced motion: partikel disembunyikan; kabut tinggal selubung diam.
 */
export class WeatherSystem {
  private ps: Particle[] = [];
  private t = 0;
  constructor(private scene: Phaser.Scene, private kind: WeatherKind, private layout: BoardLayout, leaves = false) {
    this.build(leaves);
  }

  get count(): number { return this.ps.length; }
  /** Partikel (selain selubung kabut) yang sedang terlihat — untuk bukti reduced motion di e2e. */
  visibleParticles(): number { return this.kind === 'mist' ? 0 : this.ps.reduce((n, p) => n + (p.img.visible ? 1 : 0), 0); }

  private build(leaves: boolean): void {
    const { width: W, height: H, cell } = this.layout;
    const c = counts(this.kind, leaves, W, H);
    const r = Math.random;
    const add = (key: string, n: number, init: (i: number) => Omit<Particle, 'img' | 'base'>, depth: number, alpha: number, scale: (p: Omit<Particle, 'img' | 'base'>) => number, tint?: number) => {
      for (let i = 0; i < n; i++) {
        const o = init(i); const base = scale(o);
        const img = this.scene.add.image(o.x, o.y, key).setDepth(depth + o.layer * 0.1).setAlpha(alpha * (o.layer === 0 ? 0.55 : 1)).setScale(base);
        if (tint !== undefined) img.setTint(tint);
        this.ps.push({ ...o, img, base });
      }
    };
    const nrain = c.rain;
    // hujan: separuh lapis belakang (layer 0), separuh depan (layer 1)
    add('fx:rain', nrain, (i) => { const layer = (i % 2) as 0 | 1; return { x: r() * W, y: r() * H, vx: layer ? -0.16 : -0.08, vy: layer ? 1.15 + r() * 0.35 : 0.65 + r() * 0.2, s: 1, a: 0, layer }; }, 9, 0.75, (p) => (p.layer ? Math.max(1, cell / 48) * 1.15 : Math.max(0.6, cell / 48) * 0.7));
    add('fx:mist', c.mist, (i) => ({ x: (i / Math.max(1, c.mist)) * W, y: this.layout.y0 + (i % 4) * this.layout.boardH * 0.28, vx: (0.008 + (i % 3) * 0.004) * (i % 2 ? 1 : -1), vy: 0, s: 1, a: 0, layer: (i % 2) as 0 | 1 }), 8, 0.5, () => Math.max(1.6, W / 220));
    add('fx:glow', c.fireflies, () => ({ x: r() * W, y: this.layout.y0 + r() * this.layout.boardH, vx: (r() - 0.5) * 0.02, vy: (r() - 0.5) * 0.02, s: 1, a: r() * 6, layer: 1 }), 9, 1, () => (0.5 + r() * 0.6) * (cell / 24));
    add('fx:leaf', c.leaves, () => ({ x: r() * W, y: r() * H * 0.6, vx: 0.04 + r() * 0.05, vy: 0.03 + r() * 0.03, s: 1, a: r() * 6, layer: 1 }), 9, 0.9, () => (0.8 + r() * 0.7) * Math.max(1, cell / 40));
    add('fx:glow', c.embers, () => ({ x: r() * W, y: this.layout.y0 + r() * this.layout.boardH, vx: (r() - 0.5) * 0.03, vy: -(0.03 + r() * 0.05), s: 1, a: r() * 6, layer: 1 }), 9, 0.8, () => (0.3 + r() * 0.4) * (cell / 24), 0xff8a3d);
  }

  /** `policy.ambientMotion=false` → gerak berhenti dan partikel disembunyikan (kabut tinggal selubung diam). */
  update(dt: number, policy: MotionPolicy, paused: boolean): void {
    const calm = !policy.ambientMotion;
    for (const p of this.ps) {
      const veil = this.kind === 'mist';
      p.img.setVisible(veil || !calm);
    }
    if (calm || paused) return;
    this.t += dt;
    const { width: W, height: H } = this.layout;
    for (const p of this.ps) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (this.kind === 'fireflies') { p.img.setAlpha(0.3 + 0.7 * Math.abs(Math.sin(this.t / 700 + p.a))); p.x += Math.sin(this.t / 900 + p.a) * 0.03 * dt; }
      else if (this.kind === 'embers') { p.x += Math.sin(this.t / 500 + p.a) * 0.025 * dt; p.img.setAlpha(0.35 + 0.5 * Math.abs(Math.sin(this.t / 400 + p.a))); }
      else if (this.kind === 'wind' || this.kind === 'none') { p.x += Math.sin(this.t / 650 + p.a) * 0.045 * dt; p.img.setScale(p.base, p.base * (0.55 + 0.45 * Math.abs(Math.sin(this.t / 330 + p.a)))); }
      if (p.x > W + 40) p.x = -40; if (p.x < -40) p.x = W + 40;
      if (p.y > H + 30) { p.y = -30; if (this.kind === 'rain') p.x = Math.random() * W; }
      if (p.y < this.layout.y0 - 20 && this.kind === 'embers') { p.y = this.layout.y0 + this.layout.boardH; p.x = Math.random() * W; }
      p.img.setPosition(p.x, p.y);
    }
  }

  destroy(): void { this.ps.forEach((p) => p.img.destroy()); this.ps = []; }
}
