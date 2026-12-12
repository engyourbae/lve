import { cel, celE, celLeaf, celP, celR, pShape, shade, INK, type Ctx } from './primitives';

/**
 * Stage 09-V4 — toolkit pemandangan (latar, props, tile). Gaya sama dengan karakter V2/V3:
 * warna dasar → bayangan tegas → cahaya → garis tepi gelap. Cahaya SELALU dari kiri-atas, jadi bayangan
 * tanah jatuh ke kanan-bawah di semua lingkungan. Semua fungsi murni (hanya menggambar ke Ctx), dengan
 * satuan `u` = tinggi lajur (px), sehingga ukuran ikut papan. Dirender sekali per ukuran (lihat background.ts).
 */
export type Rnd = () => number;

/** Lebar garis tepi (sebelum dikali OUTLINE) untuk satuan u. */
export const ol = (u: number, m = 1): number => Math.max(0.7, u * 0.03 * m);

export function groundShadow(c: Ctx, cx: number, cy: number, rx: number, ry: number, a = 0.28): void {
  c.save(); c.globalAlpha = a; c.fillStyle = '#0b1a08'; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

/** Satu helai rumput dua-warna (pangkal gelap, ujung terang). */
export function tuft(c: Ctx, x: number, y: number, h: number, dark: string, light: string): void {
  c.lineCap = 'round';
  for (const [d, k] of [[-1, 0.8], [0, 1], [1, 0.75]] as const) {
    c.beginPath(); c.moveTo(x + d * h * 0.2, y); c.quadraticCurveTo(x + d * h * 0.3, y - h * 0.55 * k, x + d * h * 0.6, y - h * k);
    c.strokeStyle = dark; c.lineWidth = Math.max(1.1, h * 0.2); c.stroke();
    c.beginPath(); c.moveTo(x + d * h * 0.3, y - h * 0.4 * k); c.quadraticCurveTo(x + d * h * 0.38, y - h * 0.65 * k, x + d * h * 0.6, y - h * k);
    c.strokeStyle = light; c.lineWidth = Math.max(0.8, h * 0.11); c.stroke();
  }
}

/** Bunga kecil lima kelopak (cel-lite). */
export function flower(c: Ctx, x: number, y: number, r: number, col: string): void {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.7, r * 0.62, r * 0.5, a, 0, Math.PI * 2);
    c.fillStyle = col; c.fill(); c.lineWidth = Math.max(0.6, r * 0.16); c.strokeStyle = 'rgba(22,36,42,0.7)'; c.stroke();
  }
  c.beginPath(); c.ellipse(x, y, r * 0.48, r * 0.4, 0, 0, Math.PI * 2); c.fillStyle = '#ffd24a'; c.fill(); c.lineWidth = Math.max(0.6, r * 0.16); c.strokeStyle = 'rgba(60,30,0,0.7)'; c.stroke();
}

/* ───────────────────────── Pohon & semak ───────────────────────── */

