import Phaser from 'phaser';
import type { PreviewBridge, PreviewState } from '../bridge';
import { PLANTS, PLANT_BY_ID } from '../data/plants';
import { ZOMBIE_BY_ID, type ZombieId } from '../data/zombies';
import { GRID, SPRITE_SIZE } from '../data/visual';
import { Actor } from '../entities/Actor';
import { renderBackground } from '../art/background';
import { spriteKey } from '../art/sprites';
import { cellCenter, cellRect, computeLayout, pointToCell, type BoardLayout } from '../systems/layout';
import { WeatherSystem } from '../systems/weather';

interface Walker { actor: Actor; row: number; spawnX: number; stopX: number; speed: number; respawnAt: number; zid: ZombieId }

/** Scene pratinjau visual medan: latar berlapis, aktor beranimasi, cuaca, ghost kartu. Tanpa gameplay (Stage 03). */
export class BattlefieldScene extends Phaser.Scene {
  private bridge!: PreviewBridge;
  private layout!: BoardLayout;
  private bg?: Phaser.GameObjects.Image;
  private bgKey = '';
  private bgN = 0;
  private clouds: Phaser.GameObjects.Image[] = [];
  private weather?: WeatherSystem;
  private plants: Actor[] = [];
  private plantCells = new Set<string>();
  private walkers: Walker[] = [];
  private hl!: Phaser.GameObjects.Graphics;
  private ghost?: Phaser.GameObjects.Image;
  private pointer = { x: -1, y: -1, active: false };
  private clock = 0;
  private offs: (() => void)[] = [];

  constructor() { super('battlefield'); }

  create(): void {
    this.bridge = this.registry.get('bridge') as PreviewBridge;
    this.hl = this.add.graphics().setDepth(5);
    this.build();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointerout', () => { this.pointer.active = false; });
    this.offs.push(this.bridge.on('change', (s) => this.onState(s)));
    this.offs.push(this.bridge.on('shake', () => {
      const s = this.bridge.state;
      if (s.screenShake && !s.reducedMotion) this.cameras.main.shake(260, 0.006);
    }));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.bridge.emit('ready', undefined);
  }


  private onResize(size: Phaser.Structs.Size): void {
    if (size.width < 8 || size.height < 8) return;
    this.build();
  }

  private clearBuilt(): void {
    this.bg?.destroy(); this.bg = undefined;
    if (this.bgKey && this.textures.exists(this.bgKey)) this.textures.remove(this.bgKey);
    this.clouds.forEach((c) => c.destroy()); this.clouds = [];
    this.weather?.destroy(); this.weather = undefined;
    this.plants.forEach((a) => a.destroy()); this.plants = []; this.plantCells.clear();
    this.walkers.forEach((w) => w.actor.destroy()); this.walkers = [];
    this.ghost?.destroy(); this.ghost = undefined;
  }

