import Phaser from 'phaser';
import type { GameSession, UiState } from '../session';
import { PLANT_BY_ID } from '../data/plants';
import { plantCost } from '../data/combat';
import { GRID, SPRITE_SIZE } from '../data/visual';
import { renderBackground, backgroundCacheStats } from '../art/background';
import { spriteKey, spriteFrame } from '../art/sprites';
import { cellCenter, cellRect, computeLayout, pointToCell, type BoardLayout } from '../systems/layout';
import { WeatherSystem } from '../systems/weather';
import { RippleSystem } from '../systems/ripples';
import { BURST_POOL, motionPolicy, type MotionPolicy } from '../systems/motion';
import { puddleCells } from '../data/envEffects';
import { LightPools } from '../views/LightPools';
import { PorchView } from '../views/PorchView';
import { FxPool } from '../systems/fxPool';
import { WorldView } from '../views/WorldView';
import type { GameEvent } from '../sim/types';

interface Flash { row: number; col: number; t: number; color: number }
const FLASH_MS = 420;
const MAX_FLASHES = 6;

/** Scene medan: latar + cuaca + WorldView (entitas sim) + input papan. Aturan permainan ada di Simulation, bukan di sini. */
export class BattlefieldScene extends Phaser.Scene {
  private session!: GameSession;
  private layout!: BoardLayout;
  private bg?: Phaser.GameObjects.Image;
  private bgKey = '';
  private bgN = 0;
  private clouds: Phaser.GameObjects.Image[] = [];
  private shadows: Phaser.GameObjects.Image[] = [];
  private veil?: Phaser.GameObjects.Image;
  private weather?: WeatherSystem;
  private ripples?: RippleSystem;
  private lightPools?: LightPools;
  private porch?: PorchView;
  private firstBuild = true;
  private world!: WorldView;
  private fx!: FxPool;
  private hl!: Phaser.GameObjects.Graphics;
  private ghost?: Phaser.GameObjects.Image;
  private pointer = { x: -1, y: -1, active: false };
  private flashes: Flash[] = [];
  private clock = 0;
  private offs: (() => void)[] = [];

  constructor() { super('battlefield'); }

