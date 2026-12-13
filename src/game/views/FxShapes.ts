import type Phaser from 'phaser';
import { FX_SHAPE_SLOTS } from '../systems/motion';

export type ShapeKind = 'blast' | 'root' | 'slash' | 'mist' | 'bolt';

interface Slot {
  img: Phaser.GameObjects.Image;
  kind: ShapeKind | null; t: number; max: number; size: number; x: number; y: number; flip: number;
  /** Titik poligon petir (hanya kind 'bolt'), koordinat layar. */
  pts: number[];
}

const TEX: Record<Exclude<ShapeKind, 'bolt'>, string> = { blast: 'fx:blast', root: 'fx:root', slash: 'fx:slash', mist: 'fx:mistpuff' };
const LIFE: Record<ShapeKind, number> = { blast: 420, root: 600, slash: 260, mist: 800, bolt: 190 };

/**
 * Stage 09-V5: efek berbentuk bergaya kartun (ledakan Nangka, akar Jerat, tebasan Luti'o, kabut Melati, petir Pandan).
 * Kolam tetap FX_SHAPE_SLOTS slot (diambil dari anggaran partikel `burst`, bukan tambahan); permintaan berlebih dibuang.
 * Hanya tampilan: tidak membaca atau mengubah simulasi. Reduced motion → tidak ada efek berbentuk sama sekali (sama dengan cincin & partikel).
 */
export class FxShapes {
  private slots: Slot[] = [];
  private g: Phaser.GameObjects.Graphics;
  constructor(scene: Phaser.Scene, readonly size: number = FX_SHAPE_SLOTS) {
    this.g = scene.add.graphics().setDepth(43);
    for (let i = 0; i < size; i++) this.slots.push({ img: scene.add.image(0, 0, 'fx:blast').setDepth(41).setVisible(false), kind: null, t: 0, max: 1, size: 1, x: 0, y: 0, flip: 1, pts: [] });
  }

  get active(): number { return this.slots.reduce((n, s) => n + (s.kind ? 1 : 0), 0); }

  private take(): Slot | undefined { return this.slots.find((s) => s.kind === null); }

  /** Munculkan efek `kind` di (x,y). `size` = lebar tampil (px). Mengembalikan false bila tidak ada slot kosong atau reduced motion. */
  spawn(kind: Exclude<ShapeKind, 'bolt'>, x: number, y: number, size: number, reduced: boolean, o: { tint?: number; flip?: boolean } = {}): boolean {
    if (reduced) return false;
    const s = this.take(); if (!s) return false;
    s.kind = kind; s.t = 0; s.max = LIFE[kind]; s.size = size; s.x = x; s.y = y; s.flip = o.flip ? -1 : 1;
    s.img.setTexture(TEX[kind]); s.img.clearTint(); if (o.tint !== undefined) s.img.setTint(o.tint);
    s.img.setPosition(x, y).setVisible(true).setAlpha(1);
    this.apply(s, 0);
    return true;
  }

  /** Petir bergerigi dari (x0,y0) ke (x1,y1). Titik tengah diacak sekali (tidak berkedip tiap frame). */
  bolt(x0: number, y0: number, x1: number, y1: number, reduced: boolean): boolean {
    if (reduced) return false;
    const s = this.take(); if (!s) return false;
    s.kind = 'bolt'; s.t = 0; s.max = LIFE.bolt; s.img.setVisible(false);
    const n = 6, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, amp = Math.min(14, len * 0.12);
    s.pts = [x0, y0];
    for (let i = 1; i < n; i++) { const k = i / n, j = (Math.random() - 0.5) * 2 * amp; s.pts.push(x0 + dx * k + nx * j, y0 + dy * k + ny * j); }
    s.pts.push(x1, y1);
    return true;
  }

  private apply(s: Slot, k: number): void {
    const img = s.img, w = s.size;
    switch (s.kind) {
      case 'blast': { const sc = (w / 128) * (0.45 + 0.75 * Math.sqrt(k)); img.setScale(sc).setAlpha(1 - k * k).setRotation(k * 0.6); break; }
      case 'root': { // naik cepat dari tanah lalu tertahan dan memudar; titik pijak di dasar tekstur
        const rise = Math.min(1, k / 0.35), sc = w / 48;
        img.setOrigin(0.5, 0.95).setScale(sc * (0.8 + 0.2 * rise), sc * rise * 1.05).setAlpha(k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1); break;
      }
      case 'slash': img.setScale((w / 96) * s.flip * (0.7 + 0.5 * k), w / 96 * (0.7 + 0.5 * k)).setAlpha(1 - k * k).setRotation(-0.15 + k * 0.3); break;
      case 'mist': img.setScale((w / 64) * (0.7 + 0.8 * k)).setAlpha(0.85 * (1 - k)).setPosition(s.x - k * w * 0.15, s.y - k * w * 0.12); break;
      default: break;
    }
  }

  update(dtMs: number, frozen: boolean): void {
    this.g.clear();
    for (const s of this.slots) {
      if (!s.kind) continue;
      if (!frozen) s.t += dtMs;
      const k = Math.min(1, s.t / s.max);
      if (k >= 1) { if (s.kind !== 'bolt') s.img.setVisible(false); s.kind = null; continue; }
      if (s.kind === 'bolt') {
        const a = 1 - k, flick = 0.65 + 0.35 * Math.sin(s.t / 18);
        for (const [w, col, al] of [[9, 0xfff04a, 0.28], [5, 0xffe94a, 0.75], [2.2, 0xffffff, 1]] as const) {
          this.g.lineStyle(w, col, al * a * flick).beginPath().moveTo(s.pts[0]!, s.pts[1]!);
          for (let i = 2; i < s.pts.length; i += 2) this.g.lineTo(s.pts[i]!, s.pts[i + 1]!);
          this.g.strokePath();
        }
      } else { s.img.setOrigin(s.kind === 'root' ? 0.5 : 0.5, s.kind === 'root' ? 0.95 : 0.5); this.apply(s, k); }
    }
  }

  clear(): void { for (const s of this.slots) { s.kind = null; s.img.setVisible(false); } this.g.clear(); }
  destroy(): void { for (const s of this.slots) s.img.destroy(); this.slots = []; this.g.destroy(); }
}
