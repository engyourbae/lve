export type Ctx = CanvasRenderingContext2D;
export const INK = '#16242a';

/** Pengali ketebalan garis tepi (Stage 05C: garis tepi tebal bergaya kartun). */
export const OUTLINE = 1.4;
const HEX = /^#[0-9a-f]{6}$/i;

/** Warna heks → gradasi vertikal terang→gelap pada kotak pembatas; warna lain dikembalikan apa adanya. */
function fillFor(c: Ctx, fill: string, x0: number, y0: number, x1: number, y1: number): string | CanvasGradient {
  if (!HEX.test(fill) || y1 - y0 < 4) return fill;
  const g = c.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.25, y1);
  g.addColorStop(0, shade(fill, 0.13)); g.addColorStop(0.55, fill); g.addColorStop(1, shade(fill, -0.13));
  return g;
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke = INK, lw = 3, rot = 0): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = lw > 0 ? fillFor(c, fill, x - rx, y - ry, x + rx, y + ry) : fill; c.fill();
  if (lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw * OUTLINE; c.stroke(); }
  // kilap lembut pada bentuk besar berwarna: memberi volume
  if (lw > 0 && rx > 11 && ry > 11 && HEX.test(fill) && fill.toLowerCase() !== '#ffffff') {
    c.save(); c.globalAlpha = 0.2; c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.36, ry * 0.2, -0.5, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
}

export function poly(c: Ctx, pts: readonly [number, number][], fill: string, stroke = INK, lw = 3, close = true): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  if (close) c.closePath();
  const ys = pts.map((q) => q[1]), xs = pts.map((q) => q[0]);
  c.fillStyle = lw > 0 ? fillFor(c, fill, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) : fill; c.fill();
  if (lw > 0) { c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = lw * OUTLINE; c.stroke(); }
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = INK, lw = 3): void {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.fillStyle = lw > 0 ? fillFor(c, fill, x, y, x + w, y + h) : fill; c.fill();
  if (lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw * OUTLINE; c.stroke(); }
}

/** Daun melengkung dari (x,y) ke arah angle (rad) sepanjang len. */
export function leaf(c: Ctx, x: number, y: number, len: number, wid: number, angle: number, fill: string, stroke = INK): void {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -wid, len, 0);
  c.quadraticCurveTo(len * 0.5, wid, 0, 0);
  c.fillStyle = fillFor(c, fill, 0, -wid, len, wid); c.fill(); c.lineWidth = 2.5 * OUTLINE; c.strokeStyle = stroke; c.stroke();
  c.beginPath(); c.moveTo(len * 0.1, 0); c.lineTo(len * 0.85, 0);
  c.strokeStyle = shade(fill, -0.18); c.lineWidth = 1.6; c.stroke();
  c.restore();
}

export type Expression = 'happy' | 'calm' | 'angry' | 'focused' | 'proud' | 'dead' | 'groan' | 'sad' | 'scared';

