import type Phaser from 'phaser';
import { hopLift } from '../systems/motion';
import { ZOMBIE_COMBAT_BY_ID } from '../data/combat';
import type { Actor } from '../entities/Actor';
import type { ZombieEntity, EntityId } from '../sim/types';
import type { BoardLayout } from '../systems/layout';
import type { FxPool } from '../systems/fxPool';
import type { SpriteVariant } from '../art/sprites';
import { partKey } from '../art/sprites';

/** Tahap armor dari sisa HP armor: 0 utuh · 1 retak · 2 retak parah · 3 lepas. */
export function armorStage(guardHp: number | undefined, max: number): 0 | 1 | 2 | 3 {
  const r = (guardHp ?? 0) / max;
  return r <= 0 ? 3 : r < 0.34 ? 2 : r < 0.67 ? 1 : 0;
}
const VARIANT: Record<number, SpriteVariant> = { 0: 'normal', 1: 'crack1', 2: 'crack2', 3: 'bare' };

interface Snap { row: number; uses: number; stage: number; stun: number; dust: number; steam: number }
interface Hop { t: number; from: number; to: number }
interface Debris { img: Phaser.GameObjects.Image; vx: number; vy: number; vr: number; life: number; spin: number; base: number }

const HOP_MS = 380;
const MAX_DEBRIS = 8;
const smooth = (k: number) => k * k * (3 - 2 * k);

/**
 * Efek visual khusus kemampuan zombie. Murni membaca keadaan simulasi (tanpa mengubahnya):
 * armor retak→lepas, lompat lajur (Roni), menggali (Dedi), seruan (Siti), lemparan (Agus),
 * aura (Pak RT), amarah (Bang Jago), hentakan (Bos Kampung), pusing (stun).
 */
export class ZombieFx {
  private snaps = new Map<EntityId, Snap>();
  private hops = new Map<EntityId, Hop>();
  private debris: Debris[] = [];
  private rings: { x: number; y: number; t: number; max: number; color: number; r1: number }[] = [];

  constructor(private scene: Phaser.Scene, private fx: FxPool) {}

  forget(id: EntityId): void { this.snaps.delete(id); this.hops.delete(id); }
  clear(): void { this.snaps.clear(); this.hops.clear(); this.debris.forEach((d) => d.img.destroy()); this.debris = []; this.rings = []; }

  /** Cincin gelombang (seruan, hentakan, ...) yang digambar di draw(). */
  ring(x: number, y: number, r1: number, color: number, ms = 520): void { if (this.rings.length < 10) this.rings.push({ x, y, t: 0, max: ms, color, r1 }); }

  private shard(a: Actor, l: BoardLayout, id: string, reduced: boolean, full: boolean): void {
    this.fx.burst(a.px, a.py - l.cell * 0.55, { tint: id === 'tono' ? 0xc7ced6 : 0xd8b36a, count: full ? 12 : 6, speed: l.cell * 1.5, size: l.cell * 0.22, life: 520, gravity: l.cell * 3, tex: 'shard' }, reduced);
    if (!full || reduced) return;
    if (this.debris.length >= MAX_DEBRIS) this.debris.shift()?.img.destroy();
    const img = this.scene.add.image(a.px, a.py - l.cell * 0.55, partKey(id)).setDepth(41).setDisplaySize(l.cell * 0.9, l.cell * 0.9);
    this.debris.push({ img, vx: l.cell * (0.9 + Math.random() * 0.8), vy: -l.cell * 2.6, vr: 5 + Math.random() * 4, life: 900, spin: 0, base: img.scaleX });
  }

