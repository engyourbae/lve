import type { EnvironmentDef } from '../data/stages';
import type { BoardLayout } from '../systems/layout';
import { cellRect } from '../systems/layout';
import { puddleCells } from '../data/envEffects';
import { cel, celE, celP, celR, pShape, rrect, shade, INK, type Ctx } from './primitives';
import { bush, crack, crate, barrel, fence, flower, groundShadow, lamp, mud, ol, puddle, rock, slab, tuft, type Rnd } from './scenery';
import { lightingFor, mix, paintBackTrees, paintFarLand, paintSky } from './sky';

/** RNG deterministik kecil agar latar konsisten antar render/resize. */
export function mulberry32(seed: number): () => number {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Warna rumput petak per lingkungan: terang di siang, meredup mengikuti palet lingkungan. */
function lawnColors(env: EnvironmentDef): { a: string; b: string; dark: string; light: string; edge: string } {
  const g = env.palette.grass;
  const bright = env.id === 'halaman' ? 0.1 : env.id === 'belakang' ? 0.06 : 0.0;
  return { a: shade(g, 0.09 + bright * 0.6), b: shade(g, -0.02 + bright * 0.6), dark: shade(g, -0.12), light: shade(g, 0.24), edge: shade(g, -0.3) };
}

/**
 * Satu petak lahan bervolume: gradasi, pita cahaya atas, tepi miring (terang kiri-atas, gelap kanan-bawah) sehingga
 * kisi terbaca jelas, lalu helai rumput kecil. Bunga hanya di sudut kiri-bawah agar tengah petak (tempat tanaman) tetap bersih.
 */
function lawnTile(c: Ctx, x: number, y: number, w: number, h: number, tone: string, lawn: ReturnType<typeof lawnColors>, u: number, rnd: Rnd, wet: boolean): void {
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, shade(tone, 0.05)); g.addColorStop(1, shade(tone, -0.07));
  c.fillStyle = g; c.fillRect(x, y, w + 0.5, h + 0.5);
  c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x, y, w, h * 0.3);
  if (wet && rnd() < 0.3) mud(c, x + w * (0.3 + rnd() * 0.4), y + h * (0.72 + rnd() * 0.12), w * 0.3, h * 0.085, '#6a4a30', '#4f3623', rnd);
  const lw = Math.max(1, u * 0.028);
  c.lineWidth = lw; c.lineCap = 'butt';
  c.strokeStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(x + lw / 2, y + h - 1); c.lineTo(x + lw / 2, y + lw / 2); c.lineTo(x + w - 1, y + lw / 2); c.stroke();
  c.strokeStyle = 'rgba(6,46,10,0.34)'; c.beginPath(); c.moveTo(x + w - lw / 2, y + 1); c.lineTo(x + w - lw / 2, y + h - lw / 2); c.lineTo(x + 1, y + h - lw / 2); c.stroke();
  const nT = 3 + Math.floor(rnd() * 3);
  for (let k = 0; k < nT; k++) tuft(c, x + w * (0.1 + rnd() * 0.8), y + h * (0.28 + rnd() * 0.66), u * (0.07 + rnd() * 0.05), lawn.dark, lawn.light);
  if (rnd() > 0.82) flower(c, x + w * 0.14, y + h * 0.86, Math.max(2, u * 0.04), ['#ffffff', '#ff8fb8', '#ffe066', '#c9a8ff'][Math.floor(rnd() * 4)]!);
}

