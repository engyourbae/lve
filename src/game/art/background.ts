import type { EnvironmentDef } from '../data/stages';
import type { BoardLayout } from '../systems/layout';
import { cellRect } from '../systems/layout';
import { puddleCells } from '../data/envEffects';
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

/** Warna rumput petak per lingkungan: terang di siang, meredup mengikuti palet lingkungan. */
function lawnColors(env: EnvironmentDef): { a: string; b: string; tuft: string; edge: string } {
  const g = env.palette.grass;
  const bright = env.id === 'halaman' ? 0.1 : env.id === 'belakang' ? 0.06 : 0.0;
  return { a: shade(g, 0.16 + bright), b: shade(g, 0.05 + bright), tuft: shade(g, -0.1), edge: shade(g, -0.28) };
}

function flower(c: Ctx, x: number, y: number, r: number, col: string): void {
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ellipse(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.62, r * 0.5, col, 'rgba(0,0,0,0)', 0); }
  ellipse(c, x, y, r * 0.5, r * 0.42, '#ffd24a', 'rgba(60,30,0,0.55)', Math.max(0.6, r * 0.18));
}

function tuft(c: Ctx, x: number, y: number, h: number, col: string): void {
  c.strokeStyle = col; c.lineWidth = Math.max(1, h * 0.14); c.lineCap = 'round';
  for (const d of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + d * h * 0.22, y); c.quadraticCurveTo(x + d * h * 0.3, y - h * 0.6, x + d * h * 0.55, y - h); c.stroke(); }
}