export function roundTree(c: Ctx, x: number, base: number, h: number, leaf: string, trunk: string, u: number): void {
  const tw = h * 0.13;
  groundShadow(c, x + h * 0.13, base, h * 0.34, h * 0.055);
  cel(c, pShape([[x - tw * 0.9, base], [x - tw * 0.38, base - h * 0.5], [x + tw * 0.38, base - h * 0.5], [x + tw * 0.9, base]]), trunk, { lw: ol(u), shade: tw * 0.35, light: tw * 0.18, rim: null });
  const lobes: [number, number, number, number][] = [[-0.27, -0.6, 0.27, -0.06], [0.27, -0.62, 0.27, -0.1], [0, -0.74, 0.33, 0], [-0.2, -0.9, 0.24, 0.05], [0.22, -0.9, 0.24, 0.02]];
  for (const [dx, dy, r, t] of lobes) celE(c, x + dx * h, base + dy * h, r * h, r * h * 0.92, shade(leaf, t), { lw: ol(u), shade: r * h * 0.22, light: r * h * 0.14, rim: shade(leaf, 0.3) });
  c.save(); c.globalAlpha = 0.4; c.fillStyle = shade(leaf, 0.3);
  for (const [dx, dy, r] of [[-0.32, -0.74, 0.07], [0.05, -0.96, 0.08], [-0.12, -0.84, 0.05]] as const) { c.beginPath(); c.ellipse(x + dx * h, base + dy * h, r * h, r * h * 0.7, -0.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

/** Pohon pisang: batang berserat + daun lebar melengkung + sesisir pisang. */
export function bananaTree(c: Ctx, x: number, base: number, h: number, leaf: string, u: number): void {
  const tw = h * 0.085;
  groundShadow(c, x + h * 0.12, base, h * 0.3, h * 0.05);
  cel(c, pShape([[x - tw, base], [x - tw * 0.7, base - h * 0.62], [x + tw * 0.7, base - h * 0.62], [x + tw, base]]), '#8fae58', { lw: ol(u), shade: tw * 0.5, light: tw * 0.3, rim: null,
    detail: (k) => { k.strokeStyle = 'rgba(40,60,10,0.35)'; k.lineWidth = 1; for (let i = 1; i < 4; i++) { const yy = base - (i / 4) * h * 0.6; k.beginPath(); k.moveTo(x - tw, yy); k.lineTo(x + tw, yy - tw * 0.3); k.stroke(); } } });
  const top = base - h * 0.62;
  for (const [a, len, t] of [[-2.55, 0.55, -0.08], [-0.6, 0.55, -0.04], [-2.05, 0.62, 0.04], [-1.1, 0.62, 0], [-1.57, 0.58, 0.08], [-3.0, 0.4, -0.1], [-0.15, 0.4, -0.1]] as const) {
    celLeaf(c, x, top, len * h, len * h * 0.2, a, shade(leaf, t), { lw: ol(u) * 0.9 });
  }
  for (const [dx, dy] of [[0.045, 0.02], [0.075, 0.045], [0.02, 0.05]] as const) celE(c, x + dx * h, top + dy * h + h * 0.04, h * 0.032, h * 0.06, '#f2cf3a', { lw: ol(u) * 0.7, shade: 1.4, light: 1, rim: '#fff3b0', rot: -0.3 });
}

/** Pohon mati (arena bos): batang bengkok bercabang, tanpa daun. */
export function deadTree(c: Ctx, x: number, base: number, h: number, col: string, u: number): void {
  groundShadow(c, x + h * 0.1, base, h * 0.22, h * 0.04, 0.3);
  const limb = (pts: readonly [number, number][], w: number): void => {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(x + px * h, base + py * h) : c.moveTo(x + px * h, base + py * h)));
    c.strokeStyle = INK; c.lineWidth = w + ol(u) * 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
    c.strokeStyle = shade(col, 0.16); c.lineWidth = Math.max(1, w * 0.25); c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(x + px * h - w * 0.2, base + py * h) : c.moveTo(x + px * h - w * 0.2, base + py * h))); c.stroke();
  };
  limb([[0, 0], [-0.02, -0.4], [0.03, -0.8]], h * 0.085);
  limb([[-0.01, -0.45], [-0.2, -0.62], [-0.3, -0.84]], h * 0.05);
  limb([[0.02, -0.66], [0.2, -0.78], [0.27, -0.98]], h * 0.045);
  limb([[-0.14, -0.58], [-0.3, -0.56]], h * 0.03);
}

export function bush(c: Ctx, x: number, base: number, r: number, leaf: string, u: number, flowers: readonly string[] = []): void {
  groundShadow(c, x + r * 0.28, base, r * 1.05, r * 0.2, 0.26);
  const lobes: [number, number, number, number][] = [[-0.55, -0.45, 0.5, -0.06], [0.55, -0.42, 0.5, -0.08], [0, -0.62, 0.62, 0], [-0.22, -0.3, 0.5, 0.03], [0.3, -0.3, 0.5, -0.02]];
  for (const [dx, dy, k, t] of lobes) celE(c, x + dx * r, base + dy * r, k * r, k * r * 0.86, shade(leaf, t), { lw: ol(u), shade: k * r * 0.2, light: k * r * 0.12, rim: shade(leaf, 0.3) });
  flowers.forEach((col, i) => celE(c, x + ((i % 3) - 1) * r * 0.5 + (i > 2 ? r * 0.2 : 0), base - r * (0.55 + (i % 2) * 0.35), r * 0.12, r * 0.12, col, { lw: ol(u) * 0.7, shade: 0.8, light: 0.6, rim: '#ffffff' }));
}

/* ───────────────────────── Pagar & props kayu/batu ───────────────────────── */

export interface FenceOpts { broken?: boolean }

