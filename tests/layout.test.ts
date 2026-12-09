import { describe, it, expect } from 'vitest';
import { computeLayout, cellRect, cellCenter, pointToCell } from '../src/game/systems/layout';

const sizes: [number, number][] = [[360, 520], [800, 360], [1440, 700], [320, 200], [2000, 1000]];

describe('layout papan', () => {
  it.each(sizes)('papan muat di viewport %i×%i', (w, h) => {
    const l = computeLayout(w, h);
    expect(l.x0).toBeGreaterThanOrEqual(0);
    if (l.cell > 20) { // di atas ukuran minimum, harus muat penuh
      expect(l.x0 + l.boardW).toBeLessThanOrEqual(w);
      expect(l.y0 + l.boardH).toBeLessThanOrEqual(h);
    }
    expect(l.cols).toBe(9); expect(l.rows).toBe(5);
  });
  it('titik ↔ petak konsisten untuk seluruh 45 petak', () => {
    const l = computeLayout(1000, 640);
    for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) {
      const ctr = cellCenter(l, r, c);
      expect(pointToCell(l, ctr.x, ctr.y)).toEqual({ row: r, col: c });
      const rc = cellRect(l, r, c);
      expect(rc.w).toBe(l.cell);
    }
  });
  it('titik di luar papan mengembalikan null', () => {
    const l = computeLayout(1000, 640);
    expect(pointToCell(l, l.x0 - 1, l.y0 + 5)).toBeNull();
    expect(pointToCell(l, l.x0 + l.boardW + 1, l.y0 + 5)).toBeNull();
    expect(pointToCell(l, l.x0 + 5, l.y0 + l.boardH + 1)).toBeNull();
  });
  it('ukuran nol/negatif tidak menghasilkan NaN', () => {
    const l = computeLayout(0, -5);
    expect(Number.isFinite(l.cell) && Number.isFinite(l.x0) && Number.isFinite(l.y0)).toBe(true);
  });
});