  /** (Re)build semua lapisan visual sesuai ukuran dan lingkungan saat ini. */
  private build(): void {
    this.clearBuilt();
    const st = this.bridge.state.stage;
    const env = st.env;
    this.layout = computeLayout(this.scale.width, this.scale.height);
    const l = this.layout;

    this.bgKey = `bg:${++this.bgN}`;
    this.textures.addCanvas(this.bgKey, renderBackground(l, env));
    this.bg = this.add.image(0, 0, this.bgKey).setOrigin(0, 0).setDepth(0).setDisplaySize(l.width, l.height);

    // Awan parallax (tidak saat malam)
    if (env.id !== 'malam') {
      const n = Math.max(2, Math.round(l.width / (l.cell * 4)));
      for (let i = 0; i < n; i++) {
        const sc = (l.cell / 52) * (0.9 + (i % 3) * 0.35);
        const img = this.add.image((i / n) * l.width + l.cell, l.y0 - l.cell * (1.0 + (i % 2) * 0.35), 'fx:cloud').setScale(sc).setAlpha(env.weather === 'rain' || env.weather === 'mist' ? 0.35 : 0.6).setDepth(0.5);
        if (env.weather === 'rain' || env.id === 'bos') img.setTint(0x8f9aa6);
        this.clouds.push(img);
      }
    }
    this.weather = new WeatherSystem(this, env.weather, l);

    // Tanaman pamer (dekorasi pratinjau): kolom 0–1
    const size = l.cell * 1.12;
    const picks = [0, 3, 1, 6, 8, 2, 4, 5, 7, 9];
    for (let r = 0; r < l.rows; r++) {
      const defs = [PLANTS[picks[(r + st.number) % 10]!]!];
      if (r % 2 === 0) defs.push(PLANTS[picks[(r + st.number + 3) % 10]!]!);
      defs.forEach((d, i) => {
        const col = i === 0 ? 0 : 2;
        const a = new Actor(this, { kind: 'plant', id: d.id, anim: d.anim, hitbox: d.hitbox }, this.clock);
        const c = cellCenter(l, r, col), rc = cellRect(l, r, col);
        a.place(c.x, rc.y + rc.h * 0.94, size * (d.id === 'lutio' ? 1.12 : 1));
        a.setDepth(10 + r); this.plants.push(a); this.plantCells.add(`${r},${col}`);
      });
    }

    // Zombie berjalan (pratinjau animasi jalan)
    st.previewZombies.forEach((zid, i) => this.spawnWalker(zid, st.env.bossArena && zid === 'boskampung' ? 2 : (i * 2 + 1) % l.rows, false));
    this.spawnWalker(st.previewZombies[0]!, (st.previewZombies.length * 2 + 1) % l.rows, false);
    this.spawnWalker(st.previewZombies[1]!, (st.previewZombies.length * 2 + 3) % l.rows, false);
    this.updateGhost();
  }

  private spawnWalker(zid: ZombieId, row: number, atRight: boolean): void {
    const l = this.layout, d = ZOMBIE_BY_ID.get(zid)!;
    if (this.walkers.some((w) => w.row === row && w.zid !== zid) && !atRight) row = (row + 1) % l.rows;
    const a = new Actor(this, { kind: 'zombie', id: zid, anim: d.anim, hitbox: d.hitbox, walkPeriod: d.walkPeriod }, this.clock);
    const rc = cellRect(l, row, 0);
    const spawnX = l.x0 + l.boardW + l.cell * 0.4 - Math.random() * l.cell * (atRight ? 0 : 3.2);
    const stopX = l.x0 + l.cell * 3.7;
    a.place(spawnX, rc.y + rc.h * 0.94, l.cell * 1.12 * d.displayScale);
    a.setDepth(10 + row + 0.2);
    this.walkers.push({ actor: a, row, spawnX: l.x0 + l.boardW + l.cell * 0.6, stopX, speed: (l.cell * 220) / d.walkPeriod / 1000, respawnAt: 0, zid });
  }

  private onState(s: Readonly<PreviewState>): void {
    void s; this.updateGhost();
    if (!s.reducedMotion) return;
    this.walkers.forEach((w) => w.actor.update(this.clock, true));
  }

  private updateGhost(): void {
    const sel = this.bridge.state.selectedPlant;
    this.ghost?.destroy(); this.ghost = undefined;
    if (!sel) { this.hl.clear(); return; }
    const d = PLANT_BY_ID.get(sel)!;
    void d;
    this.ghost = this.add.image(-999, -999, spriteKey('plant', sel)).setAlpha(0.7).setDepth(6).setOrigin(0.5, 118 / SPRITE_SIZE).setDisplaySize(this.layout.cell * 1.12, this.layout.cell * 1.12);
  }

  private onMove(p: Phaser.Input.Pointer): void { this.pointer = { x: p.x, y: p.y, active: true }; }

