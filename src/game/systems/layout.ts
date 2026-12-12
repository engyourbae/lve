import { GRID } from '../data/visual';

/**
 * Geometri papan. Petak TIDAK harus persegi: tinggi lajur (`ch`) menyesuaikan tinggi layar dan
 * lebar kolom (`cw`) menyesuaikan lebar layar, dibatasi rasio agar sprite tidak terlihat gepeng.
 * `cell` = satuan ukuran sprite = tinggi lajur.
 */
export interface BoardLayout {
  width: number; height: number;
  /** satuan ukuran sprite/efek (= tinggi lajur) */
  cell: number;
  cw: number; ch: number;
  x0: number; y0: number;       // pojok kiri-atas petak (kolom 0, baris 0)
  houseW: number; spawnW: number;
  cols: number; rows: number;
  boardW: number; boardH: number;
  /** tinggi bar kartu di atas (px CSS) dan sisa ruang bawah */
  hudTop: number; bottomPad: number;
}

export const MIN_CH = 24;
/** Rasio lebar:tinggi petak maksimum. Di atas ini sisa lebar dipakai teras rumah & halaman kanan. */
export const MAX_CELL_RATIO = 1.32;
const MIN_CELL_RATIO = 0.8;

/** Tinggi bar kartu (px). Rumus yang sama dipakai CSS lewat clamp(44px, 15.5dvh, 72px). */
export function hudTopFor(height: number): number {
  return Math.max(44, Math.min(72, Math.round(Math.max(1, height) * 0.155)));
}
/** Tinggi bar progres kanan-bawah (px). Rumus yang sama dengan CSS: clamp(18px, hud*0.4, 26px). */
export function progressBarHeightFor(height: number): number {
  return Math.max(18, Math.min(26, hudTopFor(height) * 0.4));
}
/** Ruang bawah papan: bar progres + 2px napas, agar bar tidak pernah menutupi petak/zombie lajur terbawah (temuan uji HP 844×350). */
export function bottomPadFor(height: number): number {
  return Math.ceil(progressBarHeightFor(height)) + 2;
}

/** Hitung geometri papan dari ukuran viewport. Fungsi murni → mudah diuji. */
export function computeLayout(width: number, height: number): BoardLayout {
  const w = Math.max(1, width), h = Math.max(1, height);
  const hudTop = hudTopFor(h), bottomPad = bottomPadFor(h);
  const top = hudTop + 8;
  const ch = Math.max(MIN_CH, Math.floor((h - top - bottomPad) / (GRID.rows + GRID.topPad)));
  // sisakan minimal 1.2 lajur untuk teras dan 0.7 untuk halaman kanan (zombie muncul dari sini)
  const sideMin = ch * 1.9;
  const cwFit = Math.floor((w - sideMin) / GRID.cols);
  const cw = Math.max(Math.round(ch * MIN_CELL_RATIO), Math.min(Math.floor(ch * MAX_CELL_RATIO), cwFit));
  const boardW = cw * GRID.cols, boardH = ch * GRID.rows;
  const free = Math.max(0, w - boardW);
  const houseW = Math.round(free * 0.62);
  const spawnW = Math.max(0, Math.round(free - houseW));
  const x0 = houseW;
  const y0 = Math.round(top + ch * GRID.topPad + Math.max(0, (h - top - bottomPad - boardH - ch * GRID.topPad) / 2));
  return { width: w, height: h, cell: ch, cw, ch, x0, y0, houseW, spawnW, cols: GRID.cols, rows: GRID.rows, boardW, boardH, hudTop, bottomPad };
}

export interface CellRef { row: number; col: number }

export function cellRect(l: BoardLayout, row: number, col: number): { x: number; y: number; w: number; h: number } {
  return { x: l.x0 + col * l.cw, y: l.y0 + row * l.ch, w: l.cw, h: l.ch };
}

export function cellCenter(l: BoardLayout, row: number, col: number): { x: number; y: number } {
  return { x: l.x0 + (col + 0.5) * l.cw, y: l.y0 + (row + 0.5) * l.ch };
}

export function pointToCell(l: BoardLayout, x: number, y: number): CellRef | null {
  const col = Math.floor((x - l.x0) / l.cw), row = Math.floor((y - l.y0) / l.ch);
  if (col < 0 || row < 0 || col >= l.cols || row >= l.rows) return null;
  return { row, col };
}
