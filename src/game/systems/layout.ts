import { GRID } from '../data/visual';

export interface BoardLayout {
  width: number; height: number;
  cell: number;
  x0: number; y0: number;       // pojok kiri-atas petak (kolom 0, baris 0)
  houseW: number; spawnW: number;
  cols: number; rows: number;
  boardW: number; boardH: number;
}

const MIN_CELL = 20;

/** Hitung geometri papan dari ukuran viewport. Fungsi murni → mudah diuji. */
export function computeLayout(width: number, height: number): BoardLayout {
  const w = Math.max(1, width), h = Math.max(1, height);
  const totalCols = GRID.houseCols + GRID.cols + GRID.spawnCols;
  const totalRows = GRID.rows + GRID.topPad + 0.35;
  const cell = Math.max(MIN_CELL, Math.floor(Math.min(w / totalCols, h / totalRows)));
  const boardW = cell * GRID.cols, boardH = cell * GRID.rows;
  const left = (w - cell * totalCols) / 2;
  const x0 = Math.round(left + cell * GRID.houseCols);
  const top = (h - cell * totalRows) / 2;
  const y0 = Math.round(top + cell * GRID.topPad);
  return { width: w, height: h, cell, x0, y0, houseW: cell * GRID.houseCols, spawnW: cell * GRID.spawnCols,
    cols: GRID.cols, rows: GRID.rows, boardW, boardH };
}

export interface CellRef { row: number; col: number }

export function cellRect(l: BoardLayout, row: number, col: number): { x: number; y: number; w: number; h: number } {
  return { x: l.x0 + col * l.cell, y: l.y0 + row * l.cell, w: l.cell, h: l.cell };
}

export function cellCenter(l: BoardLayout, row: number, col: number): { x: number; y: number } {
  return { x: l.x0 + (col + 0.5) * l.cell, y: l.y0 + (row + 0.5) * l.cell };
}

export function pointToCell(l: BoardLayout, x: number, y: number): CellRef | null {
  const col = Math.floor((x - l.x0) / l.cell), row = Math.floor((y - l.y0) / l.cell);
  if (col < 0 || row < 0 || col >= l.cols || row >= l.rows) return null;
  return { row, col };
}