  private onDown(p: Phaser.Input.Pointer): void {
    this.pointer = { x: p.x, y: p.y, active: true };
    const sel = this.bridge.state.selectedPlant;
    if (sel) {
      const c = pointToCell(this.layout, p.x, p.y);
      if (!c) { this.bridge.emit('notice', 'Arahkan ke petak kebun'); return; }
      this.bridge.emit('notice', this.plantCells.has(`${c.row},${c.col}`) ? 'Petak sudah terisi' : 'Pratinjau visual: penempatan tanaman aktif di Stage 03');
      return;
    }
    for (const w of [...this.walkers].reverse()) if (w.actor.contains(p.x, p.y)) { this.hitZombie(w); return; }
    for (const a of this.plants) if (a.contains(p.x, p.y)) { a.play('attack', this.clock); return; }
  }

  private hitZombie(w: Walker): void {
    if (w.actor.isDead) return;
    w.actor.hits++;
    if (w.actor.hits >= 3) { w.actor.play('die', this.clock); w.respawnAt = this.clock + 1600; }
    else w.actor.play('hurt', this.clock);
  }

  update(_t: number, delta: number): void {
    if (!this.bridge || !this.layout) return;
    const st = this.bridge.state;
    const dt = Math.min(delta, 50);
    const reduced = st.reducedMotion;
    if (!st.paused) this.clock += dt;
    const moving = !st.paused && !reduced;

    this.weather?.update(dt, moving);
    if (moving) for (const c of this.clouds) { c.x += dt * 0.006 * (c.scaleX * 2); if (c.x > this.layout.width + 100) c.x = -100; }

    for (const a of this.plants) a.update(this.clock, reduced || st.paused);
    for (const w of this.walkers) {
      const a = w.actor;
      if (a.isDead) {
        if (this.clock >= w.respawnAt) { this.respawn(w); }
      } else if (moving && a.state === 'walk') {
        const nx = a.px - w.speed * dt;
        if (nx <= w.stopX) { this.respawn(w); } else a.moveX(nx);
      }
      a.update(this.clock, reduced || st.paused);
    }
    this.drawHighlight();
  }

  private respawn(w: Walker): void {
    const rc = cellRect(this.layout, w.row, 0);
    const d = ZOMBIE_BY_ID.get(w.zid)!;
    w.actor.destroy();
    const a = new Actor(this, { kind: 'zombie', id: w.zid, anim: d.anim, hitbox: d.hitbox, walkPeriod: d.walkPeriod }, this.clock);
    a.place(w.spawnX, rc.y + rc.h * 0.94, this.layout.cell * 1.12 * d.displayScale);
    a.setDepth(10 + w.row + 0.2);
    w.actor = a; w.respawnAt = 0;
  }

  private drawHighlight(): void {
    const sel = this.bridge.state.selectedPlant;
    this.hl.clear();
    if (!sel || !this.ghost) return;
    const l = this.layout;
    for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
      if (this.plantCells.has(`${r},${c}`)) continue;
      const rc = cellRect(l, r, c);
      this.hl.fillStyle(0x7ee081, 0.12).fillRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
    }
    const hov = this.pointer.active ? pointToCell(l, this.pointer.x, this.pointer.y) : null;
    if (hov) {
      const rc = cellRect(l, hov.row, hov.col), occupied = this.plantCells.has(`${hov.row},${hov.col}`);
      this.hl.fillStyle(occupied ? 0xff5a5a : 0x7ee081, 0.42).fillRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
      this.hl.lineStyle(3, occupied ? 0xff5a5a : 0xffffff, 0.95).strokeRect(rc.x + 2, rc.y + 2, rc.w - 4, rc.h - 4);
      const cc = cellCenter(l, hov.row, hov.col);
      this.ghost.setPosition(cc.x, rc.y + rc.h * 0.94).setAlpha(occupied ? 0.4 : 0.75);
    } else if (this.pointer.active) {
      this.ghost.setPosition(this.pointer.x, this.pointer.y + l.cell * 0.4).setAlpha(0.5);
    } else this.ghost.setPosition(-999, -999);
  }

  private cleanup(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.input.off('pointermove', this.onMove, this);
    this.input.off('pointerdown', this.onDown, this);
    this.offs.forEach((o) => o()); this.offs = [];
    this.clearBuilt();
  }
}
