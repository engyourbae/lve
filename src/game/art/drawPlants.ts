import { type Ctx, ellipse, poly, rrect, leaf, face, shade, INK, type Expression } from './primitives';
import type { PlantId, PlantVisualDef } from '../data/plants';

type Drawer = (c: Ctx, d: PlantVisualDef, closed: boolean) => void;
const R = Math.PI / 180;

const stem = (c: Ctx, x: number, y0: number, y1: number, w: number, col: string) => {
  c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x - 5, (y0 + y1) / 2, x, y1);
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = w + 4; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
};
const mound = (c: Ctx, cx: number, w: number) => ellipse(c, cx, 117, w, 7, '#6b4426', INK, 2.5);

const drawers: Record<PlantId, Drawer> = {
  suryasprout(c, d, closed) {
    mound(c, 64, 30);
    stem(c, 64, 112, 70, 7, '#4caf50');
    leaf(c, 64, 100, 28, 9, -150 * R, '#5fc45a'); leaf(c, 64, 94, 28, 9, -30 * R, '#5fc45a');
    for (let i = 0; i < 12; i++) leaf(c, 64, 52, 30, 8, (i / 12) * Math.PI * 2, i % 2 ? d.palette.body : d.palette.accent);
    ellipse(c, 64, 52, 21, 21, '#8a5a1e', INK, 3);
    ellipse(c, 64, 52, 17, 17, '#c98a2e', '#c98a2e', 0);
    face(c, 64, 49, 0.9, 'happy', closed);
  },
  barabiji(c, d, closed) {
    mound(c, 64, 28);
    poly(c, [[44, 112], [38, 70], [50, 40], [78, 40], [90, 70], [84, 112]], d.palette.body);
    ellipse(c, 64, 78, 16, 22, shade(d.palette.body, 0.14), shade(d.palette.body, 0.14), 0);
    poly(c, [[52, 40], [48, 14], [58, 28], [64, 6], [70, 28], [80, 14], [76, 40]], d.palette.accent, INK, 2.5);
    poly(c, [[58, 38], [64, 20], [70, 38]], '#fff1a8', '#fff1a8', 0);
    rrect(c, 84, 64, 30, 17, 8, shade(d.palette.body, -0.12));
    ellipse(c, 113, 72.5, 4, 7, INK, INK, 0);
    face(c, 62, 62, 0.85, 'angry', closed);
  },
  pakuperisai(c, d, closed) {
    mound(c, 64, 46);
    for (let i = 0; i < 9; i++) {
      const a = (-170 + i * 20) * R;
      leaf(c, 64, 108, 54, 12, a, i % 2 ? d.palette.body : shade(d.palette.body, -0.08));
    }
    rrect(c, 40, 46, 48, 60, 14, d.palette.accent, INK, 3.5);
    rrect(c, 46, 54, 36, 6, 3, shade(d.palette.accent, 0.12), shade(d.palette.accent, 0.12), 0);
    for (let i = 0; i < 3; i++) leaf(c, 44 + i * 20, 110, 18, 6, -90 * R, d.palette.body);
    face(c, 64, 74, 0.95, 'calm', closed);
  },
  embunmadu(c, d, closed) {
    mound(c, 64, 24);
    c.beginPath(); c.moveTo(64, 20); c.bezierCurveTo(100, 62, 96, 112, 64, 112); c.bezierCurveTo(32, 112, 28, 62, 64, 20); c.closePath();
    c.fillStyle = d.palette.body; c.fill(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke();
    ellipse(c, 52, 70, 6, 14, '#d9f1ff', '#d9f1ff', 0, -0.3);
    for (let i = 0; i < 5; i++) {
      const x = 44 + i * 10, h = i % 2 ? 12 : 17;
      poly(c, [[x - 5, 22], [x, 22 - h], [x + 5, 22]], d.palette.accent, INK, 2.2);
    }
    rrect(c, 40, 20, 48, 7, 3, shade(d.palette.accent, -0.1), INK, 2.2);
    ellipse(c, 22, 54, 4.5, 6, '#bfe6ff', INK, 1.8); ellipse(c, 108, 70, 4, 5.5, '#bfe6ff', INK, 1.8);
    face(c, 64, 74, 0.95, 'happy', closed, '#12476b');
  },
  akarjerat(c, d, closed) {
    mound(c, 64, 52);
    const roots: [number, number, number][] = [[18, 104, -20], [34, 112, 12], [92, 112, -12], [110, 104, 20]];
    for (const [x, y, rot] of roots) {
      c.save(); c.translate(x, y); c.rotate(rot * R);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-10, -22, 14, -34, 4, -52);
      c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11; c.stroke();
      c.strokeStyle = d.palette.body; c.lineWidth = 7; c.stroke(); c.restore();
    }
    ellipse(c, 64, 92, 28, 24, d.palette.body); ellipse(c, 64, 84, 20, 14, shade(d.palette.body, 0.1), shade(d.palette.body, 0.1), 0);
    leaf(c, 56, 70, 22, 7, -120 * R, d.palette.accent); leaf(c, 72, 70, 22, 7, -60 * R, d.palette.accent);
    face(c, 64, 88, 0.85, 'focused', closed);
  },
  petirpandan(c, d, closed) {
    mound(c, 64, 30);
    for (let i = 0; i < 9; i++) leaf(c, 64, 100, 78 - Math.abs(i - 4) * 6, 5, (-168 + i * 19.5) * R, i % 2 ? d.palette.body : shade(d.palette.body, -0.1));
    ellipse(c, 64, 82, 20, 24, d.palette.body);
    poly(c, [[70, 4], [56, 34], [66, 34], [58, 58], [80, 24], [68, 24], [76, 4]], d.palette.accent, INK, 2.5);
    face(c, 64, 80, 0.85, 'focused', closed);
  },
  meriamnangka(c, d, closed) {
    mound(c, 64, 44);
    ellipse(c, 60, 82, 38, 32, d.palette.body, INK, 3.5);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, x = 60 + Math.cos(a) * (10 + (i % 5) * 5), y = 82 + Math.sin(a) * (8 + (i % 4) * 5); ellipse(c, x, y, 3, 2.4, d.palette.accent, shade(d.palette.body, -0.2), 1); }
    c.save(); c.translate(80, 66); c.rotate(-24 * R);
    rrect(c, 0, -11, 44, 22, 8, shade(d.palette.body, -0.2)); rrect(c, 36, -14, 12, 28, 5, d.palette.dark); ellipse(c, 48, 0, 3.4, 8, INK, INK, 0);
    c.restore();
    leaf(c, 46, 54, 20, 7, -130 * R, '#5fae4a');
    face(c, 54, 84, 0.95, 'proud', closed);
  },
  kabutmelati(c, d, closed) {
    mound(c, 64, 34);
    rrect(c, 50, 64, 28, 48, 12, '#efe4d2');
    c.beginPath(); c.moveTo(12, 70); c.bezierCurveTo(14, 20, 114, 20, 116, 70); c.quadraticCurveTo(64, 80, 12, 70); c.closePath();
    c.fillStyle = d.palette.body; c.fill(); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke();
    for (const [x, y, r] of [[34, 50, 6], [64, 36, 7], [92, 50, 6], [50, 62, 4], [80, 62, 4]] as const) ellipse(c, x, y, r, r * 0.8, shade(d.palette.body, 0.2), INK, 1.4);
    for (let k = 0; k < 5; k++) {
      const a = k * 72 * R; const fx = 100, fy = 26;
      ellipse(c, fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.4, 3, '#fff', INK, 1.4, a);
    }
    ellipse(c, 100, 26, 3, 3, '#ffd24a', INK, 1);
    ellipse(c, 24, 100, 7, 4, '#d9c8f5', 'rgba(0,0,0,0)', 0); ellipse(c, 104, 104, 9, 4, '#d9c8f5', 'rgba(0,0,0,0)', 0);
    face(c, 64, 84, 0.8, 'calm', closed);
  },
  rotanranger(c, d, closed) {
    mound(c, 64, 26);
    c.beginPath(); c.moveTo(64, 112);
    for (let i = 0; i < 4; i++) { c.bezierCurveTo(88, 104 - i * 20, 40, 98 - i * 20, 64, 92 - i * 20); }
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 17; c.stroke(); c.strokeStyle = d.palette.body; c.lineWidth = 12; c.stroke();
    leaf(c, 66, 70, 22, 7, -20 * R, d.palette.accent); leaf(c, 62, 46, 22, 7, -160 * R, d.palette.accent);
    ellipse(c, 64, 28, 18, 17, shade(d.palette.body, 0.08));
    ellipse(c, 64, 15, 30, 6, '#7a5a2a', INK, 2.6); rrect(c, 46, 0, 36, 18, 8, '#8a6a34');
    rrect(c, 46, 10, 36, 4, 2, d.palette.accent, d.palette.accent, 0);
    poly(c, [[84, 40], [112, 36], [114, 41], [84, 46]], '#e7edf2', INK, 2);
    poly(c, [[112, 33], [124, 38.5], [112, 44]], '#cfd8df', INK, 2);
    face(c, 64, 30, 0.7, 'focused', closed);
  },
  lutio(c, d, closed) {
    // Halo + mahkota daun + tubuh besar bermata ekspresif: ikon utama LvE.
    c.save(); c.globalAlpha = 0.35; ellipse(c, 64, 52, 54, 50, d.palette.accent, d.palette.accent, 0); c.restore();
    c.beginPath(); c.arc(64, 52, 52, 0, Math.PI * 2); c.strokeStyle = d.palette.accent; c.lineWidth = 3; c.setLineDash([6, 6]); c.stroke(); c.setLineDash([]);
    mound(c, 64, 42);
    for (let i = 0; i < 7; i++) leaf(c, 64, 98, 40, 11, (-186 + i * 32) * R, i % 2 ? '#37c27a' : '#1fa56a');
    ellipse(c, 64, 70, 36, 40, d.palette.body, INK, 3.6);
    ellipse(c, 64, 80, 26, 24, shade(d.palette.body, 0.14), shade(d.palette.body, 0.14), 0);
    rrect(c, 34, 42, 60, 30, 14, d.palette.dark, INK, 3);
    poly(c, [[38, 30], [44, 8], [54, 24], [64, 2], [74, 24], [84, 8], [90, 30]], d.palette.accent, INK, 3);
    ellipse(c, 64, 28, 4, 4, '#fff', INK, 1.4);
    if (closed) face(c, 64, 57, 1.2, 'happy', true, '#aaf6ee');
    else {
      for (const dir of [-1, 1]) { ellipse(c, 64 + dir * 14, 57, 9.5, 11, '#aaf6ee', INK, 2.2); ellipse(c, 64 + dir * 14, 58, 5, 6.6, '#0b3b46', '#0b3b46', 0); ellipse(c, 64 + dir * 14 - 2, 54, 2.2, 2.2, '#fff', '#fff', 0); }
      c.strokeStyle = '#aaf6ee'; c.lineWidth = 2.6; c.beginPath(); c.arc(64, 62, 8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    ellipse(c, 64, 90, 7, 7, d.palette.accent, INK, 2.4);
  }
};

export function drawPlant(c: Ctx, d: PlantVisualDef, closed: boolean): void {
  drawers[d.id](c, d, closed);
}
export type { Expression };
