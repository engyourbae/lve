import { describe, it, expect } from 'vitest';
import { computeLayout } from '../src/game/systems/layout';

// Area bermain = seluruh layar (HUD melayang di atas kanvas), jadi layout dihitung dari ukuran penuh.
describe('layout landscape (Stage 05C): papan penuh di semua ukuran target', () => {
  it.each([[844, 350], [800, 360], [915, 412], [1280, 720]])('%i×%i: papan muat, besar, mudah disentuh', (w, h) => {
    const l = computeLayout(w, h);
    expect(l.ch).toBeGreaterThanOrEqual(48);
    expect(l.cw).toBeGreaterThanOrEqual(48);
    expect(l.y0).toBeGreaterThanOrEqual(l.hudTop);                      // papan tidak tertimpa bar kartu
    expect(l.y0 + l.boardH).toBeLessThanOrEqual(h - l.bottomPad + 1);   // dan tidak menimpa bar progres
    expect(l.x0 + l.boardW + l.spawnW).toBeLessThanOrEqual(w + 1);
    expect(l.x0).toBeGreaterThanOrEqual(l.ch * 0.85);                   // teras Wak We cukup lebar untuk gerobak
    expect(l.boardH / h).toBeGreaterThan(0.72);
    expect(l.boardW / w).toBeGreaterThan(0.68);                         // papan mengisi lebar, bukan pulau kecil
  });
});
