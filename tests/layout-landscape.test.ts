import { describe, it, expect } from 'vitest';
import { computeLayout } from '../src/game/systems/layout';

const TOPBAR = 56; // sama dengan .topbar di main.css

describe('layout landscape', () => {
  it.each([[800, 360], [915, 412], [1280, 720]])('%i×%i: papan muat, besar, mudah disentuh', (w, h) => {
    const l = computeLayout(w, h - TOPBAR);
    expect(l.cell).toBeGreaterThanOrEqual(48);
    expect(l.x0 - l.houseW).toBeGreaterThanOrEqual(-1);
    expect(l.x0 + l.boardW + l.spawnW).toBeLessThanOrEqual(w + 1);
    expect(l.y0 + l.boardH).toBeLessThanOrEqual(h - TOPBAR);
    expect(l.boardH / h).toBeGreaterThan(0.75);
  });
});
