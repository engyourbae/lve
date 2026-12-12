import { PLANT_COMBAT_BY_ID } from '../data/combat';
import Phaser from 'phaser';
import { PLANT_BY_ID } from '../data/plants';
import { ZOMBIE_BY_ID } from '../data/zombies';
import { SIM } from '../data/combat';
import { Actor } from '../entities/Actor';
import type { Simulation } from '../sim/Simulation';
import type { EntityId, GameEvent } from '../sim/types';
import { cellCenter, cellRect, type BoardLayout } from '../systems/layout';
import type { FxPool } from '../systems/fxPool';
import { ZombieFx } from './ZombieFx';
import { ZOMBIE_COMBAT_BY_ID } from '../data/combat';

interface Flying { img: Phaser.GameObjects.Image; t: number; x0: number; y0: number; s0: number }
export interface ViewFlags { reduced: boolean }

const FLY_MS = 380;
const MAX_FLYING = 12;
const hpColor = (r: number): number => (r > 0.6 ? 0x7ee081 : r > 0.3 ? 0xffd24a : 0xff5a5a);

/**
 * Lapisan tampilan simulasi: memetakan entitas Simulation → objek Phaser (aktor, proyektil, Sun, gerobak, bar HP).
 * Tidak memuat aturan permainan; hanya membaca keadaan sim dan bereaksi pada GameEvent.
 */
const PLANT_TINT: Record<string, number> = { akarjerat: 0x7fbf5a, petirpandan: 0xffe94a, meriamnangka: 0xb9b84a, kabutmelati: 0xb48be0, lutio: 0x2fd3c0 };

export class WorldView {
  private plants = new Map<EntityId, Actor>();
  /** Aura Luti'o (satu per Luti'o): tampilan saja, tidak memengaruhi simulasi. */
  private auras = new Map<EntityId, Phaser.GameObjects.Image>();
  private zombies = new Map<EntityId, Actor>();
  private projectiles = new Map<EntityId, Phaser.GameObjects.Image>();
  private suns = new Map<EntityId, Phaser.GameObjects.Image>();
  private guards: Phaser.GameObjects.Image[] = [];
  private danger: Phaser.GameObjects.Image[] = [];
  private laneGlow?: Phaser.GameObjects.Graphics;
  private splashAt = new Map<EntityId, number>();
  private trailAt = new Map<number, number>();
  private flying: Flying[] = [];
  private bars: Phaser.GameObjects.Graphics;
  private marks?: Phaser.GameObjects.Graphics;
  private layout!: BoardLayout;
  private sim!: Simulation;
  private zfx: ZombieFx;
  private stones: { img: Phaser.GameObjects.Image; t: number; x0: number; y0: number; x1: number; y1: number }[] = [];

  constructor(private scene: Phaser.Scene, private fx: FxPool) {
    this.bars = scene.add.graphics().setDepth(35);
    this.laneGlow = scene.add.graphics().setDepth(4);
    this.zfx = new ZombieFx(scene, fx);
  }

  /** Untuk QA (`?qa=…`): kotak tampil tiap tanaman/zombie hidup (piksel layar) + ukuran ruang tampil. */
  displayBoxes(): { kind: string; id: string; row: number; x0: number; y0: number; x1: number; y1: number }[] {
    const out: { kind: string; id: string; row: number; x0: number; y0: number; x1: number; y1: number }[] = [];
    for (const p of this.sim.plants.values()) { const a = this.plants.get(p.id); if (a) out.push({ kind: 'plant', id: p.plant, row: p.row, ...a.figureBox() }); }
    for (const z of this.sim.zombies.values()) { const a = this.zombies.get(z.id); if (a) out.push({ kind: 'zombie', id: z.zid, row: z.row, ...a.figureBox() }); }
    return out;
  }

  get counts(): { plants: number; zombies: number; projectiles: number; suns: number; flying: number } {
    return { plants: this.plants.size, zombies: this.zombies.size, projectiles: this.projectiles.size, suns: this.suns.size, flying: this.flying.length };
  }

  /** Posisi gerobak pengaman saat siaga: di teras, tepat di kiri petak pertama. */
  private cartHome(): number { const l = this.layout; return l.x0 - Math.min(l.cw * 0.62, l.houseW * 0.3); }

  /** Ruang dari titik pijak baris teratas sampai bawah HUD. */
  private headroom(): number { return this.foot(0) - this.layout.hudTop - 2; }
  private foot(row: number): number { const rc = cellRect(this.layout, row, 0); return rc.y + rc.h * 0.94; }