  create(): void {
    this.session = this.registry.get('session') as GameSession;
    this.hl = this.add.graphics().setDepth(5);
    this.fx = new FxPool(this, BURST_POOL);
    this.world = new WorldView(this, this.fx);
    this.build();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointerout', this.onOut, this);
    this.offs.push(this.session.on('change', (s) => this.onState(s)));
    this.offs.push(this.session.on('sim', (e) => this.onSimEvent(e)));
    this.offs.push(this.session.on('restart', () => this.onRestart()));
    this.offs.push(this.session.on('shake', () => this.shake(260, 0.006)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.session.emit('ready', undefined);
  }

  // ===== Bangun / resize / restart =====
  private onResize(size: Phaser.Structs.Size): void {
    if (size.width < 8 || size.height < 8) return;
    this.build();
  }

  private clearBuilt(): void {
    this.bg?.destroy(); this.bg = undefined;
    if (this.bgKey && this.textures.exists(this.bgKey)) this.textures.remove(this.bgKey);
    this.clouds.forEach((c) => c.destroy()); this.clouds = [];
    this.shadows.forEach((c) => c.destroy()); this.shadows = [];
    this.veil?.destroy(); this.veil = undefined;
    this.weather?.destroy(); this.weather = undefined;
    this.ripples?.destroy(); this.ripples = undefined;
    this.lightPools?.destroy(); this.lightPools = undefined;
    this.porch?.destroy(); this.porch = undefined;
    this.ghost?.destroy(); this.ghost = undefined;
  }

  private build(): void {
    this.clearBuilt();
    const env = this.session.stage.env;
    const dpr = (this.registry.get('dpr') as number | undefined) ?? 1;
    this.cameras.main.setOrigin(0, 0).setZoom(dpr);
    this.layout = computeLayout(this.scale.width / dpr, this.scale.height / dpr);
    const l = this.layout;

    this.bgKey = `bg:${++this.bgN}`;
    this.textures.addCanvas(this.bgKey, renderBackground(l, env, dpr));
    this.bg = this.add.image(0, 0, this.bgKey).setOrigin(0, 0).setDepth(0).setDisplaySize(l.width, l.height);

    if (env.ambience.clouds) {
      const n = Math.max(2, Math.round(l.width / (l.cell * 4)));
      for (let i = 0; i < n; i++) {
        const sc = (l.cell / 52) * (0.9 + (i % 3) * 0.35);
        const img = this.add.image((i / n) * l.width + l.cell, Math.max(6, l.y0 - l.cell * (0.9 + (i % 2) * 0.3)), 'fx:cloud').setScale(sc).setAlpha(env.weather === 'rain' || env.weather === 'mist' ? 0.35 : 0.6).setDepth(0.5);
        if (env.weather === 'rain' || env.bossArena) img.setTint(0x8f9aa6);
        this.clouds.push(img);
      }
    }
    if (env.ambience.cloudShadow) { // bayangan awan menyapu rumput (3 saja)
      for (let i = 0; i < 3; i++) {
        this.shadows.push(this.add.image(l.x0 + (i / 3) * l.boardW, l.y0 + l.boardH * (0.2 + 0.3 * i), 'fx:cloudshadow').setScale((l.cell / 52) * (2.6 + i * 0.5)).setAlpha(0.55).setDepth(1));
      }
    }
    if (env.fx.fog) this.veil = this.add.image(l.x0, l.y0, 'fx:fogveil').setOrigin(0, 0).setDisplaySize(l.boardW, l.boardH).setDepth(8.4).setAlpha(0.85);
    this.weather = new WeatherSystem(this, env.weather, l, env.ambience.leaves);
    this.ripples = new RippleSystem(this, l, puddleCells(env.id, env.fx.puddles, l.rows, l.cols), env.weather === 'rain');
    this.lightPools = new LightPools(this, l, env.ambience.dim >= 0.1 || !!env.fx.fog);
    this.porch = new PorchView(this, l, this.clock);
    if (new URLSearchParams(location.search).has('qa')) { // pengait QA (hanya dengan ?qa=…): bukti reduced motion & FPS di e2e
      (window as unknown as { __lveQa?: unknown }).__lveQa = {
        particles: () => this.fx.active + this.world.shapeCount + (this.weather?.visibleParticles() ?? 0) + (this.ripples?.visibleCount() ?? 0),
        fxPoolSize: () => this.fx.size,
        layout: () => ({ ...this.layout }),
        bgCache: () => backgroundCacheStats(),
        boxes: () => this.world.displayBoxes(),
        stats: () => this.perfStats(),
        scene: this
      };
    }
    if (this.firstBuild) { // transisi bersih: fade dari warna langit lingkungan (tanpa kedip), dilewati saat reduced motion
      this.firstBuild = false;
      if (this.policy.fade) { const sky = Phaser.Display.Color.HexStringToColor(env.palette.skyBottom); this.cameras.main.fadeIn(520, sky.red, sky.green, sky.blue); }
    }
    this.world.reset(this.session.sim, l, this.clock);
    this.updateGhost();
  }

  /** Untuk QA (`?qa=…`, tools/profile-r5.mjs): jumlah objek tampil, tekstur, dan jenis renderer. Tidak dipakai pemain. */
  private perfStats(): { renderer: string; objects: number; visible: number; textures: number; sceneObjects: number } {
    const list = this.children.list as Phaser.GameObjects.GameObject[];
    const visible = list.reduce((n, o) => n + ((o as Phaser.GameObjects.Image).visible !== false ? 1 : 0), 0);
    return { renderer: this.sys.game.config.renderType === Phaser.WEBGL ? 'WebGL' : 'Canvas', objects: list.length, visible, textures: this.textures.getTextureKeys().length, sceneObjects: list.length };
  }

  private onRestart(): void {
    this.flashes = []; this.fx.clear();
    this.pointer.active = false;
    this.porch?.destroy(); this.porch = new PorchView(this, this.layout, this.clock);
    this.world.reset(this.session.sim, this.layout, this.clock);
    this.updateGhost();
  }

  // ===== Peristiwa =====
  private get flags() { return { reduced: this.session.state.reducedMotion }; }
  private get policy(): MotionPolicy { return motionPolicy(this.session.state.reducedMotion, this.session.state.screenShake); }

  private onSimEvent(e: GameEvent): void {
    this.world.handle(e, this.clock, this.flags);
    this.porch?.handle(e);
    switch (e.type) {
      case 'placement-rejected':
        if (this.session.sim.grid.inBounds(e.row, e.col)) this.addFlash(e.row, e.col, 0xff5a5a);
        break;
      case 'guard-triggered': case 'stage-lost': this.shake(320, 0.008); break;
      default: break;
    }
  }

  private addFlash(row: number, col: number, color: number): void {
    this.flashes = this.flashes.filter((f) => f.row !== row || f.col !== col);
    if (this.flashes.length >= MAX_FLASHES) this.flashes.shift();
    this.flashes.push({ row, col, t: 0, color });
  }

  private shake(ms: number, intensity: number): void {
    if (this.policy.shake) this.cameras.main.shake(ms, intensity);
  }

  private onState(s: Readonly<UiState>): void { void s; this.updateGhost(); }

  private updateGhost(): void {
    const sel = this.session.state.selectedPlant;
    this.ghost?.destroy(); this.ghost = undefined;
    if (!sel || !PLANT_BY_ID.has(sel)) return;
    const f = spriteFrame('plant', sel);
    this.ghost = this.add.image(-999, -999, spriteKey('plant', sel)).setAlpha(0.7).setDepth(6).setOrigin(f.anchorX, f.anchorY).setDisplaySize(this.layout.cell * 1.12 * f.side / SPRITE_SIZE, this.layout.cell * 1.12 * f.side / SPRITE_SIZE);
  }

  // ===== Input =====
  private onMove(p: Phaser.Input.Pointer): void { this.pointer = { x: p.worldX, y: p.worldY, active: true }; }
  private onOut(): void { this.pointer.active = false; }

  private onDown(p: Phaser.Input.Pointer): void {
    this.pointer = { x: p.worldX, y: p.worldY, active: true };
    const sess = this.session;
    if (sess.state.paused || sess.sim.status !== 'running') return;
    // 1) Sun selalu diprioritaskan (klik/ketuk di atas Sun mengumpulkannya)
    const sunId = this.world.sunAt(p.worldX, p.worldY);
    if (sunId !== null) { sess.sim.collectSun(sunId); return; }
    // 2) Aksi pada petak: tanam / cabut
    const c = pointToCell(this.layout, p.worldX, p.worldY);
    if (!sess.state.selectedPlant && sess.state.tool !== 'remove') return;
    if (!c) { sess.emit('notice', 'Arahkan ke petak kebun'); return; }
    sess.actAt(c.row, c.col);
  }

  // ===== Frame =====
  update(_t: number, delta: number): void {
    if (!this.session || !this.layout) return;
    const st = this.session.state;
    const dt = Math.min(delta, 50);
    const frozen = st.paused || this.session.sim.status !== 'running';
    if (!st.paused) this.clock += dt;

    this.session.advance(delta / 1000);

    const policy = this.policy;
    this.weather?.update(dt, policy, st.paused);
    this.ripples?.update(dt, policy, st.paused);
    if (policy.ambientMotion && !st.paused) {
      for (const c of this.clouds) { c.x += dt * 0.006 * (c.scaleX * 2); if (c.x > this.layout.width + 100) c.x = -100; }
      for (const c of this.shadows) { c.x += dt * 0.008 * (c.scaleX / 2.6); if (c.x > this.layout.x0 + this.layout.boardW + 120) c.x = this.layout.x0 - 120; }
    }
    this.lightPools?.update(this.session.sim, this.clock, policy);
    this.porch?.update(this.clock, dt, policy, st.paused);
    this.world.sync(this.clock, dt, this.flags, st.paused);
    this.fx.update(st.paused ? 0 : dt);
    for (const f of this.flashes) f.t += dt; // waktu nyata: kilatan tidak membeku saat jeda (temuan uji HP)
    this.flashes = this.flashes.filter((f) => f.t < FLASH_MS);
    this.drawHighlight();
    void frozen;
    this.session.emit('frame', undefined);
  }

  private drawHighlight(): void {
    const sess = this.session, sim = sess.sim, l = this.layout;
    this.hl.clear();
    const sel = sess.state.selectedPlant, removing = sess.state.tool === 'remove';
    if (sim.status === 'running' && (sel || removing)) {
      const usable = removing || (!!sel && sim.cooldownLeft(sel) <= 0 && sim.sun >= plantCost(sel));
      for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
        const occupied = !sim.grid.isEmpty(r, c);
        if (removing ? !occupied : occupied) continue;
        const rc = cellRect(l, r, c);
        this.hl.fillStyle(removing ? 0xffb347 : usable ? 0x7ee081 : 0xffd24a, 0.12).fillRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
      }
      const hov = this.pointer.active ? pointToCell(l, this.pointer.x, this.pointer.y) : null;
      if (hov) {
        const rc = cellRect(l, hov.row, hov.col), occupied = !sim.grid.isEmpty(hov.row, hov.col);
        const ok = removing ? occupied : !occupied && usable;
        const col = removing ? (occupied ? 0xffb347 : 0xff5a5a) : ok ? 0x7ee081 : 0xff5a5a;
        this.hl.fillStyle(col, 0.42).fillRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
        this.hl.lineStyle(3, ok ? 0xffffff : col, 0.95).strokeRect(rc.x + 2, rc.y + 2, rc.w - 4, rc.h - 4);
        if (this.ghost) { const cc = cellCenter(l, hov.row, hov.col); this.ghost.setPosition(cc.x, rc.y + rc.h * 0.94).setAlpha(ok ? 0.75 : 0.4); }
      } else if (this.ghost) {
        if (this.pointer.active) this.ghost.setPosition(this.pointer.x, this.pointer.y + l.cell * 0.4).setAlpha(0.5); else this.ghost.setPosition(-999, -999);
      }
    } else this.ghost?.setPosition(-999, -999);
    for (const f of this.flashes) {
      const rc = cellRect(l, f.row, f.col), k = 1 - f.t / FLASH_MS;
      this.hl.fillStyle(f.color, 0.5 * k).fillRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
      this.hl.lineStyle(3, f.color, k).strokeRect(rc.x + 2, rc.y + 2, rc.w - 4, rc.h - 4);
    }
  }

  private cleanup(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.input.off('pointermove', this.onMove, this);
    this.input.off('pointerdown', this.onDown, this);
    this.input.off('pointerout', this.onOut, this);
    this.offs.forEach((o) => o()); this.offs = [];
    this.world.destroy(); this.fx.destroy();
    this.clearBuilt();
    this.flashes = [];
  }
}
