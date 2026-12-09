import type { EnvironmentDef } from '../data/stages';
import type { BoardLayout } from '../systems/layout';
import { cellRect } from '../systems/layout';
import { ellipse, poly, rrect, shade, INK, type Ctx } from './primitives';

/** RNG deterministik kecil agar latar konsisten antar render/resize. */
export function mulberry32(seed: number): () => number {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function palm(c: Ctx, x: number, base: number, h: number, col: string, dark: string): void {
  c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + h * 0.12, base - h * 0.5, x + h * 0.04, base - h);
  c.strokeStyle = dark; c.lineWidth = Math.max(3, h * 0.07); c.lineCap = 'round'; c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    c.save(); c.translate(x + h * 0.04, base - h); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(h * 0.22, -h * 0.1, h * 0.42, h * 0.06); c.quadraticCurveTo(h * 0.2, h * 0.02, 0, 0);
    c.fillStyle = col; c.fill(); c.restore();
  }
}

export function paintBackground(c: Ctx, l: BoardLayout, env: EnvironmentDef): void {
  const { width: W, height: H, cell, x0, y0 } = l;
  const p = env.palette;
  const rnd = mulberry32(env.id.length * 7919 + 13);
  const fenceY = y0 - cell * 0.42;

  // Langit
  const sky = c.createLinearGradient(0, 0, 0, fenceY);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(1, p.skyBottom);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);

  // Matahari / bulan
  if (env.id === 'malam') {
    ellipse(c, W * 0.8, fenceY * 0.32, cell * 0.5, cell * 0.5, '#f4f1d0', 'rgba(0,0,0,0)', 0);
    ellipse(c, W * 0.8 + cell * 0.2, fenceY * 0.32 - cell * 0.08, cell * 0.44, cell * 0.44, p.skyTop, 'rgba(0,0,0,0)', 0);
    c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.4 + rnd() * 0.6; c.fillRect(rnd() * W, rnd() * fenceY * 0.8, 1.6, 1.6); } c.globalAlpha = 1;
  } else if (env.weather !== 'rain' && env.weather !== 'mist') {
    const sx = env.id === 'belakang' ? W * 0.2 : W * 0.78;
    const sy = env.id === 'belakang' ? fenceY * 0.7 : fenceY * 0.3;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, cell * 2.2);
    g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.25, 'rgba(255,230,140,0.55)'); g.addColorStop(1, 'rgba(255,230,140,0)');
    c.fillStyle = g; c.fillRect(sx - cell * 2.4, sy - cell * 2.4, cell * 4.8, cell * 4.8);
    ellipse(c, sx, sy, cell * 0.42, cell * 0.42, '#fff4b8', 'rgba(0,0,0,0)', 0);
  }

  // Bukit jauh & pohon (parallax lapis jauh)
  c.fillStyle = shade(p.far, 0.06);
  c.beginPath(); c.moveTo(0, fenceY);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, fenceY - cell * (0.5 + 0.35 * Math.sin(x / (cell * 3.2)) + 0.2 * Math.sin(x / (cell * 1.3) + 2)));
  c.lineTo(W, fenceY); c.closePath(); c.fill();
  c.fillStyle = p.far;
  c.beginPath(); c.moveTo(0, fenceY);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, fenceY - cell * (0.25 + 0.22 * Math.sin(x / (cell * 2) + 1)));
  c.lineTo(W, fenceY); c.closePath(); c.fill();
  const palmCol = shade(p.far, -0.12), palmDark = shade(p.far, -0.25);
  for (let i = 0; i < Math.max(3, Math.round(W / (cell * 3.2))); i++) palm(c, (i + 0.3 + rnd() * 0.4) * (W / Math.max(3, Math.round(W / (cell * 3.2)))), fenceY - cell * 0.1, cell * (1.6 + rnd() * 1.1), palmCol, palmDark);

  // Tanah/rumput dasar
  const ground = c.createLinearGradient(0, fenceY, 0, H);
  ground.addColorStop(0, shade(p.grass, -0.06)); ground.addColorStop(1, shade(p.grass, -0.2));
  c.fillStyle = ground; c.fillRect(0, fenceY, W, H - fenceY);

  // Pagar bambu
  const fx0 = x0 - l.houseW * 0.2, fx1 = x0 + l.boardW + l.spawnW;
  const post = Math.max(8, cell * 0.2);
  c.fillStyle = shade(p.fence, -0.2); c.fillRect(fx0, fenceY - cell * 0.18, fx1 - fx0, cell * 0.08);
  c.fillRect(fx0, fenceY - cell * 0.02, fx1 - fx0, cell * 0.08);
  for (let x = fx0, i = 0; x < fx1; x += post * 1.25, i++) {
    if (env.bossArena && i % 5 === 3) continue; // pagar rusak di arena bos
    const h = cell * (0.55 + ((i * 37) % 7) * 0.012) * (env.bossArena && i % 4 === 1 ? 0.6 : 1);
    rrect(c, x, fenceY + cell * 0.1 - h, post, h, post / 2.6, i % 2 ? p.fence : shade(p.fence, 0.08), INK, 1.6);
    c.strokeStyle = shade(p.fence, -0.25); c.lineWidth = 1; c.beginPath(); c.moveTo(x, fenceY + cell * 0.1 - h * 0.5); c.lineTo(x + post, fenceY + cell * 0.1 - h * 0.5); c.stroke();
  }

  // Lajur tanah
  const bedPad = cell * 0.04;
  for (let r = 0; r < l.rows; r++) {
    for (let col = 0; col < l.cols; col++) {
      const rc = cellRect(l, r, col);
      const even = (r + col) % 2 === 0;
      c.fillStyle = even ? p.soilA : p.soilB;
      c.fillRect(rc.x, rc.y, rc.w, rc.h);
      c.fillStyle = 'rgba(255,255,255,0.045)'; if (even) c.fillRect(rc.x, rc.y, rc.w, rc.h * 0.5);
    }
    const ry = y0 + r * cell;
    c.strokeStyle = 'rgba(20,10,0,0.4)'; c.lineWidth = Math.max(2, cell * 0.05); c.beginPath(); c.moveTo(x0, ry + bedPad); c.lineTo(x0 + l.boardW, ry + bedPad); c.stroke();
    // rumput tipis di tepi lajur
    c.fillStyle = shade(p.grass, 0.05);
    for (let x = x0; x < x0 + l.boardW; x += cell * 0.22) { const hh = cell * (0.07 + rnd() * 0.1); poly(c, [[x, ry + 1], [x + cell * 0.05, ry - hh], [x + cell * 0.1, ry + 1]], shade(p.grass, rnd() * 0.1), 'rgba(0,0,0,0)', 0); }
  }
  c.strokeStyle = 'rgba(20,10,0,0.45)'; c.lineWidth = Math.max(2, cell * 0.05);
  c.strokeRect(x0, y0, l.boardW, l.boardH);

  if (env.puddles) {
    for (let i = 0; i < 7; i++) {
      const col = Math.floor(rnd() * l.cols), row = Math.floor(rnd() * l.rows), rc = cellRect(l, row, col);
      ellipse(c, rc.x + rc.w * (0.3 + rnd() * 0.4), rc.y + rc.h * (0.55 + rnd() * 0.3), cell * (0.22 + rnd() * 0.18), cell * 0.1, 'rgba(150,200,230,0.55)', 'rgba(255,255,255,0.4)', 1.2);
    }
  }

  // Rumah Wak We (kiri)
  const hx = x0 - l.houseW, hw = l.houseW, hy = y0 - cell * 0.9, hh = l.boardH + cell * 0.9;
  rrect(c, hx - cell * 0.1, hy + cell * 0.55, hw + cell * 0.1, hh - cell * 0.55, 4, '#efe2c6', INK, 3);
  poly(c, [[hx - cell * 0.35, hy + cell * 0.6], [hx + hw * 0.5, hy - cell * 0.05], [hx + hw + cell * 0.08, hy + cell * 0.6]], '#b4472f', INK, 3);
  for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx - cell * 0.25 + i * hw * 0.28, hy + cell * 0.58); c.lineTo(hx + hw * 0.5, hy + cell * 0.05); c.stroke(); }
  for (let r = 0; r < l.rows; r++) {
    const ry = y0 + r * cell;
    if (r === 2) { rrect(c, hx + hw * 0.08, ry + cell * 0.12, hw * 0.62, cell * 0.8, 6, '#7a4a2a', INK, 2.4); ellipse(c, hx + hw * 0.58, ry + cell * 0.55, 3, 3, '#ffd24a', INK, 1); }
    else { rrect(c, hx + hw * 0.14, ry + cell * 0.2, hw * 0.5, cell * 0.56, 4, '#8fd2e8', INK, 2.2); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx + hw * 0.39, ry + cell * 0.2); c.lineTo(hx + hw * 0.39, ry + cell * 0.76); c.stroke(); }
    c.fillStyle = shade(p.fence, -0.1); c.fillRect(hx + hw * 0.7, ry + cell * 0.92, hw * 0.3, cell * 0.08);
  }
  rrect(c, hx + hw * 0.1, hy + cell * 0.85, hw * 0.55, cell * 0.28, 3, '#fff3d0', INK, 2); // papan nama
  c.fillStyle = INK; c.font = `bold ${Math.max(8, cell * 0.17)}px sans-serif`; c.textAlign = 'center'; c.fillText('WAK WE', hx + hw * 0.375, hy + cell * 1.05);

  // Sisi spawn kanan: semak lebat
  const sx = x0 + l.boardW;
  for (let r = 0; r < l.rows; r++) for (let k = 0; k < 4; k++) ellipse(c, sx + l.spawnW * (0.25 + rnd() * 0.6), y0 + (r + 0.2 + rnd() * 0.7) * cell, cell * 0.32, cell * 0.28, shade(p.grass, -0.12 - rnd() * 0.1), INK, 1.6);

  // Prop depan: pot & bunga di bawah papan
  const by = y0 + l.boardH + cell * 0.25;
  for (let i = 0; i < Math.max(4, Math.round(W / (cell * 1.6))); i++) {
    const x = (i + rnd() * 0.8) * (W / Math.max(4, Math.round(W / (cell * 1.6))));
    for (let k = 0; k < 3; k++) { const h = cell * (0.18 + rnd() * 0.25); poly(c, [[x + k * 5, by + cell * 0.4], [x + k * 5 + 3, by + cell * 0.4 - h], [x + k * 5 + 7, by + cell * 0.4]], shade(p.grass, 0.08 * k), 'rgba(0,0,0,0)', 0); }
    if (rnd() > 0.55) { ellipse(c, x + 8, by + cell * 0.18, cell * 0.07, cell * 0.07, ['#ff7aa8', '#fff', '#ffd24a'][i % 3]!, INK, 1.2); }
  }

  // Lapisan cahaya/suasana
  c.fillStyle = env.overlay.color; c.globalAlpha = env.overlay.alpha; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.34)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