  /** Bangun ulang semua tampilan dari keadaan simulasi (awal, resize, restart). */
  reset(sim: Simulation, layout: BoardLayout, now: number): void {
    this.destroyViews();
    this.sim = sim; this.layout = layout;
    const l = layout;
    for (let r = 0; r < SIM.rows; r++) {
      const g = this.scene.add.image(this.cartHome(), this.foot(r), 'fx:cart').setOrigin(0.5, 0.92).setDepth(10 + r + 0.4);
      const cwid = Math.min(l.cw * 0.92, l.cell * 1.1, l.houseW * 0.5); g.setDisplaySize(cwid, cwid * (72 / 112));
      this.guards.push(g);
      const d = this.scene.add.image(l.x0 + l.cell * 0.28, this.foot(r) - l.cell * 0.62, 'fx:danger').setDepth(36).setVisible(false);
      d.setDisplaySize(l.cell * 0.34, l.cell * 0.34);
      this.danger.push(d);
    }
    for (const p of sim.plants.values()) this.addPlant(p.id, p.plant, p.row, p.col, now, p.life === 'dying');
    for (const z of sim.zombies.values()) this.addZombie(z.id, z.zid, z.row, now, z.life === 'dying');
    for (const s of sim.suns.values()) this.addSun(s.id);
  }

  private addPlant(id: EntityId, plant: string, row: number, col: number, now: number, dying = false): void {
    const d = PLANT_BY_ID.get(plant as never)!;
    const l = this.layout;
    const a = new Actor(this.scene, { kind: 'plant', id: plant, anim: d.anim, hitbox: d.hitbox }, now);
    const c = cellCenter(l, row, col);
    a.place(c.x, this.foot(row), l.cell * 1.3 * (plant === 'lutio' ? 1.1 : 1), this.headroom());
    a.setDepth(10 + row);
    if (dying) a.play('die', now);
    this.plants.set(id, a);
  }

  private addZombie(id: EntityId, zid: string, row: number, now: number, dying = false): void {
    const d = ZOMBIE_BY_ID.get(zid as never)!;
    const l = this.layout;
    const z = this.sim.zombies.get(id);
    const a = new Actor(this.scene, { kind: 'zombie', id: zid, anim: d.anim, hitbox: d.hitbox, walkPeriod: d.walkPeriod }, now);
    a.place(l.x0 + (z?.x ?? SIM.spawnX) * l.cw, this.foot(row), l.cell * 1.25 * d.displayScale, this.headroom());
    a.setDepth(10 + row + 0.2);
    if (dying) a.play('die', now);
    this.zombies.set(id, a);
  }

  private addSun(id: EntityId): void {
    const img = this.scene.add.image(-99, -99, 'fx:sun').setDepth(30);
    img.setDisplaySize(this.layout.cell * 0.78, this.layout.cell * 0.78);
    this.suns.set(id, img);
  }

