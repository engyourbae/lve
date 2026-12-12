import { SPRITE_ANCHOR, SPRITE_RENDER_SCALE, SPRITE_SIZE } from '../data/visual';
import { PLANTS, PLANT_BY_ID, type PlantId } from '../data/plants';
import { ZOMBIES, ZOMBIE_BY_ID, type ZombieId } from '../data/zombies';
import { NPCS, NPC_BY_ID, type NpcId } from '../data/npcs';
import { drawNpc } from './drawNpcs';
import { drawPlant } from './drawPlants';
import { drawArmorPart, drawZombie, type ArmorStage } from './drawZombies';
import { overrideImage } from './overrides';
import { shadowBlob } from './primitives';

export type SpriteKind = 'plant' | 'zombie' | 'npc';
export type SpriteVariant = 'normal' | 'blink' | 'dead' | 'crack1' | 'crack2' | 'bare' | 'happy' | 'scared' | 'sad' | 'eat' | 'hurt';

export const spriteKey = (kind: SpriteKind, id: string, v: SpriteVariant = 'normal') => `${kind}:${id}:${v}`;

const cache = new Map<string, HTMLCanvasElement>();

export function canRender(): boolean {
  return typeof document !== 'undefined' && !!document.createElement('canvas').getContext;
}

/** Render sprite 128x128 (logis) pada skala 2x. Hasil di-cache. */
export function renderSprite(kind: SpriteKind, id: string, variant: SpriteVariant = 'normal'): HTMLCanvasElement {
  const key = spriteKey(kind, id, variant);
  const hit = cache.get(key);
  if (hit) return hit;
  const f = spriteFrame(kind, id);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = f.side * SPRITE_RENDER_SCALE;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.scale(SPRITE_RENDER_SCALE, SPRITE_RENDER_SCALE);
  c.translate?.(-f.x, -f.y);
  c.lineJoin = 'round'; c.lineCap = 'round';
  paint(c, kind, id, variant);
  cache.set(key, canvas);
  return canvas;
}

/** Margin gambar di sekeliling kotak 128 saat mengukur. */
const PAD = 96;
const MARGIN = 4;
/** Bingkai per karakter dalam koordinat logis 128; titik pijak tetap (64, 118). */
export interface Frame {
  x: number; y: number; side: number; anchorX: number; anchorY: number; figureH: number;
  /** Kotak batas gabungan semua pose (koordinat logis 128; titik pijak = (64, 118)). Dipakai QA untuk kotak tampil. */
  bx0: number; bx1: number; by0: number; by1: number;
}
const frames = new Map<string, Frame>();
const wide = new Map<string, HTMLCanvasElement>();

function paintWide(kind: SpriteKind, id: string, variant: SpriteVariant): HTMLCanvasElement {
  const key = spriteKey(kind, id, variant);
  const hit = wide.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = (SPRITE_SIZE + PAD * 2) * SPRITE_RENDER_SCALE;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.scale(SPRITE_RENDER_SCALE, SPRITE_RENDER_SCALE);
  c.translate(PAD, PAD);
  c.lineJoin = 'round'; c.lineCap = 'round';
  paint(c, kind, id, variant);
  wide.set(key, canvas);
  return canvas;
}

