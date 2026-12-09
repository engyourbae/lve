export type Ctx = CanvasRenderingContext2D;
export const INK = '#16242a';

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke = INK, lw = 3, rot = 0): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
  if (lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

export function poly(c: Ctx, pts: readonly [number, number][], fill: string, stroke = INK, lw = 3, close = true): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  if (close) c.closePath();
  c.fillStyle = fill; c.fill();
  if (lw > 0) { c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = INK, lw = 3): void {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.fillStyle = fill; c.fill();
  if (lw > 0) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

/** Daun melengkung dari (x,y) ke arah angle (rad) sepanjang len. */
export function leaf(c: Ctx, x: number, y: number, len: number, wid: number, angle: number, fill: string, stroke = INK): void {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -wid, len, 0);
  c.quadraticCurveTo(len * 0.5, wid, 0, 0);
  c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = stroke; c.stroke();
  c.beginPath(); c.moveTo(len * 0.1, 0); c.lineTo(len * 0.85, 0);
  c.strokeStyle = shade(fill, -0.18); c.lineWidth = 1.5; c.stroke();
  c.restore();
}

export type Expression = 'happy' | 'calm' | 'angry' | 'focused' | 'proud' | 'dead' | 'groan';

/** Wajah: mata + mulut. `closed` = kedip. */
export function face(c: Ctx, cx: number, cy: number, s: number, expr: Expression, closed: boolean, eyeColor = INK): void {
  const gap = 9 * s, er = 5.2 * s;
  c.lineCap = 'round';
  for (const dir of [-1, 1]) {
    const ex = cx + dir * gap;
    if (expr === 'dead') {
      c.strokeStyle = INK; c.lineWidth = 2.4 * s;
      c.beginPath(); c.moveTo(ex - 3.5 * s, cy - 3.5 * s); c.lineTo(ex + 3.5 * s, cy + 3.5 * s);
      c.moveTo(ex + 3.5 * s, cy - 3.5 * s); c.lineTo(ex - 3.5 * s, cy + 3.5 * s); c.stroke();
    } else if (closed) {
      c.strokeStyle = INK; c.lineWidth = 2.4 * s;
      c.beginPath(); c.arc(ex, cy, er * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    } else {
      ellipse(c, ex, cy, er, er * 1.15, '#ffffff', INK, 1.8 * s);
      ellipse(c, ex + dir * 0.6 * s, cy + 0.8 * s, er * 0.52, er * 0.62, eyeColor, eyeColor, 0);
      ellipse(c, ex + dir * 0.6 * s - 1 * s, cy - 0.6 * s, er * 0.18, er * 0.18, '#ffffff', '#fff', 0);
    }
    if (expr === 'angry' || expr === 'focused') {
      c.strokeStyle = INK; c.lineWidth = 2.6 * s;
      c.beginPath(); c.moveTo(ex - dir * 5 * s, cy - 8.5 * s + (dir === -1 ? 0 : 0)); c.lineTo(ex + dir * 4.5 * s, cy - 4.5 * s - (expr === 'angry' ? 3 * s : 0)); c.stroke();
    }
  }
  c.strokeStyle = INK; c.lineWidth = 2.4 * s; c.fillStyle = INK;
  const my = cy + 11 * s;
  c.beginPath();
  if (expr === 'happy' || expr === 'proud') { c.arc(cx, my - 4 * s, 6 * s, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
  else if (expr === 'calm') { c.moveTo(cx - 4 * s, my); c.quadraticCurveTo(cx, my + 3 * s, cx + 4 * s, my); c.stroke(); }
  else if (expr === 'angry') { c.moveTo(cx - 6 * s, my + 2 * s); c.quadraticCurveTo(cx, my - 5 * s, cx + 6 * s, my + 2 * s); c.stroke(); }
  else if (expr === 'groan' || expr === 'dead') { c.ellipse(cx, my, 4.5 * s, 5.5 * s, 0, 0, Math.PI * 2); c.fill(); }
  else { c.moveTo(cx - 3 * s, my); c.lineTo(cx + 3 * s, my); c.stroke(); }
}

export function shadowBlob(c: Ctx, cx: number, cy: number, rx: number): void {
  c.save(); c.globalAlpha = 0.28; ellipse(c, cx, cy, rx, rx * 0.22, '#000', '#000', 0); c.restore();
}