/** Wajah: mata + mulut. `closed` = kedip. */
export function face(c: Ctx, cx: number, cy: number, s: number, expr: Expression, closed: boolean, eyeColor = INK): void {
  const gap = 10 * s, er = 6.6 * s;
  c.lineCap = 'round';
  for (const dir of [-1, 1]) {
    const ex = cx + dir * gap;
    if (expr === 'dead') {
      c.strokeStyle = INK; c.lineWidth = 2.8 * s;
      c.beginPath(); c.moveTo(ex - 4.2 * s, cy - 4.2 * s); c.lineTo(ex + 4.2 * s, cy + 4.2 * s);
      c.moveTo(ex + 4.2 * s, cy - 4.2 * s); c.lineTo(ex - 4.2 * s, cy + 4.2 * s); c.stroke();
    } else if (closed) {
      c.strokeStyle = INK; c.lineWidth = 2.8 * s;
      c.beginPath(); c.arc(ex, cy, er * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    } else {
      // mata besar: putih, iris berwarna, pupil gelap, dua kilau; melirik ke depan (kiri)
      ellipse(c, ex, cy, er, er * 1.12, '#ffffff', INK, 1.9 * s);
      const px = ex - 1.3 * s;
      ellipse(c, px, cy + 0.6 * s, er * 0.66, er * 0.76, eyeColor === INK ? '#4a3a2a' : eyeColor, 'rgba(0,0,0,0)', 0);
      ellipse(c, px - 0.2 * s, cy + 0.8 * s, er * 0.4, er * 0.48, '#0c1012', 'rgba(0,0,0,0)', 0);
      ellipse(c, px - 1.8 * s, cy - 1.9 * s, er * 0.22, er * 0.22, '#ffffff', '#fff', 0);
      ellipse(c, px + 1.6 * s, cy + 2 * s, er * 0.1, er * 0.1, '#ffffff', '#fff', 0);
      if (expr === 'groan') { c.strokeStyle = INK; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(ex - er, cy - er * 0.2); c.lineTo(ex + er, cy - er * 0.55); c.stroke(); } // kelopak berat
    }
    if (expr === 'sad' || expr === 'scared') { // alis: sedih = miring ke atas di tengah; kaget = tinggi melengkung
      c.strokeStyle = INK; c.lineWidth = 2.6 * s; c.beginPath();
      if (expr === 'sad') { c.moveTo(ex - dir * 6 * s, cy - 8 * s); c.lineTo(ex + dir * 5 * s, cy - 12.5 * s); } else { c.arc(ex, cy - 11 * s, 6 * s, 1.15 * Math.PI, 1.85 * Math.PI); }
      c.stroke();
    }
    if (expr === 'angry' || expr === 'focused') {
      c.strokeStyle = INK; c.lineWidth = 3.2 * s;
      c.beginPath(); c.moveTo(ex - dir * 6 * s, cy - 10 * s); c.lineTo(ex + dir * 5 * s, cy - 6 * s - (expr === 'angry' ? 3.5 * s : 0)); c.stroke();
    }
  }
  c.strokeStyle = INK; c.lineWidth = 2.8 * s; c.fillStyle = INK;
  const my = cy + 12 * s;
  c.beginPath();
  if (expr === 'happy' || expr === 'proud') {
    c.arc(cx, my - 4.5 * s, 7 * s, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    if (expr === 'happy') { c.save(); c.globalAlpha = 0.28; ellipse(c, cx - gap * 1.25, cy + 7 * s, 3.4 * s, 2.2 * s, '#ff5a7a', '#ff5a7a', 0); ellipse(c, cx + gap * 1.25, cy + 7 * s, 3.4 * s, 2.2 * s, '#ff5a7a', '#ff5a7a', 0); c.restore(); }
  }
  else if (expr === 'calm') { c.moveTo(cx - 4.5 * s, my); c.quadraticCurveTo(cx, my + 3.5 * s, cx + 4.5 * s, my); c.stroke(); }
  else if (expr === 'angry') { c.moveTo(cx - 7 * s, my + 2 * s); c.quadraticCurveTo(cx, my - 6 * s, cx + 7 * s, my + 2 * s); c.stroke(); }
  else if (expr === 'sad') { c.arc(cx, my + 6 * s, 6 * s, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); c.save(); c.fillStyle = '#7ad0ff'; c.beginPath(); c.ellipse(cx + gap * 1.15, cy + 9 * s, 1.8 * s, 3 * s, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  else if (expr === 'scared') { c.ellipse(cx, my + 1 * s, 4 * s, 5.2 * s, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a22'; c.fill(); c.stroke(); }
  else if (expr === 'groan' || expr === 'dead') { c.ellipse(cx, my, 5 * s, 6.2 * s, 0, 0, Math.PI * 2); c.fill(); }
  else { c.moveTo(cx - 3.5 * s, my); c.lineTo(cx + 3.5 * s, my); c.stroke(); }
}

export function shadowBlob(c: Ctx, cx: number, cy: number, rx: number): void {
  c.save(); const g = c.createRadialGradient(cx, cy, 0, cx, cy, rx);
  g.addColorStop(0, 'rgba(10,30,0,0.55)'); g.addColorStop(0.65, 'rgba(10,30,0,0.28)'); g.addColorStop(1, 'rgba(10,30,0,0)');
  c.translate(cx, cy); c.scale(1, 0.26); c.translate(-cx, -cy); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rx, 0, Math.PI * 2); c.fill(); c.restore();
}

/* ───────────────────────── Stage 09-V2: toolkit cel-shading ─────────────────────────
 * Bentuk = fungsi yang mengisi Path2D. `cel` menggambar: warna dasar → bayangan tegas (bulan sabit
 * kanan-bawah) → cahaya (kiri-atas) → rim light tipis (kanan-bawah) → garis tepi tebal gelap.
 * Cahaya selalu dari kiri-atas, sehingga semua tanaman konsisten. */
export type Shape = (p: Path2D) => void;
export type Look = 1 | -1;

export interface CelOpts {
  /** Lebar garis tepi (dikali OUTLINE). 0 = tanpa garis tepi. */
  lw?: number; stroke?: string;
  /** Geser bayangan/cahaya (px logis); 0 = matikan. */
  shade?: number; light?: number;
  /** Warna rim light; null = tanpa. */
  rim?: string | null;
  /** Isi tambahan (tekstur) di dalam bentuk, sebelum garis tepi. */
  detail?: (c: Ctx) => void;
}

const MOVE = (dx: number, dy: number) => ({ a: 1, b: 0, c: 0, d: 1, e: dx, f: dy });

export function cel(c: Ctx, shape: Shape, fill: string, o: CelOpts = {}): void {
  if (typeof Path2D === 'undefined') { // cadangan (browser sangat lama / lingkungan tanpa Path2D): bentuk datar tanpa shading; API jalur Path2D = subset API konteks
    c.beginPath(); shape(c as unknown as Path2D); c.fillStyle = fill; c.fill();
    if ((o.lw ?? 3) > 0) { c.lineJoin = 'round'; c.strokeStyle = o.stroke ?? INK; c.lineWidth = (o.lw ?? 3) * OUTLINE; c.stroke(); }
    return;
  }
  const P = new Path2D(); shape(P);
  const lw = o.lw ?? 3, sh = o.shade ?? 5, li = o.light ?? 3.2, rim = o.rim === undefined ? '#ffffff' : o.rim;
  c.save();
  c.fillStyle = fill; c.fill(P);
  c.clip(P);
  if (sh > 0) { // bayangan: bagian P yang tidak tertutup P yang digeser ke kiri-atas
    const Q = new Path2D(); Q.addPath(P); Q.addPath(P, MOVE(-sh, -sh * 0.9));
    c.fillStyle = shade(fill, -0.2); c.fill(Q, 'evenodd');
  }
  if (li > 0) { // cahaya: bagian P yang tidak tertutup P yang digeser ke kanan-bawah
    const R = new Path2D(); R.addPath(P); R.addPath(P, MOVE(li, li * 0.9));
    c.fillStyle = shade(fill, 0.2); c.fill(R, 'evenodd');
  }
  if (rim && sh > 0) { // rim light: garis tipis di tepi kanan-bawah (pantulan)
    const S = new Path2D(); S.addPath(P); S.addPath(P, MOVE(-1.7, -1.5));
    c.globalAlpha = 0.5; c.fillStyle = rim; c.fill(S, 'evenodd'); c.globalAlpha = 1;
  }
  o.detail?.(c);
  c.restore();
  if (lw > 0) { c.lineJoin = 'round'; c.strokeStyle = o.stroke ?? INK; c.lineWidth = lw * OUTLINE; c.stroke(P); }
}

/* Bentuk dasar */
export const eShape = (x: number, y: number, rx: number, ry: number, rot = 0): Shape => (p) => { p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
export const rShape = (x: number, y: number, w: number, h: number, r: number): Shape => (p) => { p.roundRect(x, y, w, h, r); };
export const pShape = (pts: readonly [number, number][]): Shape => (p) => { pts.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y))); p.closePath(); };
/** Daun bervolume: pangkal (x,y), arah angle, panjang len, lebar wid. */
export const leafShape = (x: number, y: number, len: number, wid: number, angle: number): Shape => (p) => {
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const T = (u: number, v: number): [number, number] => [x + u * ca - v * sa, y + u * sa + v * ca];
  p.moveTo(...T(0, 0));
  const a = T(len * 0.45, -wid * 1.25), b = T(len, 0), c2 = T(len * 0.45, wid * 1.25);
  p.quadraticCurveTo(a[0], a[1], b[0], b[1]); p.quadraticCurveTo(c2[0], c2[1], ...T(0, 0));
};

export const celE = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, o?: CelOpts & { rot?: number }) => cel(c, eShape(x, y, rx, ry, o?.rot ?? 0), fill, o);
export const celR = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, o?: CelOpts) => cel(c, rShape(x, y, w, h, r), fill, o);
export const celP = (c: Ctx, pts: readonly [number, number][], fill: string, o?: CelOpts) => cel(c, pShape(pts), fill, o);
export function celLeaf(c: Ctx, x: number, y: number, len: number, wid: number, angle: number, fill: string, o?: CelOpts): void {
  cel(c, leafShape(x, y, len, wid, angle), fill, { shade: 3, light: 2, lw: 2.4, ...o, detail: (k) => {
    // tulang daun
    const ca = Math.cos(angle), sa = Math.sin(angle);
    k.strokeStyle = shade(fill, -0.3); k.lineWidth = 1.3; k.lineCap = 'round'; k.beginPath();
    k.moveTo(x + ca * len * 0.12, y + sa * len * 0.12); k.lineTo(x + ca * len * 0.82, y + sa * len * 0.82); k.stroke();
    o?.detail?.(k);
  } });
}

/** Tangkai melengkung bergaris tepi: dari (x0,y0) ke (x1,y1) dengan lengkung kontrol (cx,cy). */
export function stemV2(c: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, col: string): void {
  c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1);
  c.strokeStyle = INK; c.lineWidth = w + 3.6; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
  c.strokeStyle = shade(col, 0.22); c.lineWidth = Math.max(1.2, w * 0.28); c.beginPath(); c.moveTo(x0 - w * 0.2, y0); c.quadraticCurveTo(cx - w * 0.2, cy, x1 - w * 0.2, y1); c.stroke();
}