/** Pagar kayu: dua rel bermur + tiang runcing. `broken` = beberapa tiang miring/patah dan rel putus (arena bos). */
export function fence(c: Ctx, x0: number, x1: number, base: number, h: number, wood: string, u: number, o: FenceOpts = {}): void {
  const post = Math.max(7, u * 0.18), step = post * 2.1;
  const n = Math.max(1, Math.ceil((x1 - x0) / step));
  groundShadow(c, (x0 + x1) / 2 + h * 0.1, base + h * 0.02, (x1 - x0) / 2, h * 0.05, 0.22);
  const rails = [base - h * 0.7, base - h * 0.3], rh = Math.max(4, h * 0.14);
  for (let i = 0; i < n; i++) {
    if (o.broken && i % 5 === 3) continue;
    const xa = x0 + i * step + post * 0.5, xb = Math.min(x1 + post, x0 + (i + 1) * step + post * 0.5);
    for (const ry of rails) celR(c, xa, ry, xb - xa, rh, rh * 0.25, shade(wood, -0.08), { lw: ol(u) * 0.85, shade: rh * 0.32, light: rh * 0.2, rim: null });
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step, bk = !!o.broken && i % 4 === 1, gone = !!o.broken && i % 5 === 3;
    if (gone) continue;
    const hh = h * (0.9 + ((i * 37) % 7) * 0.016) * (bk ? 0.6 : 1), col = i % 2 ? wood : shade(wood, 0.08);
    c.save(); if (bk) { c.translate(x + post / 2, base); c.rotate(0.28); c.translate(-(x + post / 2), -base); }
    cel(c, pShape([[x, base], [x, base - hh + post * 0.55], [x + post / 2, base - hh], [x + post, base - hh + post * 0.55], [x + post, base]]), col, { lw: ol(u), shade: post * 0.3, light: post * 0.16, rim: shade(col, 0.34),
      detail: (k) => { k.strokeStyle = shade(col, -0.24); k.lineWidth = 1; k.beginPath(); k.moveTo(x + post * 0.34, base - hh * 0.78); k.lineTo(x + post * 0.34, base - 2); k.stroke(); } });
    for (const ry of rails) { c.beginPath(); c.arc(x + post / 2, ry + rh / 2, Math.max(1.1, post * 0.09), 0, Math.PI * 2); c.fillStyle = '#c9d2d4'; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke(); }
    c.restore();
  }
}

export function rock(c: Ctx, x: number, base: number, r: number, u: number, col = '#9aa3a6'): void {
  groundShadow(c, x + r * 0.3, base, r * 1.1, r * 0.2, 0.28);
  cel(c, pShape([[x - r, base], [x - r * 0.82, base - r * 0.7], [x - r * 0.3, base - r * 1.05], [x + r * 0.4, base - r * 0.95], [x + r * 0.95, base - r * 0.45], [x + r, base]]), col, { lw: ol(u), shade: r * 0.28, light: r * 0.2, rim: '#e9eef0',
    detail: (k) => { k.strokeStyle = shade(col, -0.25); k.lineWidth = 1; k.beginPath(); k.moveTo(x - r * 0.1, base - r * 0.95); k.lineTo(x - r * 0.25, base - r * 0.45); k.lineTo(x + r * 0.1, base - r * 0.2); k.stroke(); k.fillStyle = '#5c8f4a'; k.globalAlpha = 0.6; k.beginPath(); k.ellipse(x + r * 0.45, base - r * 0.12, r * 0.28, r * 0.1, 0, 0, Math.PI * 2); k.fill(); } });
}

export function crate(c: Ctx, x: number, base: number, s: number, u: number): void {
  groundShadow(c, x + s * 0.55, base, s * 0.75, s * 0.12, 0.28);
  celR(c, x - s / 2, base - s, s, s, s * 0.06, '#b07a45', { lw: ol(u), shade: s * 0.09, light: s * 0.06, rim: '#f0cf9c',
    detail: (k) => { k.strokeStyle = shade('#b07a45', -0.32); k.lineWidth = Math.max(1.4, s * 0.07); k.strokeRect(x - s / 2 + s * 0.08, base - s + s * 0.08, s * 0.84, s * 0.84); k.beginPath(); k.moveTo(x - s * 0.42, base - s * 0.92); k.lineTo(x + s * 0.42, base - s * 0.08); k.moveTo(x + s * 0.42, base - s * 0.92); k.lineTo(x - s * 0.42, base - s * 0.08); k.stroke(); } });
}

