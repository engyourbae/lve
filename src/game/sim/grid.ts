import type { EntityId, GridCell } from './types';

/** Model papan: batas, lajur, dan okupansi petak. Satu tanaman per petak. */
export class Grid {
  private cells = new Map<number, EntityId>();
  constructor(readonly rows: number, readonly cols: number) {}

  inBounds(row: number, col: number): boolean {
    return Number.isInteger(row) && Number.isInteger(col) && row >= 0 && col >= 0 && row < this.rows && col < this.cols;
  }
  private key(row: number, col: number): number { return row * this.cols + col; }

  get(row: number, col: number): EntityId | undefined {
    return this.inBounds(row, col) ? this.cells.get(this.key(row, col)) : undefined;
  }
  isEmpty(row: number, col: number): boolean { return this.inBounds(row, col) && !this.cells.has(this.key(row, col)); }

  occupy(row: number, col: number, id: EntityId): boolean {
    if (!this.isEmpty(row, col)) return false;
    this.cells.set(this.key(row, col), id);
    return true;
  }
  release(row: number, col: number, id?: EntityId): boolean {
    if (!this.inBounds(row, col)) return false;
    const k = this.key(row, col), cur = this.cells.get(k);
    if (cur === undefined || (id !== undefined && cur !== id)) return false;
    return this.cells.delete(k);
  }
  clear(): void { this.cells.clear(); }
  get occupied(): number { return this.cells.size; }
  list(): GridCell[] { return [...this.cells.keys()].sort((a, b) => a - b).map((k) => ({ row: Math.floor(k / this.cols), col: k % this.cols })); }
}