/** Teras + rumah Wak We (kiri). Posisi jendela (baris ≠ 2) dan pintu (baris 2) sama dengan PorchView. */
function porch(c: Ctx, l: BoardLayout, env: EnvironmentDef, rnd: Rnd): void {
  const { ch, x0, y0 } = l, u = ch, px = 0, pw = x0;
  const wallW = Math.max(ch * 0.5, pw * 0.34), lit = lightingFor(env).warmWindows, top = y0 - ch * 0.5, bottom = y0 + l.boardH;
  // ----- lantai teras: papan kayu bersambung -----
  const deck = c.createLinearGradient(0, y0, 0, bottom); deck.addColorStop(0, '#cfa169'); deck.addColorStop(1, '#a8794a');
  c.fillStyle = deck; c.fillRect(px + wallW, y0, pw - wallW, l.boardH);
  for (let r = 0; r < l.rows * 2; r++) {
    const yy = y0 + r * ch * 0.5;
    c.fillStyle = r % 2 ? 'rgba(60,30,5,0.07)' : 'rgba(255,230,180,0.07)'; c.fillRect(px + wallW, yy, pw - wallW, ch * 0.5);
    c.fillStyle = 'rgba(255,235,190,0.22)'; c.fillRect(px + wallW, yy + 1, pw - wallW, 1);
    c.fillStyle = 'rgba(50,24,4,0.42)'; c.fillRect(px + wallW, yy + ch * 0.5 - 1.5, pw - wallW, 1.5);
    const jx = px + wallW + (pw - wallW) * (0.3 + 0.4 * ((r * 37) % 10) / 10); // sambungan papan bergeser tiap baris
    c.fillStyle = 'rgba(50,24,4,0.4)'; c.fillRect(jx, yy, 1.4, ch * 0.5);
    c.fillStyle = '#5a3a1c'; for (const nx of [jx - 4, jx + 5]) { c.beginPath(); c.arc(nx, yy + ch * 0.25, 0.9, 0, Math.PI * 2); c.fill(); }
  }
  // ----- dinding: rangka kayu, plester krem, dasar batu -----
  celR(c, px, top, wallW, bottom - top, 0, '#efe0bf', { lw: ol(u) * 1.1, shade: wallW * 0.05, light: wallW * 0.03, rim: '#fff7e0' });
  const baseH = ch * 0.34;
  celR(c, px, bottom - baseH, wallW, baseH, 0, '#9a9ea0', { lw: ol(u) * 0.9, shade: 2, light: 1.4, rim: null,
    detail: (k) => { k.strokeStyle = shade('#9a9ea0', -0.3); k.lineWidth = 1.1; for (let j = 1; j < 3; j++) { k.beginPath(); k.moveTo(px, bottom - baseH + (j / 3) * baseH); k.lineTo(px + wallW, bottom - baseH + (j / 3) * baseH); k.stroke(); } for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const bx = px + (i + (j % 2) * 0.5) * (wallW / 3.2); k.beginPath(); k.moveTo(bx, bottom - baseH + (j / 3) * baseH); k.lineTo(bx, bottom - baseH + ((j + 1) / 3) * baseH); k.stroke(); } } });
  const beam = Math.max(4, wallW * 0.075);
  for (const bx of [px, px + wallW - beam]) celR(c, bx, top, beam, bottom - top, 1.5, '#8a5a34', { lw: ol(u) * 0.9, shade: 1.4, light: 1, rim: '#d9aa78' });
  for (let r = 1; r < l.rows; r++) celR(c, px, y0 + r * ch - beam / 2, wallW, beam, 1.5, '#8a5a34', { lw: ol(u) * 0.9, shade: 1.2, light: 0.9, rim: null });
  for (let r = 0; r < l.rows; r++) {
    const ry = y0 + r * ch;
    if (r === 2) { // pintu lengkung berpapan
      const dx = px + wallW * 0.16, dw = wallW * 0.68, dy = ry + ch * 0.1, dh = ch * 0.88;
      cel(c, (p) => { p.moveTo(dx, dy + dh); p.lineTo(dx, dy + dw * 0.5); p.arc(dx + dw / 2, dy + dw * 0.5, dw / 2, Math.PI, 0); p.lineTo(dx + dw, dy + dh); p.closePath(); }, '#8a5530', { lw: ol(u), shade: dw * 0.08, light: dw * 0.05, rim: '#d9a070',
        detail: (k) => { k.strokeStyle = 'rgba(40,18,4,0.5)'; k.lineWidth = 1; for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(dx + (i / 4) * dw, dy); k.lineTo(dx + (i / 4) * dw, dy + dh); k.stroke(); } k.fillStyle = '#3b4046'; k.fillRect(dx, dy + dh * 0.3, dw, 3); k.fillRect(dx, dy + dh * 0.72, dw, 3); } });
      celE(c, dx + dw * 0.78, dy + dh * 0.55, Math.max(2, dw * 0.06), Math.max(2, dw * 0.06), '#ffd24a', { lw: ol(u) * 0.7, shade: 0.8, light: 0.6, rim: '#fff4c0' });
    } else { // jendela berbingkai + daun jendela
      const wx = px + wallW * 0.17, wy = ry + ch * 0.14, ww = wallW * 0.66, wh = ch * 0.6;
      celR(c, wx - 2, wy - 2, ww + 4, wh + 4, 4, '#9a6a3c', { lw: ol(u), shade: 1.6, light: 1.2, rim: '#e6bd8c' });
      const pane = c.createLinearGradient(wx, wy, wx, wy + wh);
      if (lit) { pane.addColorStop(0, '#ffe7a0'); pane.addColorStop(1, '#f2b45a'); } else { pane.addColorStop(0, '#bfeaf8'); pane.addColorStop(1, '#7fc2e0'); }
      c.fillStyle = pane; c.fillRect(wx, wy, ww, wh);
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.moveTo(wx + ww * 0.1, wy + wh); c.lineTo(wx + ww * 0.45, wy); c.lineTo(wx + ww * 0.6, wy); c.lineTo(wx + ww * 0.25, wy + wh); c.closePath(); c.fill();
      c.strokeStyle = '#7a4e2c'; c.lineWidth = Math.max(1.4, u * 0.035); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * 0.5); c.lineTo(wx + ww, wy + wh * 0.5); c.stroke();
      for (const sx of [wx - wallW * 0.1, wx + ww - wallW * 0.02]) celR(c, sx, wy - 1, wallW * 0.12, wh + 2, 2, '#4f8a58', { lw: ol(u) * 0.8, shade: 1.2, light: 0.9, rim: '#a6d79a' });
      celR(c, wx - 5, wy + wh + 1, ww + 10, Math.max(3, ch * 0.06), 2, '#b58a58', { lw: ol(u) * 0.8, shade: 1.2, light: 0.9, rim: null });
    }
  }
  // ----- atap genteng + papan nama -----
  const rx0 = px - 3, rx1 = px + wallW + ch * 0.2, ry1 = top + ch * 0.04, apex = top - ch * 0.5;
  cel(c, pShape([[rx0, ry1], [px + wallW * 0.5, apex], [rx1, ry1]]), '#c24a30', { lw: ol(u) * 1.1, shade: ch * 0.06, light: ch * 0.04, rim: '#f0a080',
    detail: (k) => {
      const th = Math.max(5, ch * 0.1), tw = th * 1.5; k.strokeStyle = 'rgba(70,14,6,0.55)'; k.lineWidth = 1.2;
      for (let j = 0; (ry1 - j * th) > apex; j++) { const yy = ry1 - j * th; for (let xx = rx0 - (j % 2) * tw * 0.5; xx < rx1; xx += tw) { k.beginPath(); k.arc(xx + tw / 2, yy - th, tw / 2, 0.05 * Math.PI, 0.95 * Math.PI); k.stroke(); } }
    } });
  celR(c, rx0 - 2, ry1 - 2, rx1 - rx0 + 4, Math.max(4, ch * 0.07), 2, '#6a3f22', { lw: ol(u), shade: 1.2, light: 0.9, rim: null });
  const sw = wallW * 0.86, sx = px + wallW * 0.07, sy = top + ch * 0.1, sh = ch * 0.27;
  c.strokeStyle = INK; c.lineWidth = 1.4; for (const cx of [sx + sw * 0.12, sx + sw * 0.88]) { c.beginPath(); c.moveTo(cx, ry1 + 2); c.lineTo(cx, sy); c.stroke(); }
  celR(c, sx, sy, sw, sh, 4, '#f3dfae', { lw: ol(u), shade: 1.6, light: 1.2, rim: '#fff9e0' });
  const probe = 10; c.font = `800 ${probe}px sans-serif`;
  const tw10 = typeof c.measureText === 'function' ? (c.measureText('WAK WE')?.width ?? 0) : 0;
  const fs = Math.max(6, Math.min(ch * 0.17, sh * 0.62, tw10 > 0 ? (sw * 0.86 / tw10) * probe : ch * 0.17)); // huruf selalu muat di papan nama, berapa pun lebar dinding
  c.fillStyle = INK; c.font = `800 ${fs}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('WAK WE', sx + sw / 2, sy + sh * 0.5 + fs * 0.36);
  // ----- tepi teras: balok depan + tiang -----
  celR(c, x0 - 6, y0 - 2, 7, l.boardH + 4, 2, '#7a4a28', { lw: ol(u) * 0.9, shade: 1.6, light: 1.1, rim: '#c79668' });
  for (let r = 0; r <= l.rows; r++) celR(c, x0 - 8, y0 + r * ch - ch * 0.09, 10, ch * 0.18, 3, '#8a5a34', { lw: ol(u) * 0.9, shade: 1.4, light: 1, rim: '#d9aa78' });
  void rnd;
}

/** Tepi bedeng papan: lapisan tanah di bawah petak dengan lis rumput (memberi kesan petak bervolume). */
function bedLip(c: Ctx, l: BoardLayout, env: EnvironmentDef, lawn: ReturnType<typeof lawnColors>, rnd: Rnd): number {
  const y = l.y0 + l.boardH, lip = Math.max(0, Math.min(Math.max(5, l.ch * 0.1), l.height - y - 1));
  if (lip < 2) return 0;
  const g = c.createLinearGradient(0, y, 0, y + lip); g.addColorStop(0, mix(env.palette.soilA, '#000000', 0.05)); g.addColorStop(1, mix(env.palette.soilB, '#000000', 0.25));
  c.fillStyle = g; c.fillRect(l.x0, y, l.boardW, lip);
  c.fillStyle = shade(env.palette.soilA, 0.15); for (let i = 0; i < l.cols * 3; i++) { c.beginPath(); c.ellipse(l.x0 + rnd() * l.boardW, y + lip * (0.35 + rnd() * 0.5), 1.4, 0.9, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = lawn.b; for (let x = l.x0; x < l.x0 + l.boardW; x += l.cw * 0.16) { c.beginPath(); c.ellipse(x + l.cw * 0.08, y, l.cw * 0.09, Math.min(lip * 0.45, 3.2), 0, 0, Math.PI); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = Math.max(1.2, l.ch * 0.03); c.beginPath(); c.moveTo(l.x0, y + lip); c.lineTo(l.x0 + l.boardW, y + lip); c.stroke();
  return lip;
}

export function paintBackground(c: Ctx, l: BoardLayout, env: EnvironmentDef): void {
  const { width: W, height: H, cw, ch, x0, y0 } = l, u = ch, p = env.palette, L = lightingFor(env);
  const rnd = mulberry32(env.id.length * 7919 + 13);
  const lawn = lawnColors(env), wet = env.puddles;
  const fenceBase = y0 - ch * 0.04;              // kaki pagar tepat di atas papan
  const fenceH = Math.max(18, ch * 0.62);
  const horizon = fenceBase - fenceH * 0.6;
  const boardR = x0 + l.boardW;

  // ===== Langit, lanskap jauh, pohon latar =====
  paintSky(c, W, H, horizon, env, rnd, u);
  paintFarLand(c, W, fenceBase, horizon, env, rnd, u);
  paintBackTrees(c, W, fenceBase + 2, env, rnd, u);

  // ===== Halaman (rumput dasar di seluruh bawah pagar) =====
  const ground = c.createLinearGradient(0, fenceBase, 0, H);
  ground.addColorStop(0, shade(p.grass, 0.08)); ground.addColorStop(1, shade(p.grass, -0.14));
  c.fillStyle = ground; c.fillRect(0, fenceBase - 2, W, H - fenceBase + 2);
  for (let i = 0; i < Math.round((W * H) / 3200); i++) tuft(c, rnd() * W, fenceBase + rnd() * (H - fenceBase), u * (0.08 + rnd() * 0.08), lawn.dark, lawn.light);

  // ===== Pagar kayu (tepi atas, sampai tepi kanan) =====
  const fx0 = Math.max(0, x0 - l.houseW * 0.42);
  fence(c, fx0, W, fenceBase, fenceH, p.fence, u, { broken: env.bossArena });

  // ===== Papan rumput 5x9: petak selang-seling, bervolume =====
  for (let r = 0; r < l.rows; r++) for (let col = 0; col < l.cols; col++) {
    const rc = cellRect(l, r, col);
    lawnTile(c, rc.x, rc.y, rc.w, rc.h, (r + col) % 2 === 0 ? lawn.a : lawn.b, lawn, u, rnd, wet);
  }
  c.strokeStyle = lawn.edge; c.lineWidth = Math.max(2, ch * 0.05); c.strokeRect(x0, y0, l.boardW, l.boardH);
  const lip = bedLip(c, l, env, lawn, rnd);

  if (env.puddles) {
    // genangan = petak aturan yang sama dengan simulasi (puddleCells), supaya yang terlihat = yang licin
    for (const [row, col] of puddleCells(env.id, env.fx.puddles, l.rows, l.cols)) {
      const rc = cellRect(l, row, col);
      puddle(c, rc.x + rc.w * 0.5, rc.y + rc.h * 0.72, cw * 0.37, ch * 0.125, p.skyBottom, u);
    }
  }

  // Bayangan panjang sore: dua lajur atas lebih gelap (tampilan saja)
  if (env.ambience.topLaneShade) {
    const g = c.createLinearGradient(0, y0, 0, y0 + ch * 2);
    g.addColorStop(0, 'rgba(60,20,0,0.28)'); g.addColorStop(1, 'rgba(60,20,0,0)');
    c.fillStyle = g; c.fillRect(x0, y0, l.boardW, ch * 2);
  }

  // Arena bos: tanah hangus + retak berlava
  if (env.bossArena) {
    for (let i = 0; i < 12; i++) {
      const rc = cellRect(l, Math.floor(rnd() * l.rows), 1 + Math.floor(rnd() * (l.cols - 1)));
      c.save(); c.globalAlpha = 0.34; celE(c, rc.x + rc.w * 0.5, rc.y + rc.h * 0.6, cw * (0.25 + rnd() * 0.2), ch * 0.12, '#1e0c08', { lw: 0, shade: 0, light: 0, rim: null }); c.restore();
      crack(c, rc.x + rc.w * (0.2 + rnd() * 0.6), rc.y + rc.h * (0.25 + rnd() * 0.3), ch * 0.8, u, rnd);
    }
  }

  // ===== Jalur tanah (kanan): batu pijakan tempat zombie datang =====
  const pathX = boardR + l.spawnW * 0.15, pathW = Math.max(0, W - pathX);
  if (pathW > ch * 0.3) {
    const dirt = c.createLinearGradient(0, y0, 0, y0 + l.boardH);
    dirt.addColorStop(0, mix(p.soilA, '#d8c08a', 0.5)); dirt.addColorStop(1, mix(p.soilB, '#c9a878', 0.4));
    c.save(); c.globalAlpha = 0.55; c.fillStyle = dirt; c.fillRect(boardR, y0, W - boardR, l.boardH); c.restore();
    for (let r = 0; r < l.rows; r++) {
      const cy = y0 + (r + 0.5) * ch;
      for (let k = 0; k * ch * 0.66 < pathW + ch * 0.4; k++) slab(c, pathX + k * ch * 0.66 + (r % 2) * ch * 0.32, cy + ch * 0.28, ch * 0.25, ch * 0.1, shade('#c4b390', (k % 3) * 0.035 - 0.02), u);
    }
  }
  // Pagar semak di tepi kanan (di batas lajur, bukan di tengah lajur)
  const hr = ch * 0.23;
  for (let r = 0; r <= l.rows; r++) bush(c, W - hr * 0.55, Math.min(H - 1, y0 + r * ch + hr * 0.5), hr, shade(p.grass, -0.1 - (r % 2) * 0.05), u, r % 2 ? ['#ffe066', '#ff8fb8'] : ['#ffffff']);

  // ===== Teras rumah Wak We (kiri) =====
  porch(c, l, env, rnd);

  // ===== Depan teras & bawah papan: semak, bunga, props (hanya di luar petak) =====
  const below = H - (y0 + l.boardH + lip);
  const by = y0 + l.boardH + lip;
  for (let i = 0; i < Math.round(W / (ch * 0.62)); i++) { const bx = rnd() * W, ty = by + 2 + rnd() * Math.max(2, below - 4); tuft(c, bx, ty, u * (0.1 + rnd() * 0.08), lawn.dark, lawn.light); if (rnd() > 0.72) flower(c, bx + 5, ty - u * 0.1, Math.max(2, u * 0.045), ['#ff7aa8', '#ffffff', '#ffd24a'][i % 3]!); }
  if (below >= ch * 0.24 && x0 > ch * 0.9) {
    const r = Math.min(ch * 0.22, below * 0.62);
    bush(c, x0 * 0.2, by + below * 0.9, r, shade(p.grass, -0.08), u, ['#ff7aa8', '#ffd24a']);
    bush(c, x0 * 0.62, by + below * 0.92, r * 0.85, shade(p.grass, -0.14), u, ['#ffffff']);
    if (below >= ch * 0.5) { crate(c, x0 * 0.4, by + below * 0.8, Math.min(ch * 0.3, below * 0.6), u); barrel(c, x0 * 0.84, by + below * 0.85, Math.min(ch * 0.3, below * 0.6), u); }
  }
  if (below >= ch * 0.2) rock(c, boardR * 0.62, by + below * 0.95, Math.min(ch * 0.12, below * 0.4), u);
  lamp(c, x0 - Math.min(ch * 0.55, x0 * 0.3), y0 + l.boardH * 0.28, Math.min(ch * 1.05, l.boardH * 0.34), u, L.warmWindows);

  // ===== Suasana: warna lingkungan + vinyet ringan =====
  c.fillStyle = env.overlay.color; c.globalAlpha = env.overlay.alpha; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${env.id === 'malam' ? 0.34 : 0.16})`);
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  void groundShadow; void celP; void rrect;
}

