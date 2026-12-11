import { SPRITE_RENDER_SCALE, SPRITE_SIZE } from '../data/visual';
import { PLANTS, PLANT_BY_ID, type PlantId } from '../data/plants';
import { ZOMBIES, ZOMBIE_BY_ID, type ZombieId } from '../data/zombies';
import { NPCS, NPC_BY_ID, type NpcId } from '../data/npcs';
import { drawNpc } from './drawNpcs';
import { drawPlant } from './drawPlants';
import { drawArmorPart, drawZombie, type ArmorStage } from './drawZombies';
import { overrideImage } from './overrides';
import { shadowBlob } from './primitives';

export type SpriteKind = 'plant' | 'zombie' | 'npc';
export type SpriteVariant = 'normal' | 'blink' | 'dead' | 'crack1' | 'crack2' | 'bare' | 'happy' | 'scared' | 'sad';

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
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE_SIZE * SPRITE_RENDER_SCALE;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.scale(SPRITE_RENDER_SCALE, SPRITE_RENDER_SCALE);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // NPC: bila hanya npc-<id>.png yang disediakan, dipakai untuk semua ekspresi
  const art = overrideImage(`${kind}-${id}${variant === 'normal' ? '' : `-${variant}`}`) ?? (kind === 'npc' ? overrideImage(`npc-${id}`) : undefined);
  if (art) { c.drawImage(art, 0, 0, SPRITE_SIZE, SPRITE_SIZE); cache.set(key, canvas); return canvas; }
  if (kind === 'npc') {
    const d = NPC_BY_ID.get(id as NpcId);
    if (!d) throw new Error(`NPC tidak dikenal: ${id}`);
    const mood = variant === 'happy' || variant === 'scared' || variant === 'sad' ? variant : 'calm';
    drawNpc(c, d, mood, variant === 'blink');
  } else if (kind === 'plant') {
    const d = PLANT_BY_ID.get(id as PlantId);
    if (!d) throw new Error(`Tanaman tidak dikenal: ${id}`);
    drawPlant(c, d, variant === 'blink');
  } else {
    const d = ZOMBIE_BY_ID.get(id as ZombieId);
    if (!d) throw new Error(`Zombie tidak dikenal: ${id}`);
    const arm: ArmorStage = variant === 'crack1' ? 1 : variant === 'crack2' ? 2 : variant === 'bare' ? 3 : 0;
    drawZombie(c, d, variant === 'dead', arm);
  }
  cache.set(key, canvas);
  return canvas;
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
  ...PLANTS.map((p) => ({ kind: 'plant' as const, id: p.id, variants: ['normal', 'blink'] as const })),
  ...NPCS.map((n) => ({ kind: 'npc' as const, id: n.id, variants: ['normal', 'blink', 'happy', 'scared', 'sad'] as const })),
  ...ZOMBIES.map((z) => ({ kind: 'zombie' as const, id: z.id, variants: (ARMORED.has(z.id) ? ['normal', 'dead', 'crack1', 'crack2', 'bare'] : ['normal', 'dead']) as readonly SpriteVariant[] }))
];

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