export function barrel(c: Ctx, x: number, base: number, s: number, u: number): void {
  groundShadow(c, x + s * 0.42, base, s * 0.6, s * 0.1, 0.28);
  cel(c, (p) => { p.moveTo(x - s * 0.36, base); p.quadraticCurveTo(x - s * 0.5, base - s * 0.55, x - s * 0.36, base - s * 1.1); p.lineTo(x + s * 0.36, base - s * 1.1); p.quadraticCurveTo(x + s * 0.5, base - s * 0.55, x + s * 0.36, base); p.closePath(); }, '#8a5a34', { lw: ol(u), shade: s * 0.1, light: s * 0.07, rim: '#e0b58a',
    detail: (k) => { for (const f of [0.22, 0.8]) { k.fillStyle = '#4a4f55'; k.fillRect(x - s * 0.55, base - s * f - s * 0.05, s * 1.1, s * 0.1); } } });
}

/** Lampu taman bertiang: kaca hangat (menyala bila `lit`). */
export function lamp(c: Ctx, x: number, base: number, h: number, u: number, lit: boolean): void {
  groundShadow(c, x + h * 0.14, base, h * 0.16, h * 0.03, 0.3);
  celR(c, x - h * 0.03, base - h * 0.78, h * 0.06, h * 0.78, h * 0.02, '#3b4046', { lw: ol(u) * 0.9, shade: h * 0.02, light: h * 0.012, rim: '#a7b1b6' });
  celR(c, x - h * 0.09, base - h * 0.06, h * 0.18, h * 0.06, h * 0.02, '#4b5259', { lw: ol(u) * 0.9, shade: 1.2, light: 0.8, rim: null });
  if (lit) { const g = c.createRadialGradient(x, base - h * 0.88, 0, x, base - h * 0.88, h * 0.55); g.addColorStop(0, 'rgba(255,214,120,0.75)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.fillRect(x - h * 0.6, base - h * 1.5, h * 1.2, h * 1.2); }
  cel(c, pShape([[x - h * 0.11, base - h * 0.78], [x - h * 0.08, base - h * 0.98], [x + h * 0.08, base - h * 0.98], [x + h * 0.11, base - h * 0.78]]), lit ? '#ffd66e' : '#e2c27a', { lw: ol(u) * 0.9, shade: h * 0.02, light: h * 0.03, rim: '#fff4c8' });
  cel(c, pShape([[x - h * 0.14, base - h * 0.98], [x, base - h * 1.1], [x + h * 0.14, base - h * 0.98]]), '#3b4046', { lw: ol(u) * 0.9, shade: 1.4, light: 1, rim: null });
}

/** Sumur batu beratap kayu. */
export function well(c: Ctx, x: number, base: number, s: number, u: number): void {
  groundShadow(c, x + s * 0.5, base, s * 0.85, s * 0.13, 0.28);
  celR(c, x - s * 0.5, base - s * 0.5, s, s * 0.5, s * 0.05, '#9a9ea0', { lw: ol(u), shade: s * 0.08, light: s * 0.05, rim: '#e6ecee',
    detail: (k) => { k.strokeStyle = shade('#9a9ea0', -0.3); k.lineWidth = 1.1; for (let i = 1; i < 3; i++) { k.beginPath(); k.moveTo(x - s * 0.5, base - (i / 3) * s * 0.5); k.lineTo(x + s * 0.5, base - (i / 3) * s * 0.5); k.stroke(); } for (const dx of [-0.25, 0.15, 0.38]) { k.beginPath(); k.moveTo(x + dx * s, base - s * 0.5); k.lineTo(x + dx * s, base - s * 0.33); k.stroke(); } } });
  celR(c, x - s * 0.44, base - s * 1.05, s * 0.08, s * 0.58, s * 0.02, '#7a4e2c', { lw: ol(u) * 0.8, shade: 1, light: 0.7, rim: null });
  celR(c, x + s * 0.36, base - s * 1.05, s * 0.08, s * 0.58, s * 0.02, '#7a4e2c', { lw: ol(u) * 0.8, shade: 1, light: 0.7, rim: null });
  celP(c, [[x - s * 0.62, base - s * 1.02], [x, base - s * 1.34], [x + s * 0.62, base - s * 1.02]], '#a3593a', { lw: ol(u), shade: s * 0.07, light: s * 0.05, rim: '#f0b393' });
}

/* ───────────────────────── Tanah, batu pijak, genangan ───────────────────────── */

/** Gumpalan lumpur (tanah basah): soilA di tengah, soilB di tepi + kerikil. */
export function mud(c: Ctx, cx: number, cy: number, rx: number, ry: number, soilA: string, soilB: string, rnd: Rnd): void {
  c.save(); c.globalAlpha = 0.85;
  celE(c, cx, cy, rx, ry, soilB, { lw: 0, shade: ry * 0.3, light: ry * 0.2, rim: null });
  celE(c, cx, cy - ry * 0.08, rx * 0.84, ry * 0.8, soilA, { lw: 0, shade: ry * 0.25, light: ry * 0.18, rim: null });
  c.restore();
  c.fillStyle = shade(soilB, -0.15); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(cx + (rnd() - 0.5) * rx * 1.3, cy + (rnd() - 0.4) * ry, 1.4, 0.9, 0, 0, Math.PI * 2); c.fill(); }
}

/** Genangan air: tepi tanah gelap, badan biru, pantulan langit, riak. */
export function puddle(c: Ctx, cx: number, cy: number, rx: number, ry: number, sky: string, u: number): void {
  celE(c, cx, cy + ry * 0.16, rx * 1.08, ry * 1.06, '#3d2a1c', { lw: 0, shade: 0, light: 0, rim: null });
  celE(c, cx, cy, rx, ry, '#5d9bc2', { lw: ol(u) * 0.8, stroke: '#2a5470', shade: ry * 0.5, light: ry * 0.3, rim: '#d7efff',
    detail: (k) => {
      const g = k.createLinearGradient(cx, cy - ry, cx, cy + ry); g.addColorStop(0, sky); g.addColorStop(1, 'rgba(60,110,150,0)'); k.globalAlpha = 0.6; k.fillStyle = g; k.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); k.globalAlpha = 1;
      k.strokeStyle = 'rgba(255,255,255,0.7)'; k.lineWidth = Math.max(0.8, u * 0.02); k.lineCap = 'round';
      k.beginPath(); k.ellipse(cx + rx * 0.2, cy + ry * 0.1, rx * 0.5, ry * 0.45, 0, 0.15 * Math.PI, 0.85 * Math.PI); k.stroke();
      k.beginPath(); k.ellipse(cx - rx * 0.2, cy, rx * 0.28, ry * 0.25, 0, 1.1 * Math.PI, 1.9 * Math.PI); k.stroke();
    } });
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(cx - rx * 0.45, cy - ry * 0.32, rx * 0.18, ry * 0.1, -0.2, 0, Math.PI * 2); c.fill();
}