  /** Dipanggil tiap frame untuk tiap zombie hidup. Mengembalikan true bila Actor sedang diatur oleh lompatan lajur. */
  update(z: ZombieEntity, a: Actor, l: BoardLayout, foot: (row: number) => number, now: number, dt: number, reduced: boolean): void {
    const def = ZOMBIE_COMBAT_BY_ID.get(z.zid);
    const ab = def?.ability;
    let s = this.snaps.get(z.id);
    const stageNow = ab && (ab.kind === 'shield' || ab.kind === 'armor') ? armorStage(z.guardHp, ab.hp) : 0;
    if (!s) { s = { row: z.row, uses: z.uses ?? 0, stage: stageNow, stun: z.stun ?? 0, dust: 0, steam: 0 }; this.snaps.set(z.id, s); a.setVariant(VARIANT[stageNow]!); }

    // --- armor: retak → lepas ---
    if (stageNow !== s.stage) {
      const up = stageNow > s.stage;
      s.stage = stageNow; a.setVariant(VARIANT[stageNow]!);
      if (up) { this.shard(a, l, z.zid, reduced, stageNow === 3); a.play('hurt', now); }
    }

    // --- lompat lajur (Roni) ---
    if (z.row !== s.row) {
      s.row = z.row;
      if (reduced) { // reduced motion: pindah lajur seketika, tanpa lompatan beranimasi
        a.setFootY(foot(z.row)); a.bonus.dy = 0; a.setDepth(10 + z.row + 0.2);
      } else {
        this.hops.set(z.id, { t: 0, from: a.py, to: foot(z.row) });
        a.setDepth(10 + Math.max(z.row, Math.round((a.py - l.y0) / l.ch - 0.5)) + 0.2);
        this.fx.burst(a.px, a.py, { tint: 0xcfe8b0, count: 6, speed: l.cell * 0.9, size: l.cell * 0.2, life: 380 }, false);
      }
    }
    const hop = this.hops.get(z.id);
    if (hop) {
      hop.t += dt;
      const k = Math.min(1, hop.t / HOP_MS);
      a.setFootY(hop.from + (hop.to - hop.from) * smooth(k));
      a.bonus.dy = hopLift(k, reduced);
      if (k >= 1) { this.hops.delete(z.id); a.bonus.dy = 0; a.setFootY(hop.to); a.setDepth(10 + z.row + 0.2); }
    }

    // --- seruan Siti: tiap kali memanggil rekan ---
    if ((z.uses ?? 0) !== s.uses) {
      if (ab?.kind === 'summon' && (z.uses ?? 0) > s.uses) { a.play('attack', now); this.ring(a.px - l.cw * 0.2, a.py - l.cell * 0.7, l.cell * 1.3, 0xff7ad9, 620); this.ring(a.px - l.cw * 0.2, a.py - l.cell * 0.7, l.cell * 0.9, 0xffd24a, 480); }
      if (ab?.kind === 'burrow' && (z.uses ?? 0) > s.uses) this.fx.burst(a.px, a.py, { tint: 0x8a5a34, count: 14, speed: l.cell * 1.6, size: l.cell * 0.26, life: 560, gravity: l.cell * 3, tex: 'dust' }, reduced);
      s.uses = z.uses ?? 0;
    }

    // --- stun: menggali (Dedi) setengah terkubur; lainnya pusing ---
    const stunned = (z.stun ?? 0) > 0;
    if (ab?.kind === 'burrow' && stunned) {
      a.bonus.dy = reduced ? 8 : 20; a.bonus.sy = 0.62; a.bonus.sx = 1.08;
      s.dust -= dt; if (s.dust <= 0) { s.dust = 170; this.fx.burst(a.px, a.py - l.cell * 0.05, { tint: 0x8a5a34, count: 3, speed: l.cell * 0.9, size: l.cell * 0.2, life: 380, gravity: l.cell * 2, tex: 'dust' }, reduced); }
    } else if (ab?.kind === 'burrow' && s.stun > 0) {
      a.bonus.dy = 0; a.bonus.sy = 1; a.bonus.sx = 1;
      this.fx.burst(a.px, a.py - l.cell * 0.1, { tint: 0x8a5a34, count: 10, speed: l.cell * 1.5, size: l.cell * 0.24, life: 520, gravity: l.cell * 3, tex: 'dust' }, reduced);
    }
    s.stun = z.stun ?? 0;

    // --- aba-aba hentakan Bos Kampung ---
    if (ab?.kind === 'slam' && !stunned && !this.hops.has(z.id)) {
      const wind = (z.cd ?? ab.every) < 1.1;
      a.bonus.dy = wind && !reduced ? -10 - Math.sin(now / 60) * 1.5 : 0; a.bonus.sy = wind ? 1.07 : 1; a.bonus.sx = wind ? 0.95 : 1;
    }

    // --- amarah Bang Jago ---
    if (ab?.kind === 'rage') {
      const raging = z.hp <= z.maxHp * ab.below;
      a.tintMul = raging ? 0xff9a8a : null;
      if (raging && !reduced) { s.steam -= dt; if (s.steam <= 0) { s.steam = 420; this.fx.burst(a.px, a.py - l.cell * 1.0, { tint: 0xffffff, count: 2, speed: l.cell * 0.5, size: l.cell * 0.26, life: 520, gravity: -l.cell * 0.8 }, false); } }
    }

    // --- debu langkah makhluk besar ---
    if (!reduced && (z.zid === 'joko' || z.zid === 'boskampung') && z.eating === null && !stunned) {
      s.dust -= dt; if (s.dust <= 0) { s.dust = z.zid === 'boskampung' ? 650 : 760; this.fx.burst(a.px + l.cell * 0.2, a.py, { tint: 0xe2d2a6, count: 3, speed: l.cell * 0.7, size: l.cell * 0.3, life: 420, tex: 'dust' }, false); }
    }
  }

