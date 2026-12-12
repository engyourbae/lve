import Phaser from 'phaser';
import type { AnimSpec, AnimState, Hitbox } from '../data/visual';
import { SPRITE_ANCHOR, SPRITE_RENDER_SCALE, SPRITE_SIZE } from '../data/visual';
import { spriteKey, spriteFrame, hasVariant, SHADOW_KEY, type SpriteKind, type SpriteVariant } from '../art/sprites';
import { attackPose, diePose, growPose, hurtPose, idlePose, NEUTRAL, stateDuration, walkPose, type Pose } from '../art/animation';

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
  private tinted: 'none' | 'fill' | 'mul' = 'none';
  private dead = false;
  private variant: SpriteVariant = 'normal';
  /** Ekspresi tanaman yang sedang tampil: normal | blink | happy | scared | dead. */
  private look: SpriteVariant = 'normal';
  /** Penyesuaian dari view (lompat lajur, aba-aba hentak, dll.) yang ditumpuk di atas pose animasi. */
  readonly bonus = { dx: 0, dy: 0, sx: 1, sy: 1 };
  /** Warna pengali permanen (mis. amarah Bang Jago). null = tidak ada. */
  tintMul: number | null = null;
  /** Warna pengali status (mis. biru dingin saat terkena efek lambat). Dipakai bila `tintMul` kosong. null = tidak ada. */
  statusTint: number | null = null;
  /** Zombie sedang mengunyah (makan tanaman): wajah 'eat' dipertahankan di sela gigitan. Diatur view dari keadaan simulasi. */
  chewing = false;
  /** Stage 09-V3: zombie tanpa armor punya ekspresi eat/hurt. Zombie berarmor memakai tahap armor, bukan ekspresi. */
  private readonly faces: boolean;
  /** Pengali transparansi akibat kabut (1 = jelas). Diatur view; tidak memengaruhi simulasi. */
  fog = 1;

  constructor(scene: Phaser.Scene, readonly def: ActorDef, now: number) {
    this.rest = def.kind === 'zombie' ? 'walk' : 'idle';
    this.faces = def.kind === 'zombie' && hasVariant('zombie', def.id, 'eat') && hasVariant('zombie', def.id, 'hurt');
    this.state = this.rest;
    this.shadow = scene.add.image(0, 0, SHADOW_KEY).setAlpha(0.9);
    this.sprite = scene.add.image(0, 0, spriteKey(def.kind, def.id));
    const f = spriteFrame(def.kind, def.id);
    this.sprite.setOrigin(f.anchorX, f.anchorY);
    this.nextBlink = now + def.anim.blinkEvery[0] + Math.random() * (def.anim.blinkEvery[1] - def.anim.blinkEvery[0]);
  }

  setDepth(d: number): void { this.sprite.setDepth(d); this.shadow.setDepth(d - 0.5); }

  /** `maxHeight` = tinggi figur maksimum (px) agar tidak menembus HUD. */
  place(x: number, footY: number, wanted: number, maxHeight = Infinity): void {
    const f = spriteFrame(this.def.kind, this.def.id);
    // 1.08 = cadangan untuk squash/stretch animasi
    const size = Math.min(wanted, (maxHeight * SPRITE_SIZE) / (f.figureH * 1.08));
    this.x = x; this.footY = footY; this.size = size;
    this.sprite.setDisplaySize((size * f.side) / SPRITE_SIZE, (size * f.side) / SPRITE_SIZE);
    this.shadow.setDisplaySize(size * 0.8, size * 0.24).setPosition(x, footY + size * 0.01);
  }

  moveX(x: number): void { this.x = x; this.shadow.setX(x); }
  get px(): number { return this.x; }
  get py(): number { return this.footY; }
  get displaySize(): number { return this.size; }

  /** Kotak tampil figur (piksel layar): gabungan kotak batas semua pose, pada ukuran tampil sekarang tanpa goyang animasi. Untuk QA. */
  figureBox(): { x0: number; y0: number; x1: number; y1: number } {
    const f = spriteFrame(this.def.kind, this.def.id), k = this.size / SPRITE_SIZE;
    return { x0: this.x + (f.bx0 - 64) * k, x1: this.x + (f.bx1 - 64) * k, y0: this.footY + (f.by0 - SPRITE_ANCHOR.y * SPRITE_SIZE) * k, y1: this.footY + (f.by1 - SPRITE_ANCHOR.y * SPRITE_SIZE) * k };
  }

  setAlpha(a: number): void { this.sprite.setAlpha(a); this.shadow.setAlpha(a * 0.9); }

  setRest(s: 'walk' | 'idle'): void {
    if (this.dead || this.rest === s) return;
    this.rest = s;
    if (this.state === 'walk' || this.state === 'idle') this.state = s;
  }

  play(s: AnimState, now: number): void {
    if (this.dead) return;
    this.state = s; this.stateStart = now;
    if (s === 'die') { this.dead = true; this.sprite.setTexture(spriteKey(this.def.kind, this.def.id, 'dead')); this.variant = 'dead'; this.look = 'dead'; } // tanaman layu / zombie roboh
  }

  get isDead(): boolean { return this.dead; }

  private setLook(v: SpriteVariant): void {
    if (v === this.look) return;
    this.look = v; this.sprite.setTexture(spriteKey(this.def.kind, this.def.id, v));
  }

  /** Tukar tekstur tahap armor ('normal' | 'crack1' | 'crack2' | 'bare'). Diabaikan setelah mati. */
  setVariant(v: SpriteVariant): void {
    if (this.dead || v === this.variant) return;
    this.variant = v;
    this.sprite.setTexture(spriteKey(this.def.kind, this.def.id, v));
  }
  get armorVariant(): SpriteVariant { return this.variant; }
  /** Pindahkan titik pijak vertikal (lompat lajur selesai) tanpa mengubah ukuran. */
  setFootY(y: number): void { this.footY = y; this.shadow.setY(y + this.size * 0.01); }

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
      case 'attack': pose = attackPose(el, reduced, this.def.kind === 'plant' ? 1 : -1); break;
      case 'grow': pose = growPose(el, reduced); break;
      case 'die': pose = diePose(el, reduced); break;
      case 'walk': pose = walkPose(this.def.anim, this.def.walkPeriod ?? 1000, now, this.phase, reduced); break;
      default: pose = idlePose(this.def.anim, now, this.phase, reduced);
    }
    // ekspresi tanaman: serang = senang, kena hit = takut, selain itu normal + kedip (kedip tidak dipakai saat reduced motion)
    if (this.def.kind === 'plant' && !this.dead) {
      let want: SpriteVariant = this.state === 'attack' ? 'happy' : this.state === 'hurt' ? 'scared' : 'normal';
      if (want === 'normal' && this.state === 'idle' && !reduced) {
        if (now >= this.nextBlink) { this.blinkUntil = now + 130; this.nextBlink = now + this.def.anim.blinkEvery[0] + Math.random() * (this.def.anim.blinkEvery[1] - this.def.anim.blinkEvery[0]); }
        if (this.blinkUntil && now <= this.blinkUntil) want = 'blink'; else this.blinkUntil = 0;
      }
      this.setLook(want);
    } else if (this.faces && !this.dead) { // zombie: gigit/makan = mulut lebar, kena serangan = meringis, selain itu wajah biasa
      this.setLook(this.state === 'hurt' ? 'hurt' : this.state === 'attack' || this.chewing ? 'eat' : 'normal');
    }
    this.apply(pose);
  }

  private apply(p: Pose): void {
    const k = this.size / SPRITE_SIZE;
    const bn = this.bonus;
    // Rotasi sprite sengaja TIDAK dipakai: WebGL memotong gambar yang dirotasi (terverifikasi lagi di Stage 05C).
    // Goyang = pergeseran lateral + squash/stretch.
    this.sprite.setPosition(this.x + (p.dx + p.rot * 0.55 + bn.dx) * k, this.footY + (p.dy + bn.dy) * k);
    const tex = SPRITE_SIZE * SPRITE_RENDER_SCALE;
    this.sprite.setScale((this.size * p.sx * bn.sx) / tex, (this.size * p.sy * bn.sy) / tex);
    this.sprite.setAlpha(p.alpha * this.fog);
    this.shadow.setAlpha(0.9 * p.alpha * this.fog);
    this.shadow.setPosition(this.x, this.footY + this.size * 0.01);
    const mul = this.tintMul ?? this.statusTint;
    const want: 'none' | 'fill' | 'mul' = p.tint !== null ? 'fill' : mul !== null ? 'mul' : 'none';
    if (want === 'fill') { this.sprite.setTint(p.tint!).setTintMode(Phaser.TintModes.FILL); }
    else if (want === 'mul') { this.sprite.setTint(mul!).setTintMode(Phaser.TintModes.MULTIPLY); }
    else if (this.tinted !== 'none') { this.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); }
    this.tinted = want;
  }

  destroy(): void { this.sprite.destroy(); this.shadow.destroy(); }
}

export { NEUTRAL };
