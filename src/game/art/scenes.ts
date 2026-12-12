import { ENVIRONMENTS, type EnvironmentDef } from '../data/stages';
import { cel, celE, celP, celR, pShape, shade, INK, type Ctx } from './primitives';
import { barrel, bush, crate, fence, flower, groundShadow, lamp, ol, rock, slab, tuft, well, type Rnd } from './scenery';
import { lightingFor, mix, paintBackTrees, paintFarLand, paintSky } from './sky';
import { mulberry32 } from './background';

/**
 * Stage 09-V4 — pemandangan penuh (bukan papan): latar layar judul, latar peta level, dan thumbnail tiap lingkungan
 * di kartu level/Survival/Challenge. Memakai toolkit scenery/sky yang sama dengan papan sehingga gayanya satu keluarga.
 * Dilukis sekali per (jenis, lingkungan, ukuran) lalu di-cache sebagai data URL JPEG (tanpa transparansi).
 */
export type SceneKind = 'title' | 'map' | 'thumb';

/** Rumah Wak We tampak depan: dasar batu, plester krem berkerangka kayu, atap genteng merah, pintu lengkung, dua jendela berdaun. */
function cottage(c: Ctx, x: number, base: number, w: number, h: number, lit: boolean, u: number, flowers: boolean): void {
  const wallH = h * 0.52, top = base - wallH;
  groundShadow(c, x + w * 0.58, base, w * 0.66, u * 0.06, 0.3);
  celR(c, x, top, w, wallH, 0, '#efe0bf', { lw: ol(u) * 1.1, shade: w * 0.03, light: w * 0.02, rim: '#fff7e0' });
  const sb = wallH * 0.28;
  celR(c, x, base - sb, w, sb, 0, '#9a9ea0', { lw: ol(u), shade: 2.4, light: 1.6, rim: null,
    detail: (k) => { k.strokeStyle = shade('#9a9ea0', -0.3); k.lineWidth = 1; for (let j = 1; j < 3; j++) { k.beginPath(); k.moveTo(x, base - sb + (j / 3) * sb); k.lineTo(x + w, base - sb + (j / 3) * sb); k.stroke(); } for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const bx = x + (i + (j % 2) * 0.5) * (w / 8); k.beginPath(); k.moveTo(bx, base - sb + (j / 3) * sb); k.lineTo(bx, base - sb + ((j + 1) / 3) * sb); k.stroke(); } } });
  const bm = Math.max(3, w * 0.03);
  for (const bx of [x, x + w - bm, x + w * 0.5 - bm / 2]) celR(c, bx, top, bm, wallH - sb, 1, '#8a5a34', { lw: ol(u) * 0.9, shade: 1.2, light: 0.9, rim: null });
  // pintu lengkung di tengah
  const dw = w * 0.2, dx = x + w * 0.5 - dw / 2, dy = base - sb - wallH * 0.52 + sb * 0.2, dh = base - dy;
  cel(c, (p) => { p.moveTo(dx, base); p.lineTo(dx, dy + dw * 0.5); p.arc(dx + dw / 2, dy + dw * 0.5, dw / 2, Math.PI, 0); p.lineTo(dx + dw, base); p.closePath(); }, '#8a5530', { lw: ol(u), shade: dw * 0.07, light: dw * 0.05, rim: '#d9a070',
    detail: (k) => { k.strokeStyle = 'rgba(40,18,4,0.5)'; k.lineWidth = 1; for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(dx + (i / 4) * dw, dy); k.lineTo(dx + (i / 4) * dw, base); k.stroke(); } } });
  celE(c, dx + dw * 0.78, dy + dh * 0.6, Math.max(1.6, dw * 0.06), Math.max(1.6, dw * 0.06), '#ffd24a', { lw: ol(u) * 0.6, shade: 0.6, light: 0.5, rim: null });
  celR(c, dx - dw * 0.15, base - 3, dw * 1.3, 3, 1, '#b9bcbd', { lw: ol(u) * 0.7, shade: 0.8, light: 0.6, rim: null });
  // dua jendela berdaun
  for (const wx0 of [x + w * 0.1, x + w * 0.7]) {
    const ww = w * 0.2, wy = top + wallH * 0.14, wh = wallH * 0.34;
    celR(c, wx0 - 2, wy - 2, ww + 4, wh + 4, 3, '#9a6a3c', { lw: ol(u), shade: 1.4, light: 1, rim: '#e6bd8c' });
    const g = c.createLinearGradient(wx0, wy, wx0, wy + wh);
    if (lit) { g.addColorStop(0, '#ffe7a0'); g.addColorStop(1, '#f2b45a'); } else { g.addColorStop(0, '#bfeaf8'); g.addColorStop(1, '#7fc2e0'); }
    c.fillStyle = g; c.fillRect(wx0, wy, ww, wh);
    c.strokeStyle = '#7a4e2c'; c.lineWidth = Math.max(1.2, u * 0.03); c.beginPath(); c.moveTo(wx0 + ww / 2, wy); c.lineTo(wx0 + ww / 2, wy + wh); c.moveTo(wx0, wy + wh / 2); c.lineTo(wx0 + ww, wy + wh / 2); c.stroke();
    for (const sx of [wx0 - ww * 0.3, wx0 + ww * 1.02]) celR(c, sx, wy - 1, ww * 0.28, wh + 2, 2, '#4f8a58', { lw: ol(u) * 0.8, shade: 1, light: 0.8, rim: '#a6d79a' });
    if (flowers) celR(c, wx0 - 4, wy + wh + 2, ww + 8, Math.max(4, wh * 0.18), 2, '#8a5a34', { lw: ol(u) * 0.8, shade: 1, light: 0.8, rim: null });
  }
  // atap genteng (limas bertrapesium) + bubungan + cerobong
  const rx0 = x - w * 0.1, rx1 = x + w * 1.1, ry = top + h * 0.02, apex = base - h;
  celR(c, x + w * 0.74, apex + h * 0.02, w * 0.1, h * 0.28, 1, '#a77a5a', { lw: ol(u), shade: 1.6, light: 1.2, rim: '#e0b79a' });
  cel(c, pShape([[rx0, ry], [x + w * 0.2, apex], [x + w * 0.8, apex], [rx1, ry]]), '#c24a30', { lw: ol(u) * 1.1, shade: h * 0.04, light: h * 0.03, rim: '#f0a080',
    detail: (k) => { const th = Math.max(4, h * 0.07), tw = th * 1.5; k.strokeStyle = 'rgba(70,14,6,0.55)'; k.lineWidth = 1.1; for (let j = 0; ry - j * th > apex; j++) { const yy = ry - j * th; for (let xx = rx0 - (j % 2) * tw * 0.5; xx < rx1; xx += tw) { k.beginPath(); k.arc(xx + tw / 2, yy - th, tw / 2, 0.05 * Math.PI, 0.95 * Math.PI); k.stroke(); } } } });
  celR(c, rx0 - 2, ry - 1, rx1 - rx0 + 4, Math.max(3, h * 0.045), 2, '#6a3f22', { lw: ol(u), shade: 1, light: 0.8, rim: null });
}

