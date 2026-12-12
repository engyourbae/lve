/** Konstanta visual bersama (Phaser + DOM). Warna Phaser memakai CSS string agar satu sumber. */
export const SPRITE_SIZE = 128;          // kanvas logis sprite standar (px)
export const SPRITE_RENDER_SCALE = 2;    // render 2x agar tajam saat diperkecil
export const SPRITE_ANCHOR = { x: 0.5, y: 118 / 128 } as const; // titik kontak tanah

export const GRID = { cols: 9, rows: 5, houseCols: 1.3, spawnCols: 1.1, topPad: 0.15 } as const;

export interface Hitbox { x: number; y: number; w: number; h: number } // koordinat kanvas 128
export type AnimState = 'idle' | 'walk' | 'attack' | 'hurt' | 'die' | 'grow';

export interface AnimSpec {
  idleBob: number;     // amplitudo naik-turun (px kanvas)
  idleSway: number;    // derajat goyang
  period: number;      // ms per siklus
  blinkEvery: [number, number]; // ms min..max
}