/** Batu pijakan pipih (jalur zombie). */
export function slab(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string, u: number): void {
  celE(c, cx, cy + ry * 0.2, rx, ry, shade(col, -0.22), { lw: ol(u) * 0.8, shade: 0, light: 0, rim: null });
  celE(c, cx, cy, rx, ry * 0.88, col, { lw: ol(u) * 0.8, shade: ry * 0.35, light: ry * 0.25, rim: '#ffffff' });
}

/** Retakan tanah dengan cahaya lava merah tipis (arena bos). */
export function crack(c: Ctx, x: number, y: number, len: number, u: number, rnd: Rnd): void {
  let cx = x, cy = y; c.lineCap = 'round'; c.lineJoin = 'round';
  const pts: [number, number][] = [[cx, cy]];
  for (let k = 0; k < 6; k++) { cx += (rnd() - 0.45) * len * 0.34; cy += (0.04 + rnd() * 0.2) * len; pts.push([cx, cy]); }
  const stroke = (col: string, w: number): void => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); };
  stroke('rgba(20,6,4,0.9)', Math.max(2.4, u * 0.05)); stroke('rgba(255,110,50,0.5)', Math.max(0.9, u * 0.016));
}

/** Mahkota daun kecil di pucuk bukit (pohon jauh): hanya siluet dua-warna. */
export function farTree(c: Ctx, x: number, base: number, h: number, col: string): void {
  c.fillStyle = shade(col, -0.1); c.beginPath(); c.rect(x - h * 0.03, base - h * 0.3, h * 0.06, h * 0.3); c.fill();
  c.fillStyle = col; c.beginPath(); c.ellipse(x, base - h * 0.62, h * 0.3, h * 0.4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = shade(col, 0.1); c.beginPath(); c.ellipse(x - h * 0.08, base - h * 0.72, h * 0.16, h * 0.2, -0.4, 0, Math.PI * 2); c.fill();
}