function paint(c: CanvasRenderingContext2D, kind: SpriteKind, id: string, variant: SpriteVariant): void {
  // NPC: bila hanya npc-<id>.png yang disediakan, dipakai untuk semua ekspresi
  // Stage 09-V2: tanaman punya ekspresi tambahan (happy/scared/dead). PNG lama (normal/blink) tetap dipakai untuk ekspresi yang belum disediakan.
  // Stage 09-V3: zombie punya ekspresi tambahan (eat/hurt); PNG lama `zombie-<id>.png` dipakai bila PNG ekspresinya tidak ada.
  const zFace = kind === 'zombie' && (variant === 'eat' || variant === 'hurt');
  const art = overrideImage(`${kind}-${id}${variant === 'normal' ? '' : `-${variant}`}`)
    ?? (kind === 'npc' ? overrideImage(`npc-${id}`) : (kind === 'plant' && variant !== 'normal') || zFace ? overrideImage(`${kind}-${id}`) : undefined);
  if (art) { c.drawImage(art, 0, 0, SPRITE_SIZE, SPRITE_SIZE); return; }
  if (kind === 'npc') {
    const d = NPC_BY_ID.get(id as NpcId);
    if (!d) throw new Error(`NPC tidak dikenal: ${id}`);
    const mood = variant === 'happy' || variant === 'scared' || variant === 'sad' ? variant : 'calm';
    drawNpc(c, d, mood, variant === 'blink');
  } else if (kind === 'plant') {
    const d = PLANT_BY_ID.get(id as PlantId);
    if (!d) throw new Error(`Tanaman tidak dikenal: ${id}`);
    drawPlant(c, d, variant === 'blink' || variant === 'happy' || variant === 'scared' || variant === 'dead' ? variant : 'normal');
  } else {
    const d = ZOMBIE_BY_ID.get(id as ZombieId);
    if (!d) throw new Error(`Zombie tidak dikenal: ${id}`);
    const arm: ArmorStage = variant === 'crack1' ? 1 : variant === 'crack2' ? 2 : variant === 'bare' ? 3 : 0;
    drawZombie(c, d, variant === 'dead' ? 'dead' : variant === 'eat' ? 'eat' : variant === 'hurt' ? 'hurt' : 'normal', arm);
  }
}

/** Kotak batas piksel buram (alpha > 8) dalam piksel kanvas; null bila kosong. */
export function alphaBounds(canvas: HTMLCanvasElement): { x0: number; y0: number; x1: number; y1: number } | null {
  const c = canvas.getContext('2d');
  if (!c?.getImageData) return null;
  const { width: w, height: h } = canvas;
  const d = c.getImageData(0, 0, w, h)?.data;
  if (!d) return null;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]! <= 8) continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    y1 = y;
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

