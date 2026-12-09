import Phaser from 'phaser';
import { ALL_SPRITES, renderShadow, renderSprite, spriteKey, SHADOW_KEY } from '../art/sprites';
import { renderFxTextures } from '../art/background';
import { renderGameFxTextures } from '../art/gameFx';

/** Menghasilkan semua tekstur dari pipeline sprite (Canvas2D) lalu memulai Battlefield. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  create(): void {
    for (const s of ALL_SPRITES) {
      for (const v of s.variants) {
        const key = spriteKey(s.kind, s.id, v);
        if (!this.textures.exists(key)) this.textures.addCanvas(key, renderSprite(s.kind, s.id, v));
      }
    }
    if (!this.textures.exists(SHADOW_KEY)) this.textures.addCanvas(SHADOW_KEY, renderShadow());
    for (const [k, cv] of Object.entries({ ...renderFxTextures(), ...renderGameFxTextures() })) if (!this.textures.exists(k)) this.textures.addCanvas(k, cv);
    this.scene.start('battlefield');
  }
}
