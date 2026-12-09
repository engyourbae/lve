import { SPRITE_RENDER_SCALE, SPRITE_SIZE } from '../data/visual';
import { PLANTS, PLANT_BY_ID, type PlantId } from '../data/plants';
import { ZOMBIES, ZOMBIE_BY_ID, type ZombieId } from '../data/zombies';
import { drawPlant } from './drawPlants';
import { drawZombie } from './drawZombies';
import { shadowBlob } from './primitives';

export type SpriteKind = 'plant' | 'zombie';
export type SpriteVariant = 'normal' | 'blink' | 'dead';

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
  if (kind === 'plant') {
    const d = PLANT_BY_ID.get(id as PlantId);
    if (!d) throw new Error(`Tanaman tidak dikenal: ${id}`);
    drawPlant(c, d, variant === 'blink');
  } else {
    const d = ZOMBIE_BY_ID.get(id as ZombieId);
    if (!d) throw new Error(`Zombie tidak dikenal: ${id}`);
    drawZombie(c, d, variant === 'dead');
  }
  cache.set(key, canvas);
  return canvas;
}

export function spriteDataUrl(kind: SpriteKind, id: string): string {
  return renderSprite(kind, id).toDataURL('image/png');
}

export const SHADOW_KEY = 'fx:shadow';
export function renderShadow(): HTMLCanvasElement {
  const hit = cache.get(SHADOW_KEY);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE * 2; canvas.height = 40;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  shadowBlob(c, SPRITE_SIZE / 2, 10, 46);
  cache.set(SHADOW_KEY, canvas);
  return canvas;
}

export const ALL_SPRITES: readonly { kind: SpriteKind; id: string; variants: readonly SpriteVariant[] }[] = [
  ...PLANTS.map((p) => ({ kind: 'plant' as const, id: p.id, variants: ['normal', 'blink'] as const })),
  ...ZOMBIES.map((z) => ({ kind: 'zombie' as const, id: z.id, variants: ['normal', 'dead'] as const }))
];
