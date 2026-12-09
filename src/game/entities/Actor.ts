import Phaser from 'phaser';
import type { AnimSpec, AnimState, Hitbox } from '../data/visual';
import { SPRITE_ANCHOR, SPRITE_SIZE } from '../data/visual';
import { spriteKey, SHADOW_KEY, type SpriteKind } from '../art/sprites';
import { attackPose, diePose, hurtPose, idlePose, NEUTRAL, stateDuration, walkPose, type Pose } from '../art/animation';

export interface ActorDef {
  kind: SpriteKind; id: string; anim: AnimSpec; hitbox: Hitbox; walkPeriod?: number;
}

/** Aktor visual (tanaman/zombie): sprite + bayangan + mesin keadaan animasi. Tanpa logika gameplay. */
export class Actor {
  readonly sprite: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  state: AnimState;
  hits = 0;
  /** Keadaan istirahat: zombie berjalan = 'walk'; saat makan/berhenti = 'idle'. Animasi sementara kembali ke sini. */
  private rest: AnimState;
  private stateStart = 0;
  private phase = Math.random();
  private nextBlink: number;
  private blinkUntil = 0;
  private size = SPRITE_SIZE;
  private x = 0; private footY = 0;
  private tinted = false;
  private dead = false;

  constructor(scene: Phaser.Scene, readonly def: ActorDef, now: number) {
    this.rest = def.kind === 'zombie' ? 'walk' : 'idle';
    this.state = this.rest;
    this.shadow = scene.add.image(0, 0, SHADOW_KEY).setAlpha(0.9);
    this.sprite = scene.add.image(0, 0, spriteKey(def.kind, def.id)).setOrigin(SPRITE_ANCHOR.x, SPRITE_ANCHOR.y);
    this.nextBlink = now + def.anim.blinkEvery[0] + Math.random() * (def.anim.blinkEvery[1] - def.anim.blinkEvery[0]);
  }

  setDepth(d: number): void { this.sprite.setDepth(d); this.shadow.setDepth(d - 0.5); }

  place(x: number, footY: number, size: number): void {
    this.x = x; this.footY = footY; this.size = size;
    this.sprite.setDisplaySize(size, size);
    this.shadow.setDisplaySize(size * 0.8, size * 0.24).setPosition(x, footY + size * 0.01);
  }

  moveX(x: number): void { this.x = x; this.shadow.setX(x); }
  get px(): number { return this.x; }
  get py(): number { return this.footY; }
  get displaySize(): number { return this.size; }

  setAlpha(a: number): void { this.sprite.setAlpha(a); this.shadow.setAlpha(a * 0.9); }

  setRest(s: 'walk' | 'idle'): void {
    if (this.dead || this.rest === s) return;
    this.rest = s;
    if (this.state === 'walk' || this.state === 'idle') this.state = s;
  }

  play(s: AnimState, now: number): void {
    if (this.dead) return;
    this.state = s; this.stateStart = now;
    if (s === 'die') { this.dead = true; this.sprite.setTexture(spriteKey(this.def.kind, this.def.id, this.def.kind === 'zombie' ? 'dead' : 'normal')); }
  }

  get isDead(): boolean { return this.dead; }

  contains(px: number, py: number): boolean {
    const k = this.size / SPRITE_SIZE;
    const left = this.x - SPRITE_SIZE * 0.5 * k + this.def.hitbox.x * k;
    const top = this.footY - SPRITE_ANCHOR.y * SPRITE_SIZE * k + this.def.hitbox.y * k;
    return px >= left && px <= left + this.def.hitbox.w * k && py >= top && py <= top + this.def.hitbox.h * k;
  }

  update(now: number, reduced: boolean): void {
    const el = now - this.stateStart;
    let pose: Pose;
    if (this.state !== 'idle' && this.state !== 'walk' && el >= stateDuration(this.state)) {
      if (this.state === 'die') { pose = diePose(stateDuration('die'), reduced); this.apply(pose); return; }
      this.state = this.rest;
    }
    switch (this.state) {
      case 'hurt': pose = hurtPose(el, reduced); break;
      case 'attack': pose = attackPose(el, reduced); break;
      case 'die': pose = diePose(el, reduced); break;
      case 'walk': pose = walkPose(this.def.anim, this.def.walkPeriod ?? 1000, now, this.phase, reduced); break;
      default: pose = idlePose(this.def.anim, now, this.phase, reduced);
    }
    // kedip mata (tanaman) – tukar tekstur sesaat
    if (this.def.kind === 'plant' && !reduced && this.state === 'idle') {
      if (now >= this.nextBlink) { this.blinkUntil = now + 130; this.nextBlink = now + this.def.anim.blinkEvery[0] + Math.random() * (this.def.anim.blinkEvery[1] - this.def.anim.blinkEvery[0]); this.sprite.setTexture(spriteKey('plant', this.def.id, 'blink')); }
      else if (this.blinkUntil && now > this.blinkUntil) { this.blinkUntil = 0; this.sprite.setTexture(spriteKey('plant', this.def.id)); }
    }
    this.apply(pose);
  }

  private apply(p: Pose): void {
    const k = this.size / SPRITE_SIZE;
    // Rotasi sprite sengaja TIDAK dipakai: WebGL (SwiftShader) memotong gambar yang dirotasi pada uji Stage 02.
    // Goyangan diekspresikan sebagai pergeseran lateral + squash/stretch.
    this.sprite.setPosition(this.x + p.rot * k * 0.55, this.footY + p.dy * k);
    const tex = this.sprite.width || SPRITE_SIZE * 2;
    this.sprite.setScale((this.size * p.sx) / tex, (this.size * p.sy) / tex);
    this.sprite.setAlpha(p.alpha);
    this.shadow.setAlpha(0.9 * p.alpha);
    if (p.tint !== null && !this.tinted) { this.sprite.setTint(p.tint).setTintMode(Phaser.TintModes.FILL); this.tinted = true; }
    else if (p.tint === null && this.tinted) { this.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); this.tinted = false; }
  }

  destroy(): void { this.sprite.destroy(); this.shadow.destroy(); }
}

export { NEUTRAL };