/** Bingkai = gabungan kotak batas semua pose karakter, sehingga pergantian pose tidak menggeser figur. */
export function spriteFrame(kind: SpriteKind, id: string): Frame {
  const key = `${kind}:${id}`;
  const hit = frames.get(key);
  if (hit) return hit;
  if (!document.createElement('canvas').getContext('2d')?.getImageData?.(0, 0, 1, 1)?.data) {
    return { x: 0, y: 0, side: SPRITE_SIZE, anchorX: SPRITE_ANCHOR.x, anchorY: SPRITE_ANCHOR.y, figureH: SPRITE_ANCHOR.y * SPRITE_SIZE, bx0: 0, bx1: SPRITE_SIZE, by0: 0, by1: SPRITE_SIZE };
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const variants = ALL_SPRITES.find((s) => s.kind === kind && s.id === id)?.variants ?? ['normal'];
  for (const v of variants) {
    let b: ReturnType<typeof alphaBounds> = null;
    try { b = alphaBounds(paintWide(kind, id, v)); } catch { /* tanpa canvas 2D (tes): bingkai standar */ }
    if (!b) continue;
    x0 = Math.min(x0, b.x0 / SPRITE_RENDER_SCALE - PAD); x1 = Math.max(x1, b.x1 / SPRITE_RENDER_SCALE - PAD);
    y0 = Math.min(y0, b.y0 / SPRITE_RENDER_SCALE - PAD); y1 = Math.max(y1, b.y1 / SPRITE_RENDER_SCALE - PAD);
  }
  let x = 0, y = 0, side = SPRITE_SIZE;
  const fits = !(x0 < MARGIN || y0 < MARGIN || x1 > SPRITE_SIZE - MARGIN || y1 > SPRITE_SIZE - MARGIN);
  if (!fits) {
    y = Math.floor(Math.min(y0 - MARGIN, 0));
    const half = Math.max(64 - x0, x1 - 64) + MARGIN;
    side = Math.ceil(Math.max(SPRITE_SIZE, half * 2, Math.max(y1 + MARGIN, SPRITE_SIZE) - y));
    x = 64 - side / 2;
  }
  const footY = SPRITE_ANCHOR.y * SPRITE_SIZE;
  const f: Frame = { x, y, side, anchorX: (64 - x) / side, anchorY: (footY - y) / side, figureH: Number.isFinite(y0) ? footY - y0 : footY,
    bx0: Number.isFinite(x0) ? x0 : 0, bx1: Number.isFinite(x1) ? x1 : SPRITE_SIZE, by0: Number.isFinite(y0) ? y0 : 0, by1: Number.isFinite(y1) ? y1 : SPRITE_SIZE };
  if (Number.isFinite(y0)) frames.set(key, f);
  return f;
}

/** Untuk QA: jarak minimum (px kanvas) piksel buram ke tepi, per karakter dan pose. */
export function auditSprites(): { key: string; side: number; over128: number; margin: number }[] {
  return ALL_SPRITES.flatMap((s) => s.variants.map((v) => {
    const cv = renderSprite(s.kind, s.id, v), b = alphaBounds(cv)!, f = spriteFrame(s.kind, s.id);
    const o = alphaBounds(paintWide(s.kind, s.id, v))!, k = SPRITE_RENDER_SCALE;
    const over128 = Math.max(0, PAD - o.x0 / k, PAD - o.y0 / k, o.x1 / k - PAD - SPRITE_SIZE, o.y1 / k - PAD - SPRITE_SIZE);
    return { key: spriteKey(s.kind, s.id, v), side: f.side, over128, margin: Math.min(b.x0, b.y0, cv.width - b.x1, cv.height - b.y1) };
  }));
}

export function spriteDataUrl(kind: SpriteKind, id: string, variant: SpriteVariant = 'normal'): string {
  return renderSprite(kind, id, variant).toDataURL('image/png');
}

export const SHADOW_KEY = 'fx:shadow';
export function renderShadow(): HTMLCanvasElement {
  const hit = cache.get(SHADOW_KEY);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE * 2; canvas.height = 40;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  shadowBlob(c, SPRITE_SIZE / 2, 10, 52);
  cache.set(SHADOW_KEY, canvas);
  return canvas;
}

/** Zombie berarmor memakai tahap kerusakan visual: utuh → retak → retak parah → lepas ('bare'). */
export const ARMORED: ReadonlySet<string> = new Set(['budi', 'tono']);

export const ALL_SPRITES: readonly { kind: SpriteKind; id: string; variants: readonly SpriteVariant[] }[] = [
  ...PLANTS.map((p) => ({ kind: 'plant' as const, id: p.id, variants: ['normal', 'blink', 'happy', 'scared', 'dead'] as const })),
  ...NPCS.map((n) => ({ kind: 'npc' as const, id: n.id, variants: ['normal', 'blink', 'happy', 'scared', 'sad'] as const })),
  // Stage 09-V3: zombie tanpa armor punya ekspresi 'eat' (menggigit/makan) dan 'hurt' (terkena serangan); zombie berarmor tetap memakai tahap armor.
  ...ZOMBIES.map((z) => ({ kind: 'zombie' as const, id: z.id, variants: (ARMORED.has(z.id) ? ['normal', 'dead', 'crack1', 'crack2', 'bare'] : ['normal', 'dead', 'eat', 'hurt']) as readonly SpriteVariant[] }))
];

/** Apakah karakter punya gambar untuk ekspresi/tahap `v`? */
export function hasVariant(kind: SpriteKind, id: string, v: SpriteVariant): boolean {
  return ALL_SPRITES.some((s) => s.kind === kind && s.id === id && s.variants.includes(v));
}

export const partKey = (id: string): string => `part:${id}`;
/** Pecahan armor terpisah (perisai/pelat) untuk efek lepas. */
export function renderPart(id: string): HTMLCanvasElement {
  const key = partKey(id);
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE_SIZE * SPRITE_RENDER_SCALE;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.scale(SPRITE_RENDER_SCALE, SPRITE_RENDER_SCALE); c.lineJoin = 'round'; c.lineCap = 'round';
  const d = ZOMBIE_BY_ID.get(id as ZombieId);
  if (d) drawArmorPart(c, d);
  cache.set(key, canvas);
  return canvas;
}