  /** Reaksi visual terhadap peristiwa simulasi. */
  handle(e: GameEvent, now: number, f: ViewFlags): void {
    const l = this.layout;
    switch (e.type) {
      case 'plant-placed': {
        this.addPlant(e.id, e.plant, e.row, e.col, now);
        this.plants.get(e.id)?.play('grow', now);
        const c = cellCenter(l, e.row, e.col);
        this.fx.burst(c.x, this.foot(e.row), { tint: 0xc9a063, count: 8, speed: l.cell * 1.1, size: l.cell * 0.28, life: 420 }, f.reduced);
        break;
      }
      case 'plant-removed': {
        const a = this.plants.get(e.id); this.plants.delete(e.id); this.dropAura(e.id);
        if (a) { this.fx.burst(a.px, a.py, { tint: 0xc9a063, count: 10, speed: l.cell * 1.2, size: l.cell * 0.3, life: 450 }, f.reduced); a.destroy(); }
        break;
      }
      case 'plant-damaged': this.plants.get(e.id)?.play('hurt', now); break;
      case 'plant-died': {
        this.dropAura(e.id);
        const a = this.plants.get(e.id);
        if (a) { a.play('die', now); this.fx.burst(a.px, a.py - l.cell * 0.4, { tint: 0x9bbf6a, count: 10, speed: l.cell * 1.3, size: l.cell * 0.3, life: 600 }, f.reduced); }
        break;
      }
      case 'ability': {
        const a = this.plants.get(e.id); if (!a) break;
        a.play('attack', now);
        const ult = e.kind === 'ultimate';
        if (ult) { const au = this.auras.get(e.id); if (au && !f.reduced) this.scene.tweens.add({ targets: au, scale: au.scale * 1.5, alpha: 0, duration: 520, yoyo: true }); }
        const color = ult ? 0xffd24a : e.kind === 'heal' ? 0x6ec6ff : PLANT_TINT[e.plant] ?? 0xffffff;
        if (f.reduced) break;
        const ring = this.scene.add.circle(a.px, a.py - l.cell * 0.4, l.cell * 0.3).setStrokeStyle(ult ? 8 : 4, color).setDepth(40);
        this.scene.tweens.add({ targets: ring, scale: ult ? 12 : e.kind === 'heal' ? 4 : 2, alpha: 0, duration: ult ? 900 : 400, onComplete: () => ring.destroy() });
        break;
      }
      case 'guard-triggered': { // gerobak meluncur: ledakan debu awal + cincin peringatan
        const y = this.foot(e.row);
        this.fx.burst(l.x0, y - l.cell * 0.1, { tint: 0xe2d2a6, count: 10, speed: l.cell * 1.4, size: l.cell * 0.34, life: 520, gravity: l.cell * 0.6 }, f.reduced);
        break;
      }
      case 'sun-spawned': this.addSun(e.id); break;
      case 'sun-collected': {
        const img = this.suns.get(e.id); this.suns.delete(e.id);
        if (!img) break;
        if (this.flying.length >= MAX_FLYING) this.flying.shift()?.img.destroy();
        this.flying.push({ img, t: 0, x0: img.x, y0: img.y, s0: img.scaleX });
        img.setDepth(45);
        break;
      }
      case 'sun-expired': { const img = this.suns.get(e.id); this.suns.delete(e.id); img?.destroy(); break; }
      case 'projectile-fired': {
        const img = this.scene.add.image(l.x0 + e.x * l.cw, this.projY(e.row), 'fx:seed').setDepth(10 + e.row + 0.5);
        img.setDisplaySize(l.cell * 0.5, l.cell * 0.5 * (28 / 48));
        this.projectiles.set(e.id, img);
        const owner = this.plants.get(e.from); owner?.play('attack', now);
        break;
      }
      case 'projectile-hit': case 'projectile-expired': {
        const img = this.projectiles.get(e.id); this.projectiles.delete(e.id); img?.destroy();
        if (e.type === 'projectile-hit') this.fx.burst(l.x0 + e.x * l.cw, this.projY(e.row), { tint: 0xffb347, count: 8, speed: l.cell * 1.3, size: l.cell * 0.3, life: 360 }, f.reduced);
        break;
      }
      case 'zombie-spawned': this.addZombie(e.id, e.zid, e.row, now); break;
      case 'zombie-damaged': if (e.by === 'projectile') this.zombies.get(e.id)?.play('hurt', now); break;
      case 'zombie-bite': {
        const za = this.zombies.get(e.id); za?.play('attack', now);
        const ab = za ? ZOMBIE_COMBAT_BY_ID.get(this.sim.zombies.get(e.id)?.zid as never)?.ability : undefined;
        const target = this.plants.get(e.plant);
        if (za && target && ab?.kind === 'ranged' && !f.reduced && this.stones.length < 6) { // Agus melontarkan batu
          const img = this.scene.add.image(za.px, za.py - l.cell * 0.7, 'fx:puff').setTint(0x8a7a66).setDepth(42).setDisplaySize(l.cell * 0.22, l.cell * 0.22);
          this.stones.push({ img, t: 0, x0: za.px, y0: za.py - l.cell * 0.7, x1: target.px, y1: target.py - l.cell * 0.5 });
        }
        if (za && ab?.kind === 'slam') { // hentakan Bos Kampung
          this.zfx.ring(za.px, za.py, l.cw * 2.6, 0xffd24a, 650); this.zfx.ring(za.px, za.py, l.cw * 1.7, 0xff6a3a, 480);
          this.fx.burst(za.px, za.py, { tint: 0xd8c08a, count: 14, speed: l.cell * 2, size: l.cell * 0.34, life: 600, gravity: l.cell * 2 }, f.reduced);
        }
        break;
      }
      case 'zombie-defeated': {
        const a = this.zombies.get(e.id);
        if (a) { a.play('die', now); this.fx.burst(a.px, a.py - l.cell * 0.45, { tint: e.by === 'guard' ? 0xffd24a : 0xcfe8b0, count: 12, speed: l.cell * 1.5, size: l.cell * 0.36, life: 650 }, f.reduced); }
        break;
      }
      case 'entity-removed': {
        if (e.kind === 'zombie') this.zfx.forget(e.id); else this.dropAura(e.id);
        const m = e.kind === 'zombie' ? this.zombies : this.plants;
        const a = m.get(e.id); m.delete(e.id); a?.destroy();
        break;
      }
      default: break;
    }
  }

