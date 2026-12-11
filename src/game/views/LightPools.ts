import type Phaser from 'phaser';
import { PLANT_TAGS } from '../data/envEffects';
import type { Simulation } from '../sim/Simulation';
import type { BoardLayout } from '../systems/layout';
import { cellCenter } from '../systems/layout';
import type { MotionPolicy } from '../systems/motion';

const MAX_POOLS = 12;

/** Lingkaran cahaya lembut di bawah tanaman bertag `light` (malam & kabut). Dekorasi; maksimal 12 objek. */
export class LightPools {
  private imgs: Phaser.GameObjects.Image[] = [];
  constructor(private scene: Phaser.Scene, private l: BoardLayout, private enabled: boolean) {}
  get count(): number { return this.imgs.length; }

  update(sim: Simulation, now: number, policy: MotionPolicy): void {
    if (!this.enabled) return;
    let n = 0;
    for (const p of sim.plants.values()) {
      if (p.life !== 'alive' || !PLANT_TAGS[p.plant].includes('light')) continue;
      if (n >= MAX_POOLS) break;
      let img: Phaser.GameObjects.Image;
      const have = this.imgs[n];
      if (have) img = have; else { img = this.scene.add.image(0, 0, 'fx:glow').setDepth(9.5).setBlendMode(1); this.imgs.push(img); }
      const c = cellCenter(this.l, p.row, p.col);
      const pulse = policy.pulse ? 1 + 0.06 * Math.sin(now / 520 + p.id) : 1;
      img.setVisible(true).setPosition(c.x, c.y).setScale((this.l.cw * 3.2 / 32) * pulse).setAlpha(0.32).setTint(0xfff1a0);
      n++;
    }
    for (let i = n; i < this.imgs.length; i++) this.imgs[i]!.setVisible(false);
  }
  destroy(): void { this.imgs.forEach((i) => i.destroy()); this.imgs = []; }
}