  /** Gambar penanda di atas tanah (aura, peringatan hentakan, bintang pusing, cincin). `m` sudah di-clear. */
  draw(m: Phaser.GameObjects.Graphics, zombies: Iterable<ZombieEntity>, actorOf: (id: EntityId) => Actor | undefined, l: BoardLayout, now: number, reduced: boolean): void {
    for (const z of zombies) {
      if (z.life !== 'alive') continue;
      const a = actorOf(z.id); if (!a) continue;
      const ab = ZOMBIE_COMBAT_BY_ID.get(z.zid)?.ability;
      if (ab?.kind === 'aura') { // lingkaran semangat Pak RT
        const p = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(now / 320);
        m.fillStyle(0xffd24a, 0.1 + 0.07 * p).fillEllipse(a.px, a.py, ab.range * 2 * l.cw, l.ch * 0.9);
        m.lineStyle(2.5, 0xffd24a, 0.55 + 0.3 * p).strokeEllipse(a.px, a.py, ab.range * 2 * l.cw, l.ch * 0.9);
      }
      if (ab?.kind === 'slam' && (z.cd ?? 99) < 1.1 && !(z.stun ?? 0)) { // peringatan hentakan
        const p = 0.5 + 0.5 * Math.sin(now / 70);
        m.lineStyle(4, 0xff3b3b, 0.45 + 0.4 * p).strokeEllipse(a.px, a.py, l.cw * 2.2, l.ch * 0.7);
      }
      if ((z.stun ?? 0) > 0 && ab?.kind !== 'burrow') { // bintang pusing berputar
        for (let i = 0; i < 3; i++) {
          const ang = (reduced ? 0 : now / 260) + (i * Math.PI * 2) / 3;
          m.fillStyle(0xffe066, 1).fillCircle(a.px + Math.cos(ang) * l.cell * 0.3, a.py - a.displaySize * 0.88 + Math.sin(ang) * l.cell * 0.08, Math.max(2.5, l.cell * 0.06));
        }
      }
    }
    for (const r of this.rings) {
      const k = Math.min(1, r.t / r.max);
      m.lineStyle(Math.max(2, l.cell * 0.07) * (1 - k * 0.6), r.color, 1 - k).strokeCircle(r.x, r.y, r.r1 * (0.2 + 0.8 * k));
    }
  }

  /** Perbarui pecahan armor & cincin. */
  tick(dt: number, l: BoardLayout, frozen: boolean): void {
    if (frozen) return;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]!;
      d.life -= dt; d.vy += l.cell * 7 * dt / 1000;
      d.img.x += d.vx * dt / 1000; d.img.y += d.vy * dt / 1000; d.spin += d.vr * dt / 1000; d.img.scaleX = d.base * Math.cos(d.spin);
      d.img.setAlpha(Math.max(0, Math.min(1, d.life / 350)));
      if (d.life <= 0) { d.img.destroy(); this.debris.splice(i, 1); }
    }
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.max);
  }

  destroy(): void { this.clear(); }
}
