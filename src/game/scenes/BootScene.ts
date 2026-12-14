import Phaser from 'phaser';
import { ALL_SPRITES, ARMORED, partKey, renderPart, renderShadow, renderSprite, spriteKey, SHADOW_KEY } from '../art/sprites';
import { overrideImage } from '../art/overrides';
import { renderFxTextures } from '../art/background';
import { renderGameFxTextures } from '../art/gameFx';

function imageToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  cv.getContext('2d')?.drawImage(img, 0, 0);
  return cv;
}

/** Menghasilkan semua tekstur dari pipeline sprite (Canvas2D) lalu memulai Battlefield. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  create(): void {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    for (const s of ALL_SPRITES) {
      for (const v of s.variants) {
        const key = spriteKey(s.kind, s.id, v);
        if (!this.textures.exists(key)) this.textures.addCanvas(key, renderSprite(s.kind, s.id, v));
      }
    }
    if (!this.textures.exists(SHADOW_KEY)) this.textures.addCanvas(SHADOW_KEY, renderShadow());
    for (const id of ARMORED) if (!this.textures.exists(partKey(id))) this.textures.addCanvas(partKey(id), renderPart(id));
    for (const [k, cv] of Object.entries({ ...renderFxTextures(), ...renderGameFxTextures() })) {
      if (this.textures.exists(k)) continue;
      const png = overrideImage(k.replace(':', '-')); // mis. fx-sun.png menggantikan 'fx:sun'
      this.textures.addCanvas(k, png ? imageToCanvas(png) : cv);
    }
    // R5: lama pembuatan tekstur dari kode (ms) — dibaca tools/profile-r5.mjs lewat performance.getEntriesByName('lve:textures')
    if (typeof performance !== 'undefined' && performance.measure) { try { performance.measure('lve:textures', { start: t0, end: performance.now() }); } catch { /* tidak kritis */ } }
    this.scene.start('battlefield');
  }
}