/* ───────── Cache latar (Stage 09-V4) ─────────
 * Latar dilukis SEKALI per (lingkungan, ukuran, devicePixelRatio). Resize/rotasi yang kembali ke ukuran yang sama
 * tidak melukis ulang; pemanggil menerima salinan (drawImage murah) agar tekstur Phaser boleh dihancurkan bebas.
 * Dibatasi 2 entri (kanvas dpr 2.5 di 844×350 ≈ 7 MB) agar memori HP aman. */
const BG_CACHE_MAX = 2;
const bgCache = new Map<string, HTMLCanvasElement>();
const bgStats = { paints: 0, hits: 0 };

export function backgroundKey(l: BoardLayout, env: EnvironmentDef, dpr = 1): string {
  const k = Math.max(1, Math.min(dpr, 2.5));
  return `${env.id}|${l.width}x${l.height}|${l.x0},${l.y0},${l.cw},${l.ch}|${k}`;
}
export const backgroundCacheStats = (): { paints: number; hits: number; size: number } => ({ ...bgStats, size: bgCache.size });
export function clearBackgroundCache(): void { bgCache.clear(); bgStats.paints = 0; bgStats.hits = 0; }

function copyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = src.width; cv.height = src.height;
  const c = cv.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.drawImage(src, 0, 0);
  return cv;
}