/** Gundukan tanah bervolume + butir tanah (alas semua tanaman). */
export function moundV2(c: Ctx, cx: number, w: number): void {
  celE(c, cx, 117, w, 7.5, '#7a4e2c', { lw: 2.6, shade: 3, light: 2.4, rim: '#e0b58a' });
  c.fillStyle = '#4e2f18';
  for (const [dx, dy] of [[-0.45, -1.5], [0.2, 0.6], [0.55, -1], [-0.1, -2.6]] as const) { c.beginPath(); c.ellipse(cx + dx * w * 0.8, 117 + dy, 1.6, 1, 0, 0, Math.PI * 2); c.fill(); }
}

/** Kilau kecil (titik terang) di dalam bentuk; pakai sebagai `detail`. */
export function glint(c: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.5, a = 0.7): void {
  c.save(); c.globalAlpha = a; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); c.restore();
}

export type Mood = 'calm' | 'happy' | 'scared' | 'focused' | 'proud' | 'wilt';

export interface FaceOpts { s?: number; iris?: string; look?: Look; closed?: boolean; blush?: boolean; browless?: boolean }

/** Wajah V2: mata besar mengilap, alis, mulut, per suasana hati. Semua tanaman memakainya agar konsisten. */
export function faceV2(c: Ctx, cx: number, cy: number, mood: Mood, o: FaceOpts = {}): void {
  const s = o.s ?? 1, look = o.look ?? 1, iris = o.iris ?? '#3a2a1c';
  const gap = 9.6 * s, er = 6.9 * s;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const eyes: [number, number][] = [[cx - gap, cy], [cx + gap, cy]];
  const closed = o.closed || mood === 'wilt';
  for (const [i, [ex, ey]] of eyes.entries()) {
    const dir = i === 0 ? -1 : 1;
    if (mood === 'happy') { // mata senang ^ ^
      c.strokeStyle = INK; c.lineWidth = 3 * s; c.beginPath(); c.arc(ex, ey + 2.2 * s, er * 0.82, 1.12 * Math.PI, 1.88 * Math.PI); c.stroke();
    } else if (closed) { // kedip / layu: kelopak turun
      c.strokeStyle = INK; c.lineWidth = 3 * s; c.beginPath();
      if (mood === 'wilt') { c.moveTo(ex - er * 0.8, ey - 0.5 * s); c.quadraticCurveTo(ex, ey + 3 * s, ex + er * 0.8, ey + 1.6 * s * dir * -1 + 1.2 * s); }
      else c.arc(ex, ey - 1.2 * s, er * 0.8, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();
    } else {
      const sc = mood === 'scared';
      const rx = er * (sc ? 1.12 : 1), ry = er * (sc ? 1.25 : 1.16);
      celE(c, ex, ey, rx, ry, '#ffffff', { lw: 1.9 * s, shade: 0, light: 0, rim: null });
      const px = ex + look * (sc ? 0.4 : 1.5) * s, py = ey + (sc ? 0 : 0.9 * s);
      const pr = sc ? 0.4 : 0.66;
      c.fillStyle = iris; c.beginPath(); c.ellipse(px, py, rx * pr, ry * (sc ? 0.4 : 0.74), 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0c1012'; c.beginPath(); c.ellipse(px, py + 0.3 * s, rx * (sc ? 0.26 : 0.42), ry * (sc ? 0.26 : 0.5), 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px - 1.7 * s, py - 2 * s, rx * 0.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(px + 1.5 * s, py + 1.9 * s, rx * 0.1, 0, Math.PI * 2); c.fill();
      if (mood === 'focused') { c.strokeStyle = INK; c.lineWidth = 2.6 * s; c.beginPath(); c.moveTo(ex - rx * 1.05, ey - ry * 0.5); c.lineTo(ex + rx * 1.05, ey - ry * 0.82 + (dir * look < 0 ? 0 : 0)); c.stroke(); }
    }
    if (!o.browless) { // alis
      c.strokeStyle = INK; c.lineWidth = 2.6 * s; c.beginPath();
      if (mood === 'scared') { c.moveTo(ex - 5 * s, ey - 10.5 * s); c.quadraticCurveTo(ex, ey - 14 * s, ex + 5 * s, ey - 10.5 * s); c.stroke(); }
      else if (mood === 'focused') { c.moveTo(ex - dir * 6 * s, ey - 9.5 * s); c.lineTo(ex + dir * 5 * s, ey - 6.4 * s); c.stroke(); }
      else if (mood === 'wilt') { c.moveTo(ex - dir * 5 * s, ey - 8 * s); c.lineTo(ex + dir * 5 * s, ey - 11.5 * s); c.stroke(); }
    }
  }
  if (o.blush ?? (mood === 'happy' || mood === 'proud')) { c.save(); c.globalAlpha = 0.34; c.fillStyle = '#ff5a7a'; for (const dx of [-1, 1]) { c.beginPath(); c.ellipse(cx + dx * gap * 1.4, cy + 8 * s, 3.6 * s, 2.3 * s, 0, 0, Math.PI * 2); c.fill(); } c.restore(); }
  const my = cy + 12.5 * s;
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 2.8 * s; c.beginPath();
  if (mood === 'happy') { // mulut terbuka senang
    c.moveTo(cx - 6 * s, my - 3 * s); c.quadraticCurveTo(cx, my + 8 * s, cx + 6 * s, my - 3 * s); c.closePath(); c.fillStyle = '#5a1a22'; c.fill(); c.stroke();
    c.fillStyle = '#ff7a8a'; c.beginPath(); c.ellipse(cx, my + 3.2 * s, 2.6 * s, 1.6 * s, 0, 0, Math.PI * 2); c.fill();
  } else if (mood === 'proud') { c.arc(cx, my - 4.5 * s, 6.5 * s, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); }
  else if (mood === 'scared') { c.ellipse(cx, my + 1.5 * s, 3.6 * s, 4.8 * s, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a22'; c.fill(); c.stroke(); }
  else if (mood === 'wilt') { c.arc(cx, my + 5.5 * s, 5 * s, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  else if (mood === 'focused') { c.moveTo(cx - 4 * s, my + 0.5 * s); c.lineTo(cx + 4 * s, my - 0.5 * s); c.stroke(); }
  else { c.moveTo(cx - 4.2 * s, my - 0.5 * s); c.quadraticCurveTo(cx, my + 3.4 * s, cx + 4.2 * s, my - 0.5 * s); c.stroke(); }
}

/* ───────────────────────── Stage 09-V3: wajah zombie ─────────────────────────
 * Semua zombie memakai wajah yang sama (proporsi konsisten) agar satu keluarga: mata besar-kecil (kondisi tidak setara),
 * sklera kekuningan, alis, mulut bergigi. Wajah menghadap KIRI. `s` = skala (headR / 15). */
export type ZMood = 'groan' | 'angry' | 'eat' | 'hurt' | 'dead';
export interface ZFaceOpts { iris?: string; glow?: string }

export function zface(c: Ctx, cx: number, cy: number, s: number, mood: ZMood, o: ZFaceOpts = {}): void {
  const iris = o.iris ?? '#8a3a2a';
  c.lineCap = 'round'; c.lineJoin = 'round';
  // mata depan (kiri, lebih besar) dan mata belakang (kanan, lebih kecil)
  const eyes: [number, number, number][] = [[cx - 8.2 * s, cy, 6.5 * s], [cx + 7.6 * s, cy - 0.6 * s, 5 * s]];
  eyes.forEach(([ex, ey, er], i) => {
    if (mood === 'dead') { // mata silang
      c.strokeStyle = INK; c.lineWidth = 2.8 * s; c.beginPath();
      c.moveTo(ex - er * 0.7, ey - er * 0.7); c.lineTo(ex + er * 0.7, ey + er * 0.7); c.moveTo(ex + er * 0.7, ey - er * 0.7); c.lineTo(ex - er * 0.7, ey + er * 0.7); c.stroke();
      return;
    }
    if (mood === 'hurt') { // mata terpejam kesakitan > <
      c.strokeStyle = INK; c.lineWidth = 3 * s; c.beginPath();
      const d = i === 0 ? 1 : -1;
      c.moveTo(ex - d * er * 0.8, ey - er * 0.7); c.lineTo(ex + d * er * 0.7, ey); c.lineTo(ex - d * er * 0.8, ey + er * 0.7); c.stroke();
      return;
    }
    const wide = mood === 'eat' ? 1.1 : 1;
    celE(c, ex, ey, er * wide, er * 1.12 * wide, '#f2f1c8', { lw: 1.9 * s, shade: 0, light: 0, rim: null });
    const px = ex - 1.7 * s, py = ey + 0.5 * s;
    c.fillStyle = iris; c.beginPath(); c.ellipse(px, py, er * 0.62, er * 0.7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#140c0c'; c.beginPath(); c.ellipse(px - 0.3 * s, py + 0.2 * s, er * 0.32, er * 0.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px - 1.5 * s, py - 1.7 * s, er * 0.18, 0, Math.PI * 2); c.fill();
    if (o.glow) { c.save(); c.globalAlpha = 0.55; c.fillStyle = o.glow; c.beginPath(); c.arc(px, py, er * 1.25, 0, Math.PI * 2); c.fill(); c.restore(); }
    // alis / kelopak
    c.strokeStyle = INK; c.lineWidth = 2.7 * s; c.beginPath();
    if (mood === 'groan') { c.moveTo(ex - er * 1.05, ey - er * 0.35); c.lineTo(ex + er * 1.05, ey - er * 0.95); } // kelopak berat
    else { const d = i === 0 ? 1 : -1; c.moveTo(ex + d * er * 1.1, ey - er * 1.3); c.lineTo(ex - d * er * 1.0, ey - er * 0.45 + (mood === 'angry' ? 0 : 0)); } // alis marah menukik ke tengah
    c.stroke();
  });
  // hidung kecil
  c.fillStyle = 'rgba(40,60,30,0.35)'; c.beginPath(); c.ellipse(cx - 0.4 * s, cy + 6.5 * s, 1.5 * s, 1.1 * s, 0, 0, Math.PI * 2); c.fill();
  // mulut
  const my = cy + 12.6 * s;
  c.strokeStyle = INK; c.lineWidth = 2.6 * s;
  const teeth = (n: number, x0: number, x1: number, y: number, h: number, dirDown: boolean) => {
    c.fillStyle = '#f7f3da'; c.lineWidth = 1.2 * s;
    for (let t = 0; t < n; t++) { const w = (x1 - x0) / n, x = x0 + t * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w / 2, y + (dirDown ? h : -h)); c.closePath(); c.fill(); c.stroke(); }
  };
  if (mood === 'groan') {
    c.beginPath(); c.ellipse(cx - 1 * s, my, 5.4 * s, 6.4 * s, 0, 0, Math.PI * 2); c.fillStyle = '#4a1a22'; c.fill(); c.stroke();
    teeth(2, cx - 4.4 * s, cx + 2.4 * s, my - 5.2 * s, 3.4 * s, true);
  } else if (mood === 'angry') {
    c.beginPath(); c.moveTo(cx - 8 * s, my + 1 * s); c.quadraticCurveTo(cx - 1 * s, my - 5 * s, cx + 7 * s, my + 1 * s); c.quadraticCurveTo(cx - 1 * s, my + 5.5 * s, cx - 8 * s, my + 1 * s); c.closePath(); c.fillStyle = '#4a1a22'; c.fill(); c.stroke();
    teeth(4, cx - 6.4 * s, cx + 5.6 * s, my - 1.3 * s, 3 * s, true);
  } else if (mood === 'eat') { // mulut lebar: gigi atas-bawah + lidah
    c.beginPath(); c.ellipse(cx - 1 * s, my + 0.5 * s, 8 * s, 7.4 * s, 0, 0, Math.PI * 2); c.fillStyle = '#4a1a22'; c.fill(); c.stroke();
    c.fillStyle = '#e25a6a'; c.beginPath(); c.ellipse(cx - 1 * s, my + 4.4 * s, 4.6 * s, 2.6 * s, 0, 0, Math.PI * 2); c.fill();
    teeth(4, cx - 7.2 * s, cx + 5.2 * s, my - 5.6 * s, 3.6 * s, true);
    teeth(3, cx - 5 * s, cx + 3 * s, my + 7.2 * s, 2.8 * s, false);
  } else if (mood === 'hurt') {
    c.beginPath(); c.moveTo(cx - 6 * s, my + 1 * s); for (let t = 1; t <= 4; t++) c.lineTo(cx - 6 * s + t * 3 * s, my + (t % 2 ? -2 : 2) * s); c.stroke();
  } else { // dead: lidah terjulur
    c.beginPath(); c.moveTo(cx - 6 * s, my); c.quadraticCurveTo(cx - 1 * s, my + 3 * s, cx + 5 * s, my); c.stroke();
    c.beginPath(); c.roundRect(cx - 3 * s, my + 0.5 * s, 5.4 * s, 8 * s, 2.6 * s); c.fillStyle = '#e25a6a'; c.fill(); c.stroke();
  }
}
