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