/** Render latar pada resolusi fisik (dpr) agar tajam di layar HP padat piksel. Hasil di-cache; selalu mengembalikan salinan. */
export function renderBackground(l: BoardLayout, env: EnvironmentDef, dpr = 1): HTMLCanvasElement {
  const key = backgroundKey(l, env, dpr);
  let hit = bgCache.get(key);
  if (hit) { bgCache.delete(key); bgCache.set(key, hit); bgStats.hits++; }
  else {
    const k = Math.max(1, Math.min(dpr, 2.5));
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(l.width * k); canvas.height = Math.ceil(l.height * k);
    const c = canvas.getContext('2d');
    if (!c) throw new Error('Canvas 2D tidak tersedia');
    c.scale(k, k);
    paintBackground(c, l, env);
    bgStats.paints++;
    bgCache.set(key, canvas); hit = canvas;
    while (bgCache.size > BG_CACHE_MAX) bgCache.delete(bgCache.keys().next().value as string);
  }
  return copyCanvas(hit);
}

/** Tekstur kecil untuk cuaca & awan. */
export function renderFxTextures(): Record<string, HTMLCanvasElement> {
  const mk = (w: number, h: number, draw: (c: Ctx) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); return cv; };
  return {
    'fx:rain': mk(4, 22, (c) => { const g = c.createLinearGradient(0, 0, 0, 22); g.addColorStop(0, 'rgba(220,235,255,0)'); g.addColorStop(1, 'rgba(220,235,255,0.85)'); c.fillStyle = g; c.fillRect(1, 0, 2, 22); }),
    'fx:glow': mk(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(230,255,140,1)'); g.addColorStop(0.35, 'rgba(210,255,120,0.5)'); g.addColorStop(1, 'rgba(210,255,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }),
    'fx:mist': mk(256, 96, (c) => { for (let i = 0; i < 9; i++) { const x = 30 + i * 24, y = 48 + Math.sin(i) * 14; const g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 96); } }),
    'fx:cloud': mk(160, 64, (c) => { // awan bervolume: putih, perut biru muda, cahaya kiri-atas
      const puffs = [[40, 40, 22], [70, 30, 28], [102, 38, 24], [126, 44, 16], [60, 46, 20]] as const;
      c.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.globalCompositeOperation = 'source-atop';
      const g = c.createLinearGradient(0, 22, 0, 64); g.addColorStop(0, 'rgba(160,190,225,0)'); g.addColorStop(1, 'rgba(120,160,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, 160, 64);
      c.fillStyle = 'rgba(255,255,255,0.7)'; for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x - r * 0.28, y - r * 0.32, r * 0.5, 0, Math.PI * 2); c.fill(); }
      c.globalCompositeOperation = 'source-over';
    }),
    'fx:ripple': mk(48, 24, (c) => { c.strokeStyle = 'rgba(40,90,130,0.45)'; c.lineWidth = 5; c.beginPath(); c.ellipse(24, 12.5, 20, 8, 0, 0, Math.PI * 2); c.stroke(); c.strokeStyle = 'rgba(235,248,255,0.95)'; c.lineWidth = 3; c.beginPath(); c.ellipse(24, 12, 20, 8, 0, 0, Math.PI * 2); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(235,248,255,0.6)'; c.beginPath(); c.ellipse(24, 12, 11, 4.5, 0, 0, Math.PI * 2); c.stroke(); }),
    'fx:cloudshadow': mk(160, 64, (c) => { const g = c.createRadialGradient(80, 32, 4, 80, 32, 72); g.addColorStop(0, 'rgba(10,30,10,0.55)'); g.addColorStop(1, 'rgba(10,30,10,0)'); c.save(); c.scale(1, 0.44); c.translate(0, 40); c.fillStyle = g; c.fillRect(0, -40, 160, 160); c.restore(); }),
    'fx:fogveil': mk(256, 8, (c) => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(236,244,247,0)'); g.addColorStop(0.45, 'rgba(236,244,247,0.34)'); g.addColorStop(1, 'rgba(236,244,247,0.66)'); c.fillStyle = g; c.fillRect(0, 0, 256, 8); }),
    'fx:leaf': mk(14, 8, (c) => { c.fillStyle = '#6cc35a'; c.beginPath(); c.ellipse(7, 4, 6, 2.6, 0.3, 0, Math.PI * 2); c.fill(); }),
    'fx:cell': mk(8, 8, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); })
  };
}