  private projY(row: number): number { const rc = cellRect(this.layout, row, 0); return rc.y + rc.h * 0.36; }

  /** Pilih Sun terdekat dari titik (px) dalam radius sentuh yang nyaman; null jika tidak ada. */
  sunAt(px: number, py: number): EntityId | null {
    const l = this.layout;
    const r = Math.max(l.cell * 0.5, SIM.sunPickRadius * l.cell, 26);
    let best: EntityId | null = null, bd = r * r;
    for (const s of this.sim.suns.values()) {
      const dx = l.x0 + s.x * l.cw - px, dy = l.y0 + s.y * l.cell - py, d = dx * dx + dy * dy;
      if (d <= bd) { bd = d; best = s.id; }
    }
    return best;
  }

  /** Sinkronkan posisi/bar tiap frame. `frozen` = jeda/tidak bergerak. */
  sync(now: number, dtMs: number, f: ViewFlags, frozen: boolean): void {
    const l = this.layout, sim = this.sim;
    // Sun
    for (const s of sim.suns.values()) {
      const img = this.suns.get(s.id); if (!img) continue;
      const pulse = f.reduced ? 1 : 1 + 0.06 * Math.sin(now / 240 + s.id);
      const fade = s.age > s.fall + s.life - 2 ? 0.45 + 0.55 * Math.abs(Math.sin(now / 90)) : 1;
      img.setPosition(l.x0 + s.x * l.cw, l.y0 + s.y * l.cell).setScale((l.cell * 0.78 / 96) * pulse).setAlpha(f.reduced ? 1 : fade);
    }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const fl = this.flying[i]!;
      fl.t += frozen ? 0 : dtMs;
      const k = Math.min(1, fl.t / FLY_MS), e = 1 - (1 - k) * (1 - k);
      fl.img.setPosition(fl.x0 + (this.layout.hudTop * 0.6 - fl.x0) * e, fl.y0 + (this.layout.hudTop * 0.55 - fl.y0) * e).setScale(fl.s0 * (1 - 0.6 * e)).setAlpha(1 - 0.3 * e);
      if (k >= 1) { fl.img.destroy(); this.flying.splice(i, 1); }
    }
    // Proyektil
    for (const p of sim.projectiles.values()) this.projectiles.get(p.id)?.setPosition(l.x0 + p.x * l.cw, this.projY(p.row));
    // Tanda lambat & cooldown ultimate
    const m = (this.marks ??= this.scene.add.graphics().setDepth(36));
    m.clear();
    for (const z of sim.zombies.values()) {
      if (z.life === 'alive' && z.slowLeft) m.lineStyle(3, 0x6ec6ff, 0.9).strokeEllipse(l.x0 + z.x * l.cw, this.foot(z.row), l.cell * 0.7, l.cell * 0.18);
    }
    for (const p of sim.plants.values()) {
      const d = PLANT_COMBAT_BY_ID.get(p.plant);
      if (p.life !== 'alive' || d?.kind !== 'strike' || !d.ult) { this.dropAura(p.id); continue; }
      const k = 1 - (p.ultTimer ?? 0) / d.ult.every, c = cellCenter(l, p.row, p.col);
      this.updateAura(p.id, k, now, f.reduced || frozen);
      m.lineStyle(4, k >= 1 ? 0xffd24a : 0x2fd3c0, 1).beginPath();
      m.arc(c.x, c.y, l.cell * 0.46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
    }
    // Zombie
    for (const z of sim.zombies.values()) {
      const a = this.zombies.get(z.id); if (!a) continue;
      if (z.life === 'alive') {
        a.moveX(l.x0 + z.x * l.cw); a.setRest(z.eating !== null || (z.stun ?? 0) > 0 ? 'idle' : 'walk');
        a.chewing = z.eating !== null && (z.stun ?? 0) <= 0;
        a.statusTint = z.slowLeft ? 0xa8d8ff : null; // dingin saat diperlambat (hanya tampilan)
        this.zfx.update(z, a, l, (r) => this.foot(r), now, dtMs, f.reduced);
      }
    }
    this.zfx.draw(m, sim.zombies.values(), (id) => this.zombies.get(id), l, now, f.reduced);
    this.zfx.tick(frozen ? 0 : dtMs, l, frozen);
    for (let i = this.stones.length - 1; i >= 0; i--) {
      const st = this.stones[i]!; st.t += frozen ? 0 : dtMs; const k = Math.min(1, st.t / 320);
      st.img.setPosition(st.x0 + (st.x1 - st.x0) * k, st.y0 + (st.y1 - st.y0) * k - Math.sin(Math.PI * k) * l.cell * 0.5);
      if (k >= 1) { st.img.destroy(); this.stones.splice(i, 1); }
    }
    for (const a of this.plants.values()) a.update(now, f.reduced || frozen);
    for (const a of this.zombies.values()) a.update(now, f.reduced || frozen);
    // Gerobak pengaman: saat meluncur bergoyang naik-turun, meninggalkan jejak debu (dinonaktifkan saat reduced motion)
    for (const g of sim.guards) {
      const img = this.guards[g.row]; if (!img) continue;
      if (g.state === 'spent') { img.setVisible(false); continue; }
      if (g.state === 'ready') { img.setVisible(true).setX(this.cartHome()).setY(this.foot(g.row)); continue; }
      const gx = l.x0 + g.x * l.cw;
      const bob = f.reduced ? 0 : Math.sin(now / 55) * l.cell * 0.025;
      img.setVisible(true).setX(gx).setY(this.foot(g.row) + bob);
      if (!f.reduced && !frozen) {
        const t = (this.trailAt.get(g.row) ?? 0) - dtMs;
        if (t <= 0) { this.trailAt.set(g.row, 70); this.fx.burst(gx - l.cell * 0.45, this.foot(g.row) - l.cell * 0.04, { tint: 0xd8c597, count: 2, speed: l.cell * 0.7, size: l.cell * 0.26, life: 420, gravity: l.cell * 0.5 }, false); }
        else this.trailAt.set(g.row, t);
      }
    }
    // Indikator ancaman per lajur: pita lajur berdenyut (jingga = sedang digigit, merah = dekat rumah / pengaman habis)
    const threats = sim.laneThreats(), attacked = sim.lanesUnderAttack();
    const lg = this.laneGlow!; lg.clear();
    this.danger.forEach((d, r) => {
      const lvl = threats[r] ?? 0, hit = attacked[r] === true;
      const beat = f.reduced ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(now / (hit ? 140 : 190)));
      d.setVisible(lvl >= 2 || hit).setAlpha(beat).setScale((hit ? 1.25 : 1) * (f.reduced ? 1 : 0.92 + 0.12 * beat) * (l.cell * 0.34 / 40));
      if (lvl >= 1 || hit) {
        const rc = cellRect(l, r, 0), col = lvl >= 2 ? 0xff4d4d : hit ? 0xff9a3a : 0xffd24a;
        const a = (lvl >= 2 ? 0.1 : hit ? 0.09 : 0.05) + (f.reduced ? 0.05 : 0.07 * beat);
        lg.fillStyle(col, a).fillRect(l.x0, rc.y + 1, l.boardW, rc.h - 2);
        lg.fillStyle(col, Math.min(0.9, a * 5)).fillRect(l.x0, rc.y + 1, Math.max(3, l.cw * 0.07), rc.h - 2);
      }
    });
    // Kabut & genangan pada zombie (hanya tampilan)
    for (const z of sim.zombies.values()) {
      const a = this.zombies.get(z.id); if (!a || z.life !== 'alive') continue;
      const target = sim.isFogged(z) ? 0.36 : 1;
      a.fog += (target - a.fog) * (f.reduced ? 1 : 0.15);
      if (!f.reduced && !frozen && z.eating === null && sim.fx.puddles > 0 && sim.hasPuddle(z.row, Math.max(0, Math.min(8, Math.floor(z.x))))) {
        const t = (this.splashAt.get(z.id) ?? 0) - dtMs;
        if (t <= 0) { this.splashAt.set(z.id, 300); this.fx.burst(a.px, a.py - l.cell * 0.03, { tint: 0x9bd3f2, count: 4, speed: l.cell * 0.9, size: l.cell * 0.17, life: 380, gravity: l.cell * 2.4 }, false); }
        else this.splashAt.set(z.id, t);
      }
    }
    // Bar HP (hanya yang terluka)
    const b = this.bars; b.clear();
    const bw = l.cell * 0.5, bh = Math.max(3, l.cell * 0.07);
    // wide = pengali lebar bar (bos lebih lebar); overHead = bar di atas kepala figur (zombie besar/bermahkota), tidak di dalam tubuhnya
    const bar = (a: Actor, hp: number, max: number, wide = 1, overHead = false) => {
      if (hp >= max || hp <= 0 || a.fog < 0.9) return;
      const w = bw * wide, hh = bh * (wide > 1.5 ? 1.5 : 1);
      const r = hp / max, x = a.px - w / 2, y = overHead ? Math.max(l.hudTop + 1, a.figureBox().y0 - hh - 3) : a.py - a.displaySize * 0.9;
      b.fillStyle(0x0b1328, 0.85).fillRect(x - 1, y - 1, w + 2, hh + 2);
      b.fillStyle(hpColor(r), 1).fillRect(x, y, w * r, hh);
      if (wide > 1.5) b.lineStyle(1.5, 0xffcc33, 0.95).strokeRect(x - 1.5, y - 1.5, w + 3, hh + 3); // bingkai emas: bos
    };
    for (const p of sim.plants.values()) { if (p.life === 'alive') { const a = this.plants.get(p.id); if (a) bar(a, p.hp, p.maxHp); } }
    for (const z of sim.zombies.values()) {
      if (z.life !== 'alive') continue;
      const a = this.zombies.get(z.id); if (!a) continue;
      const boss = z.zid === 'boskampung', big = (ZOMBIE_BY_ID.get(z.zid as never)?.displayScale ?? 1) >= 1.25;
      bar(a, z.hp, z.maxHp, boss ? 2 : big ? 1.3 : 1, boss || big);
    }
  }

  private dropAura(id: EntityId): void { const a = this.auras.get(id); if (a) { this.scene.tweens.killTweensOf(a); a.destroy(); this.auras.delete(id); } }

  /** Aura Luti'o: makin terang saat ultimate terisi (k 0→1), emas saat siap; berdenyut kecuali reduced motion. */
  private updateAura(id: EntityId, k: number, now: number, still: boolean): void {
    const actor = this.plants.get(id); if (!actor) return;
    let au = this.auras.get(id);
    if (!au) { au = this.scene.add.image(0, 0, 'fx:aura'); this.auras.set(id, au); }
    const size = actor.displaySize * 1.7, pulse = still ? 0 : Math.sin(now / 420);
    const ready = k >= 1;
    au.setDepth(actor.sprite.depth - 0.3).setPosition(actor.px, actor.py - actor.displaySize * 0.46).setTint(ready ? 0xffd24a : 0x2fd3c0);
    if (!this.scene.tweens.isTweening(au)) au.setDisplaySize(size * (1 + 0.04 * pulse), size * (1 + 0.04 * pulse)).setAlpha(Math.min(0.9, 0.18 + 0.42 * Math.min(1, k) + (ready ? 0.22 : 0) + 0.06 * pulse));
  }

  private destroyViews(): void {
    this.plants.forEach((a) => a.destroy()); this.plants.clear();
    this.auras.forEach((i) => i.destroy()); this.auras.clear();
    this.zombies.forEach((a) => a.destroy()); this.zombies.clear();
    this.projectiles.forEach((i) => i.destroy()); this.projectiles.clear();
    this.suns.forEach((i) => i.destroy()); this.suns.clear();
    this.flying.forEach((f) => f.img.destroy()); this.flying = [];
    this.guards.forEach((g) => g.destroy()); this.guards = [];
    this.danger.forEach((g) => g.destroy()); this.danger = [];
    this.splashAt.clear(); this.trailAt.clear(); this.laneGlow?.clear();
    this.bars.clear();
    this.zfx.clear(); this.stones.forEach((t) => t.img.destroy()); this.stones = [];
  }

  destroy(): void { this.zfx.destroy(); this.marks?.destroy(); this.laneGlow?.destroy(); this.destroyViews(); this.bars.destroy(); }
}