export function renderBackground(l: BoardLayout, env: EnvironmentDef): HTMLCanvasElement {
  const dpr = 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(l.width * dpr); canvas.height = Math.ceil(l.height * dpr);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  paintBackground(c, l, env);
  return canvas;
}

/** Tekstur kecil untuk cuaca & awan. */
export function renderFxTextures(): Record<string, HTMLCanvasElement> {
  const mk = (w: number, h: number, draw: (c: Ctx) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); return cv; };
  return {
    'fx:rain': mk(4, 22, (c) => { const g = c.createLinearGradient(0, 0, 0, 22); g.addColorStop(0, 'rgba(220,235,255,0)'); g.addColorStop(1, 'rgba(220,235,255,0.85)'); c.fillStyle = g; c.fillRect(1, 0, 2, 22); }),
    'fx:glow': mk(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(230,255,140,1)'); g.addColorStop(0.35, 'rgba(210,255,120,0.5)'); g.addColorStop(1, 'rgba(210,255,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }),
    'fx:mist': mk(256, 96, (c) => { for (let i = 0; i < 9; i++) { const x = 30 + i * 24, y = 48 + Math.sin(i) * 14; const g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 96); } }),
    'fx:cloud': mk(160, 64, (c) => { c.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y, r] of [[40, 40, 22], [70, 30, 28], [102, 38, 24], [126, 44, 16], [60, 46, 20]] as const) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); } }),
    'fx:leaf': mk(14, 8, (c) => { c.fillStyle = '#6cc35a'; c.beginPath(); c.ellipse(7, 4, 6, 2.6, 0.3, 0, Math.PI * 2); c.fill(); }),
    'fx:cell': mk(8, 8, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); })
  };
}
