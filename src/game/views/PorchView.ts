import type Phaser from 'phaser';
import { NPC_BY_ID, type NpcId, type NpcMood } from '../data/npcs';
import { SPRITE_SIZE } from '../data/visual';
import { spriteKey, spriteFrame, type SpriteVariant } from '../art/sprites';
import type { GameEvent } from '../sim/types';
import type { BoardLayout } from '../systems/layout';
import type { MotionPolicy } from '../systems/motion';

interface Slot { id: NpcId; img: Phaser.GameObjects.Image; baseY: number; phase: number; mood: NpcMood; moodLeft: number; hopLeft: number; blinkAt: number; blinkUntil: number; hold: boolean }

/** Posisi (baris jendela/pintu) tiap NPC di teras. */
export const PORCH_SLOTS: readonly { id: NpcId; row: number; door: boolean }[] = [
  { id: 'wakwe', row: 1, door: false }, { id: 'nia', row: 2, door: true }, { id: 'belang', row: 3, door: false }
];

export const HOP_MS = 480;
const variantOf = (m: NpcMood, blink: boolean): SpriteVariant => (m === 'calm' ? (blink ? 'blink' : 'normal') : m);

/** Mood berikutnya akibat peristiwa sim (murni; diuji). `hold` = ekspresi menetap (menang/kalah). */
export function moodFor(e: GameEvent): { mood: NpcMood; ms: number; hold: boolean; only?: readonly NpcId[] } | null {
  switch (e.type) {
    case 'wave-warning': return { mood: 'scared', ms: 3000, hold: false };
    case 'wave-started': return e.big ? { mood: 'scared', ms: 2600, hold: false } : null;
    case 'guard-triggered': return { mood: 'scared', ms: 2400, hold: false, only: ['belang'] }; // hanya Belang yang terkejut dan melompat
    case 'stage-won': return { mood: 'happy', ms: 0, hold: true };
    case 'stage-lost': return { mood: 'sad', ms: 0, hold: true };
    default: return null;
  }
}

/**
 * Wak We, Nia, dan kucing Belang mengintip dari jendela/pintu teras. MURNI dekorasi: hanya membaca peristiwa,
 * tidak memengaruhi simulasi. Reduced motion: tidak ada goyang/mengintip, ekspresi tetap berganti.
 */
export class PorchView {
  private slots: Slot[] = [];
  constructor(scene: Phaser.Scene, private l: BoardLayout, now: number) {
    const wallW = Math.max(l.ch * 0.5, l.x0 * 0.34);
    for (const s of PORCH_SLOTS) {
      if (!NPC_BY_ID.has(s.id)) continue;
      const ry = l.y0 + s.row * l.ch;
      const cx = s.door ? wallW * 0.5 + l.ch * 0.06 : wallW * 0.5;
      const baseY = s.door ? ry + l.ch * 0.97 : ry + l.ch * 0.76;
      const size = l.ch * (s.door ? 0.98 : 0.8);
      const f = spriteFrame('npc', s.id);
      const img = scene.add.image(cx, baseY, spriteKey('npc', s.id)).setOrigin(f.anchorX, f.anchorY).setDisplaySize(size * f.side / SPRITE_SIZE, size * f.side / SPRITE_SIZE).setDepth(3);
      this.slots.push({ id: s.id, img, baseY, phase: Math.random() * 6, mood: 'calm', moodLeft: 0, hopLeft: 0, blinkAt: now + 1500 + Math.random() * 2500, blinkUntil: 0, hold: false });
    }
  }

  get count(): number { return this.slots.length; }
  moods(): NpcMood[] { return this.slots.map((s) => s.mood); }

  handle(e: GameEvent): void {
    const m = moodFor(e);
    if (!m) return;
    for (const s of this.slots) {
      if (s.hold || (m.only && !m.only.includes(s.id))) continue;
      if (m.only) s.hopLeft = HOP_MS;
      s.mood = m.mood; s.moodLeft = m.ms; s.hold = m.hold;
      if (s.id === 'belang' && m.mood === 'happy') s.mood = 'calm'; // kucing tetap kalem saat menang
      s.img.setTexture(spriteKey('npc', s.id, variantOf(s.mood, false)));
    }
  }

  update(now: number, dt: number, policy: MotionPolicy, paused: boolean): void {
    for (const s of this.slots) {
      if (!paused && !s.hold && s.moodLeft > 0) {
        s.moodLeft -= dt;
        if (s.moodLeft <= 0) { s.mood = 'calm'; s.img.setTexture(spriteKey('npc', s.id, 'normal')); }
      }
      const blinking = policy.ambientMotion && s.mood === 'calm' && now >= s.blinkAt;
      if (blinking && s.blinkUntil === 0) { s.blinkUntil = now + 140; s.img.setTexture(spriteKey('npc', s.id, 'blink')); }
      if (s.blinkUntil && now >= s.blinkUntil) { s.blinkUntil = 0; s.blinkAt = now + 2200 + Math.random() * 3200; s.img.setTexture(spriteKey('npc', s.id, variantOf(s.mood, false))); }
      // mengintip: naik-turun pelan; saat kaget bergetar kecil (hanya jika gerak diizinkan)
      let dy = 0;
      if (policy.ambientMotion && !paused) {
        const peek = 0.5 + 0.5 * Math.sin(now / 1700 + s.phase);
        dy = -this.l.ch * 0.05 * peek + (s.mood === 'scared' ? Math.sin(now / 45) * 1.2 : 0);
        if (s.hopLeft > 0) { s.hopLeft -= dt; dy -= Math.sin(Math.PI * (1 - Math.max(0, s.hopLeft) / HOP_MS)) * this.l.ch * 0.2; }
      } else s.hopLeft = 0;
      s.img.setY(s.baseY + dy);
    }
  }

  destroy(): void { this.slots.forEach((s) => s.img.destroy()); this.slots = []; }
}