export function paintBackground(c: Ctx, l: BoardLayout, env: EnvironmentDef): void {
  const { width: W, height: H, cell, cw, ch, x0, y0 } = l;
  const p = env.palette;
  const rnd = mulberry32(env.id.length * 7919 + 13);
  const lawn = lawnColors(env);
  const fenceBase = y0 - ch * 0.04;              // kaki pagar tepat di atas papan
  const fenceH = Math.max(18, ch * 0.62);
  const horizon = fenceBase - fenceH * 0.6;
  const boardR = x0 + l.boardW;

  // ===== Langit (tepi atas) =====
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(1, p.skyBottom);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);

  if (env.id === 'malam') {
    ellipse(c, W * 0.86, horizon * 0.38, ch * 0.34, ch * 0.34, '#f4f1d0', 'rgba(0,0,0,0)', 0);
    ellipse(c, W * 0.86 + ch * 0.13, horizon * 0.38 - ch * 0.05, ch * 0.3, ch * 0.3, p.skyTop, 'rgba(0,0,0,0)', 0);
    c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.4 + rnd() * 0.6; c.fillRect(rnd() * W, rnd() * horizon, 1.6, 1.6); } c.globalAlpha = 1;
  } else if (env.weather !== 'rain' && env.weather !== 'mist') {
    const sx = env.id === 'belakang' ? W * 0.14 : W * 0.9, sy = horizon * 0.42;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, ch * 1.6);
    g.addColorStop(0, 'rgba(255,244,180,0.95)'); g.addColorStop(0.3, 'rgba(255,232,140,0.5)'); g.addColorStop(1, 'rgba(255,232,140,0)');
    c.fillStyle = g; c.fillRect(sx - ch * 1.7, sy - ch * 1.7, ch * 3.4, ch * 3.4);
    ellipse(c, sx, sy, ch * 0.26, ch * 0.26, '#fff6c0', 'rgba(255,200,60,0.8)', 2);
  }

  // ===== Bukit & pepohonan jauh =====
  for (const [amp, off, col] of [[0.55, 0, shade(p.far, 0.1)], [0.32, 1.7, p.far]] as const) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, fenceBase);
    for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, horizon - ch * amp * (0.5 + 0.5 * Math.sin(x / (ch * 2.6) + off)) - ch * 0.05);
    c.lineTo(W, fenceBase); c.closePath(); c.fill();
  }
  const palmCol = shade(p.far, -0.14), palmDark = shade(p.far, -0.28);
  const nPalm = Math.max(3, Math.round(W / (ch * 3.4)));
  for (let i = 0; i < nPalm; i++) palm(c, (i + 0.3 + rnd() * 0.4) * (W / nPalm), horizon, ch * (1.0 + rnd() * 0.7), palmCol, palmDark);

  // ===== Halaman (rumput dasar di seluruh bawah pagar) =====
  const ground = c.createLinearGradient(0, fenceBase, 0, H);
  ground.addColorStop(0, shade(p.grass, 0.08)); ground.addColorStop(1, shade(p.grass, -0.12));
  c.fillStyle = ground; c.fillRect(0, fenceBase - 2, W, H - fenceBase + 2);
  for (let i = 0; i < Math.round((W * H) / 2600); i++) tuft(c, rnd() * W, fenceBase + rnd() * (H - fenceBase), ch * (0.08 + rnd() * 0.1), rnd() > 0.5 ? lawn.tuft : shade(p.grass, 0.2));

  // ===== Pagar kayu (tepi atas, sampai tepi kanan) =====
  const post = Math.max(9, cw * 0.2), step = post * 1.18;
  const fx0 = Math.max(0, x0 - l.houseW * 0.42);
  c.fillStyle = shade(p.fence, -0.28); c.fillRect(fx0, fenceBase - fenceH * 0.62, W - fx0, Math.max(3, ch * 0.06));
  c.fillRect(fx0, fenceBase - fenceH * 0.22, W - fx0, Math.max(3, ch * 0.06));
  for (let x = fx0, i = 0; x < W; x += step, i++) {
    if (env.bossArena && i % 5 === 3) continue; // pagar rusak di arena bos
    const broken = env.bossArena && i % 4 === 1;
    const hgt = fenceH * (0.9 + ((i * 37) % 7) * 0.018) * (broken ? 0.62 : 1);
    const col = i % 2 ? p.fence : shade(p.fence, 0.1);
    c.beginPath(); c.moveTo(x, fenceBase); c.lineTo(x, fenceBase - hgt + post * 0.5); c.lineTo(x + post / 2, fenceBase - hgt); c.lineTo(x + post, fenceBase - hgt + post * 0.5); c.lineTo(x + post, fenceBase); c.closePath();
    const wood = c.createLinearGradient(x, 0, x + post, 0); wood.addColorStop(0, shade(col, 0.1)); wood.addColorStop(1, shade(col, -0.1));
    c.fillStyle = wood; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = shade(col, -0.25); c.lineWidth = 1; c.beginPath(); c.moveTo(x + post * 0.35, fenceBase - hgt * 0.8); c.lineTo(x + post * 0.35, fenceBase - 3); c.stroke();
  }

  // ===== Papan rumput 5x9: petak selang-seling + tekstur =====
  for (let r = 0; r < l.rows; r++) {
    for (let col = 0; col < l.cols; col++) {
      const rc = cellRect(l, r, col);
      const even = (r + col) % 2 === 0;
      const g = c.createLinearGradient(rc.x, rc.y, rc.x, rc.y + rc.h);
      g.addColorStop(0, even ? lawn.a : lawn.b); g.addColorStop(1, shade(even ? lawn.a : lawn.b, -0.05));
      c.fillStyle = g; c.fillRect(rc.x, rc.y, rc.w + 0.5, rc.h + 0.5);
      // semburat terang & rumput kecil berbeda tiap petak
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(rc.x, rc.y, rc.w, rc.h * 0.35);
      const nT = 5 + Math.floor(rnd() * 4);
      for (let k = 0; k < nT; k++) tuft(c, rc.x + rnd() * rc.w, rc.y + rc.h * (0.2 + rnd() * 0.75), ch * (0.07 + rnd() * 0.07), rnd() > 0.5 ? lawn.tuft : shade(lawn.a, 0.14));
      if (rnd() > 0.62) flower(c, rc.x + rc.w * (0.12 + rnd() * 0.76), rc.y + rc.h * (0.2 + rnd() * 0.7), Math.max(2, ch * 0.045), ['#ffffff', '#ff8fb8', '#ffe066', '#c9a8ff'][Math.floor(rnd() * 4)]!);
    }
  }
  // garis lajur tipis + tepi papan lembut
  c.strokeStyle = 'rgba(20,70,10,0.22)'; c.lineWidth = 1;
  for (let r = 1; r < l.rows; r++) { c.beginPath(); c.moveTo(x0, y0 + r * ch); c.lineTo(boardR, y0 + r * ch); c.stroke(); }
  c.strokeStyle = lawn.edge; c.lineWidth = Math.max(2, ch * 0.05); c.strokeRect(x0, y0, l.boardW, l.boardH);

  if (env.puddles) {
    // genangan = petak aturan yang sama dengan simulasi (puddleCells), supaya yang terlihat = yang licin
    for (const [row, col] of puddleCells(env.id, env.fx.puddles, l.rows, l.cols)) {
      const rc = cellRect(l, row, col), cx = rc.x + rc.w * 0.5, cy = rc.y + rc.h * 0.72;
      ellipse(c, cx, cy + ch * 0.03, cw * 0.4, ch * 0.15, 'rgba(40,70,90,0.28)', 'rgba(0,0,0,0)', 0);
      ellipse(c, cx, cy, cw * 0.37, ch * 0.125, 'rgba(142,196,228,0.72)', 'rgba(255,255,255,0.55)', 1.4);
      ellipse(c, cx - cw * 0.1, cy - ch * 0.025, cw * 0.14, ch * 0.03, 'rgba(255,255,255,0.65)', 'rgba(0,0,0,0)', 0);
    }
  }

  // Bayangan panjang sore: dua lajur atas lebih gelap (tampilan saja)
  if (env.ambience.topLaneShade) {
    const g = c.createLinearGradient(0, y0, 0, y0 + ch * 2);
    g.addColorStop(0, 'rgba(60,20,0,0.28)'); g.addColorStop(1, 'rgba(60,20,0,0)');
    c.fillStyle = g; c.fillRect(x0, y0, l.boardW, ch * 2);
  }

  // Arena bos: tanah retak & gosong
  if (env.bossArena) {
    for (let i = 0; i < 12; i++) {
      const rc = cellRect(l, Math.floor(rnd() * l.rows), 1 + Math.floor(rnd() * (l.cols - 1)));
      ellipse(c, rc.x + rc.w * 0.5, rc.y + rc.h * 0.6, cw * (0.25 + rnd() * 0.2), ch * 0.12, 'rgba(30,12,8,0.32)', 'rgba(0,0,0,0)', 0);
      let cx = rc.x + rc.w * (0.2 + rnd() * 0.6), cy = rc.y + rc.h * (0.25 + rnd() * 0.3);
      c.strokeStyle = 'rgba(25,8,4,0.85)'; c.lineWidth = Math.max(2.2, ch * 0.045); c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(cx, cy);
      for (let k = 0; k < 6; k++) { cx += (rnd() - 0.45) * cw * 0.34; cy += (0.04 + rnd() * 0.2) * ch; c.lineTo(cx, cy); if (k === 2) { const bx = cx, by = cy; c.moveTo(bx, by); c.lineTo(bx + (rnd() - 0.2) * cw * 0.3, by + rnd() * ch * 0.14); c.moveTo(cx, cy); } }
      c.stroke();
      c.strokeStyle = 'rgba(255,110,50,0.35)'; c.lineWidth = Math.max(0.8, ch * 0.012); c.stroke();
    }
  }

  // ===== Jalan setapak (kanan): batu pijakan tempat zombie datang =====
  const pathX = boardR + l.spawnW * 0.15, pathW = Math.max(0, W - pathX);
  if (pathW > ch * 0.3) {
    for (let r = 0; r < l.rows; r++) {
      const cy = y0 + (r + 0.5) * ch;
      for (let k = 0; k * ch * 0.62 < pathW + ch * 0.4; k++) {
        const sx = pathX + k * ch * 0.62 + (r % 2) * ch * 0.3;
        ellipse(c, sx, cy + ch * 0.28, ch * 0.24, ch * 0.1, shade('#bfae8a', (k % 3) * 0.04 - 0.02), 'rgba(60,40,10,0.55)', 1.4);
      }
    }
  }
  // Semak tepi kanan
  for (let r = 0; r < l.rows; r++) for (let k = 0; k < 3; k++) ellipse(c, W - ch * (0.1 + rnd() * 0.18), y0 + (r + 0.15 + rnd() * 0.75) * ch, ch * 0.2, ch * 0.17, shade(p.grass, -0.16 - rnd() * 0.08), INK, 1.6);

  // ===== Teras rumah Wak We (kiri) =====
  const px = 0, pw = x0;                           // lebar teras = seluruh sisi kiri papan
  const wallW = Math.max(ch * 0.5, pw * 0.34);
  // lantai teras (papan kayu)
  const deck = c.createLinearGradient(0, y0, 0, y0 + l.boardH);
  deck.addColorStop(0, '#c99a62'); deck.addColorStop(1, '#a8794a');
  c.fillStyle = deck; c.fillRect(px + wallW, y0, pw - wallW, l.boardH);
  c.strokeStyle = 'rgba(60,30,5,0.35)'; c.lineWidth = 1;
  for (let r = 0; r <= l.rows * 2; r++) { const yy = y0 + r * ch * 0.5; c.beginPath(); c.moveTo(px + wallW, yy); c.lineTo(x0, yy); c.stroke(); }
  // dinding rumah + jendela/pintu
  const wall = c.createLinearGradient(px, 0, px + wallW, 0); wall.addColorStop(0, '#f6e9cc'); wall.addColorStop(1, '#e3cfa6');
  c.fillStyle = wall; c.fillRect(px, y0 - ch * 0.5, wallW, l.boardH + ch * 0.5);
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(px + 1, y0 - ch * 0.5, wallW, l.boardH + ch * 0.5);
  for (let r = 0; r < l.rows; r++) {
    const ry = y0 + r * ch;
    if (r === 2) { rrect(c, px + wallW * 0.14, ry + ch * 0.08, wallW * 0.72, ch * 0.88, 6, '#8a5530', INK, 2.4); ellipse(c, px + wallW * 0.74, ry + ch * 0.55, 3, 3, '#ffd24a', INK, 1); }
    else { rrect(c, px + wallW * 0.18, ry + ch * 0.18, wallW * 0.64, ch * 0.56, 5, '#9bdcf2', INK, 2.2); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px + wallW * 0.5, ry + ch * 0.18); c.lineTo(px + wallW * 0.5, ry + ch * 0.74); c.moveTo(px + wallW * 0.18, ry + ch * 0.46); c.lineTo(px + wallW * 0.82, ry + ch * 0.46); c.stroke(); }
  }
  // atap & papan nama
  poly(c, [[px - 2, y0 - ch * 0.46], [px + wallW * 0.55, y0 - ch * 0.94], [px + wallW + ch * 0.18, y0 - ch * 0.46]], '#c24a30', INK, 3);
  rrect(c, px + wallW * 0.08, y0 - ch * 0.4, wallW * 0.84, ch * 0.26, 4, '#fff3d0', INK, 2);
  c.fillStyle = INK; c.font = `800 ${Math.max(8, ch * 0.16)}px sans-serif`; c.textAlign = 'center'; c.fillText('WAK WE', px + wallW * 0.5, y0 - ch * 0.2);
  // tiang & tepi teras
  for (let r = 0; r <= l.rows; r += 1) rrect(c, x0 - 5, y0 + r * ch - ch * 0.08, 6, ch * 0.16, 2, '#7a4a28', INK, 1.4);
  c.strokeStyle = 'rgba(40,20,0,0.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y0 + l.boardH); c.stroke();
  // pagar kecil + bunga di depan teras bawah
  for (let i = 0; i < 6; i++) { const fxp = 4 + rnd() * (pw - 8), fyp = y0 + l.boardH + ch * (0.08 + rnd() * 0.12); tuft(c, fxp, fyp, ch * 0.2, lawn.tuft); if (rnd() > 0.4) flower(c, fxp + ch * 0.1, fyp - ch * 0.16, ch * 0.05, ['#ff7aa8', '#fff', '#ffd24a'][i % 3]!); }
  // bunga bawah papan
  const below = y0 + l.boardH;
  for (let i = 0; i < Math.round(W / (ch * 0.7)); i++) { const bx = rnd() * W, by = below + ch * 0.08 + rnd() * Math.max(2, H - below - ch * 0.12); tuft(c, bx, by, ch * (0.14 + rnd() * 0.1), rnd() > 0.5 ? lawn.tuft : shade(p.grass, 0.18)); if (rnd() > 0.7) flower(c, bx + 4, by - ch * 0.12, ch * 0.05, ['#ff7aa8', '#fff', '#ffd24a'][i % 3]!); }

  // ===== Suasana: warna lingkungan + vinyet ringan =====
  c.fillStyle = env.overlay.color; c.globalAlpha = env.overlay.alpha; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${env.id === 'malam' ? 0.34 : 0.16})`);
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  void cell;
}

/** Render latar pada resolusi fisik (dpr) agar tajam di layar HP padat piksel. */
export function renderBackground(l: BoardLayout, env: EnvironmentDef, dpr = 1): HTMLCanvasElement {
  const k = Math.max(1, Math.min(dpr, 2.5));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(l.width * k); canvas.height = Math.ceil(l.height * k);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.scale(k, k);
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
    'fx:ripple': mk(48, 24, (c) => { c.strokeStyle = 'rgba(235,248,255,0.95)'; c.lineWidth = 3; c.beginPath(); c.ellipse(24, 12, 20, 8, 0, 0, Math.PI * 2); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(235,248,255,0.55)'; c.beginPath(); c.ellipse(24, 12, 11, 4.5, 0, 0, Math.PI * 2); c.stroke(); }),
    'fx:cloudshadow': mk(160, 64, (c) => { const g = c.createRadialGradient(80, 32, 4, 80, 32, 72); g.addColorStop(0, 'rgba(10,30,10,0.55)'); g.addColorStop(1, 'rgba(10,30,10,0)'); c.save(); c.scale(1, 0.44); c.translate(0, 40); c.fillStyle = g; c.fillRect(0, -40, 160, 160); c.restore(); }),
    'fx:fogveil': mk(256, 8, (c) => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(236,244,247,0)'); g.addColorStop(0.45, 'rgba(236,244,247,0.34)'); g.addColorStop(1, 'rgba(236,244,247,0.66)'); c.fillStyle = g; c.fillRect(0, 0, 256, 8); }),
    'fx:leaf': mk(14, 8, (c) => { c.fillStyle = '#6cc35a'; c.beginPath(); c.ellipse(7, 4, 6, 2.6, 0.3, 0, Math.PI * 2); c.fill(); }),
    'fx:cell': mk(8, 8, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); })
  };
}