/** Pagar depan, semak berbunga, batu pijakan yang berkelok menuju pintu. */
function pathTo(c: Ctx, x0: number, y0: number, x1: number, y1: number, n: number, col: string, u: number): void {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, s = 0.55 + 0.9 * t; // makin dekat penonton makin besar
    const cx = x0 + (x1 - x0) * t + Math.sin(t * 5) * u * 0.25 * t, cy = y0 + (y1 - y0) * t;
    slab(c, cx, cy, u * 0.3 * s, u * 0.1 * s, shade(col, ((i * 7) % 5) * 0.012 - 0.02), u);
  }
}

export function paintScene(c: Ctx, W: number, H: number, env: EnvironmentDef, kind: SceneKind): void {
  const rnd: Rnd = mulberry32(env.id.length * 104729 + (kind === 'thumb' ? 7 : kind === 'map' ? 11 : 13));
  const u = H * (kind === 'thumb' ? 0.36 : 0.3), L = lightingFor(env), p = env.palette;
  const horizon = H * 0.5, groundTop = H * 0.58;
  paintSky(c, W, H, horizon, env, rnd, u);
  paintFarLand(c, W, groundTop, horizon, env, rnd, u);
  paintBackTrees(c, W, groundTop + 2, env, rnd, u * 0.8);

  // rumput bertingkat perspektif (pita bergantian makin lebar ke bawah)
  const g = c.createLinearGradient(0, groundTop, 0, H); g.addColorStop(0, shade(p.grass, 0.06)); g.addColorStop(1, shade(p.grass, -0.12)); c.fillStyle = g; c.fillRect(0, groundTop - 1, W, H - groundTop + 1);
  const bands = 7;
  for (let i = 0; i < bands; i++) {
    const y0 = groundTop + (H - groundTop) * Math.pow(i / bands, 1.5), y1 = groundTop + (H - groundTop) * Math.pow((i + 1) / bands, 1.5);
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,30,0,0.06)'; c.fillRect(0, y0, W, y1 - y0);
  }
  const dark = shade(p.grass, -0.14), light = shade(p.grass, 0.24);
  for (let i = 0; i < Math.round((W * H) / (kind === 'thumb' ? 700 : 2600)); i++) tuft(c, rnd() * W, groundTop + 4 + rnd() * (H - groundTop - 4), u * (0.06 + rnd() * 0.07), dark, light);

  fence(c, 0, W, groundTop, u * 0.5, p.fence, u * 0.75, { broken: env.bossArena });
  const lit = L.warmWindows;
  const hw = W * (kind === 'thumb' ? 0.3 : 0.26), hh = hw * 0.82, hx = W * (kind === 'title' ? 0.1 : 0.08);
  cottage(c, hx, groundTop + u * 0.18, hw, hh, lit, u * 0.7, kind !== 'thumb');
  pathTo(c, hx + hw * 0.5, groundTop + u * 0.3, W * 0.52, H - u * 0.06, kind === 'thumb' ? 4 : 7, '#c4b390', u * (kind === 'thumb' ? 0.8 : 1));
  if (env.puddles) { // genangan kecil di halaman (tanah basah/hujan)
    for (const [fx, fy] of [[0.62, 0.78], [0.78, 0.9], [0.4, 0.92]] as const) {
      celE(c, W * fx, H * fy, u * 0.4, u * 0.1, '#5d9bc2', { lw: ol(u) * 0.7, stroke: '#2a5470', shade: 2, light: 1.4, rim: '#d7efff' });
      c.fillStyle = 'rgba(255,255,255,0.65)'; c.beginPath(); c.ellipse(W * fx - u * 0.12, H * fy - u * 0.02, u * 0.12, u * 0.02, -0.2, 0, Math.PI * 2); c.fill();
    }
  }
  // semak berbunga di sepanjang pagar + props di tepi
  const nB = Math.max(3, Math.round(W / (u * 1.1)));
  for (let i = 0; i < nB; i++) {
    const x = (i + 0.5 + (rnd() - 0.5) * 0.4) * (W / nB);
    if (x > hx - u * 0.3 && x < hx + hw + u * 0.3) continue;
    bush(c, x, groundTop + u * (0.16 + rnd() * 0.08), u * (0.28 + rnd() * 0.12), shade(p.grass, -0.1 - rnd() * 0.06), u, rnd() > 0.4 ? ['#ff8fb8', '#ffe066', '#ffffff'].slice(0, 2 + Math.floor(rnd() * 2)) : []);
  }
  if (kind !== 'thumb') {
    well(c, W * 0.82, groundTop + u * 0.62, u * 0.62, u * 0.9);
    lamp(c, W * 0.68, groundTop + u * 0.56, u * 1.05, u * 0.9, lit);
    crate(c, W * 0.9, H - u * 0.28, u * 0.36, u); barrel(c, W * 0.95, H - u * 0.22, u * 0.34, u);
    rock(c, W * 0.3, H - u * 0.12, u * 0.2, u);
    for (let i = 0; i < 26; i++) flower(c, rnd() * W, groundTop + u * 0.3 + rnd() * (H - groundTop - u * 0.4), Math.max(2, u * 0.05), ['#ffffff', '#ff8fb8', '#ffe066', '#c9a8ff'][i % 4]!);
  }

  // cuaca statis pada gambar
  if (L.rain) { c.save(); c.strokeStyle = 'rgba(220,235,255,0.5)'; c.lineWidth = Math.max(1, u * 0.012); c.lineCap = 'round'; for (let i = 0; i < Math.round((W * H) / 2600); i++) { const x = rnd() * W, y = rnd() * H, l = u * (0.12 + rnd() * 0.1); c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.3, y + l); c.stroke(); } c.restore(); }
  if (L.fog) { for (const [fy, a] of [[0.46, 0.5], [0.62, 0.42], [0.8, 0.3]] as const) { const gg = c.createLinearGradient(0, H * fy - u * 0.5, 0, H * fy + u * 0.5); gg.addColorStop(0, 'rgba(236,244,247,0)'); gg.addColorStop(0.5, `rgba(236,244,247,${a})`); gg.addColorStop(1, 'rgba(236,244,247,0)'); c.fillStyle = gg; c.fillRect(0, H * fy - u * 0.5, W, u); } }
  if (L.ember) { c.fillStyle = 'rgba(255,150,70,0.85)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(rnd() * W, rnd() * H, 0.9 + rnd() * 1.6, 0, Math.PI * 2); c.fill(); } }
  c.fillStyle = env.overlay.color; c.globalAlpha = env.overlay.alpha; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${env.id === 'malam' ? 0.34 : 0.16})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
  void celP; void INK; void mix;
}

/* ───────── Cache data URL ───────── */
const urlCache = new Map<string, string>();
export const sceneCacheSize = (): number => urlCache.size;
export function clearSceneCache(): void { urlCache.clear(); }

const SIZE: Record<SceneKind, [number, number]> = { title: [960, 540], map: [960, 540], thumb: [320, 160] };

/** Data URL (JPEG) pemandangan; '' bila canvas 2D tidak tersedia (mis. jsdom) sehingga pemanggil jatuh ke gradasi CSS. */
export function sceneDataUrl(envId: string, kind: SceneKind): string {
  const key = `${kind}:${envId}`;
  const hit = urlCache.get(key);
  if (hit !== undefined) return hit;
  let url = '';
  try {
    const env = ENVIRONMENTS.find((e) => e.id === envId) ?? ENVIRONMENTS[0]!;
    const [w, h] = SIZE[kind];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    if (c && typeof cv.toDataURL === 'function') {
      paintScene(c, w, h, env, kind);
      const out = cv.toDataURL('image/jpeg', 0.84);
      url = out.startsWith('data:image/') ? out : '';
    }
  } catch { url = ''; }
  urlCache.set(key, url);
  return url;
}
