import { type Ctx, ellipse, poly, rrect, face, shade, INK } from './primitives';
import type { ZombieId, ZombieVisualDef } from '../data/zombies';

interface Build { torsoW: number; torsoH: number; headR: number; lean: number; legLen: number; armLen: number; legW: number; }
const std: Build = { torsoW: 34, torsoH: 38, headR: 15, lean: 4, legLen: 30, armLen: 34, legW: 11 };
const R = Math.PI / 180;

interface Parts { headX: number; headY: number; torsoTop: number; torsoX: number; }

/** Gambar tubuh dasar menghadap kiri. Mengembalikan titik penting untuk aksesori. */
function base(c: Ctx, d: ZombieVisualDef, b: Build, dead: boolean, expr: 'groan' | 'angry' | 'dead' = 'groan'): Parts {
  const { skin, cloth } = d.palette;
  const footY = 118, hipY = footY - b.legLen, topY = hipY - b.torsoH, tx = 64 + b.lean;
  for (const [dx, ph] of [[8, 1], [-6, -1]] as const) {
    rrect(c, 64 + dx - b.legW / 2, hipY - 2, b.legW, b.legLen + 2, 4, shade(cloth, -0.15));
    ellipse(c, 64 + dx - 3 * ph, footY - 2, b.legW * 0.75, 4.5, '#3a3430', INK, 2.2);
  }
  // lengan terjulur ke depan (kiri)
  for (const [yy, col] of [[topY + 9, shade(skin, -0.08)], [topY + 17, skin]] as const) {
    c.save(); c.translate(tx - b.torsoW / 2 + 4, yy); c.rotate(-8 * R);
    rrect(c, -b.armLen, -4.5, b.armLen, 9, 4.5, col); ellipse(c, -b.armLen, 0, 6, 6, skin, INK, 2.5); c.restore();
  }
  rrect(c, tx - b.torsoW / 2, topY, b.torsoW, b.torsoH, 8, cloth);
  poly(c, [[tx - b.torsoW / 2 + 3, topY + b.torsoH - 2], [tx - b.torsoW / 2 + 9, topY + b.torsoH + 7], [tx - b.torsoW / 2 + 15, topY + b.torsoH - 2]], cloth, INK, 2);
  const hx = tx - 4, hy = topY - b.headR + 4;
  ellipse(c, hx, hy, b.headR, b.headR * 1.04, skin);
  face(c, hx - 1, hy - 1, b.headR / 15, dead ? 'dead' : expr, false, '#3a2b2b');
  ellipse(c, hx + b.headR * 0.55, hy - b.headR * 0.35, 3.4, 2.6, shade(skin, -0.16), shade(skin, -0.16), 0);
  return { headX: hx, headY: hy, torsoTop: topY, torsoX: tx };
}

/** Tahap armor/perisai: 0 utuh · 1 retak · 2 retak parah · 3 lepas. Hanya Budi (perisai) & Tono (armor) memakainya. */
export type ArmorStage = 0 | 1 | 2 | 3;
type Drawer = (c: Ctx, d: ZombieVisualDef, dead: boolean, arm: ArmorStage) => void;

/** Retakan bergerigi yang makin banyak seiring tahap kerusakan. */
function cracks(c: Ctx, cx: number, cy: number, r: number, level: ArmorStage): void {
  if (level < 1 || level > 2) return;
  c.save(); c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
  const lines = level === 1 ? 2 : 4;
  for (let i = 0; i < lines; i++) {
    const a = (i / lines) * Math.PI * 2 + 0.7, seg = 4;
    c.lineWidth = level === 1 ? 2 : 2.6; c.beginPath(); c.moveTo(cx, cy);
    let x = cx, y = cy;
    for (let k = 1; k <= seg; k++) { const d = (r * k) / seg, j = (k % 2 ? 1 : -1) * r * 0.12; x = cx + Math.cos(a) * d + Math.cos(a + 1.57) * j; y = cy + Math.sin(a) * d + Math.sin(a + 1.57) * j; c.lineTo(x, y); }
    c.stroke();
  }
  if (level === 2) { // serpihan yang hampir copot
    poly(c, [[cx + r * 0.2, cy - r * 0.55], [cx + r * 0.55, cy - r * 0.35], [cx + r * 0.3, cy - r * 0.1]], 'rgba(22,36,42,0.55)', INK, 1.6);
    poly(c, [[cx - r * 0.6, cy + r * 0.2], [cx - r * 0.3, cy + r * 0.55], [cx - r * 0.7, cy + r * 0.6]], 'rgba(22,36,42,0.55)', INK, 1.6);
  }
  c.restore();
}

const drawers: Record<ZombieId, Drawer> = {
  abdul(c, d, dead) {
    const p = base(c, d, std, dead);
    poly(c, [[p.headX - 10, p.headY - 13], [p.headX - 4, p.headY - 20], [p.headX + 2, p.headY - 12]], shade(d.palette.skin, -0.2), INK, 2);
    c.strokeStyle = shade(d.palette.cloth, 0.2); c.lineWidth = 2; c.beginPath(); c.moveTo(p.torsoX - 10, p.torsoTop + 14); c.lineTo(p.torsoX + 8, p.torsoTop + 14); c.stroke();
  },
  udin(c, d, dead) {
    const p = base(c, d, { ...std, torsoW: 26, torsoH: 34, headR: 13, lean: -10, legLen: 36, armLen: 36, legW: 9 }, dead);
    rrect(c, p.headX - 14, p.headY - 8, 28, 6, 3, d.palette.accent);
    poly(c, [[p.headX + 12, p.headY - 6], [p.headX + 26, p.headY - 12], [p.headX + 22, p.headY - 2]], d.palette.accent, INK, 2);
    ellipse(c, 44, 116, 11, 5, '#fff', INK, 2.2); ellipse(c, 80, 115, 11, 5, '#fff', INK, 2.2);
  },
  budi(c, d, dead, arm) {
    const p = base(c, d, { ...std, torsoW: 38 }, dead);
    if (arm >= 3) return; // perisai sudah lepas
    ellipse(c, 34, p.torsoTop + 28, 17, 30, d.palette.accent, INK, 3.4);
    for (let i = -2; i <= 2; i++) { c.strokeStyle = shade(d.palette.accent, -0.3); c.lineWidth = 1.6; c.beginPath(); c.moveTo(34 + i * 6, p.torsoTop + 2); c.lineTo(34 + i * 5, p.torsoTop + 54); c.stroke(); }
    ellipse(c, 34, p.torsoTop + 28, 5, 5, shade(d.palette.accent, -0.25), INK, 2);
    cracks(c, 34, p.torsoTop + 28, 28, arm);
  },
  joko(c, d, dead) {
    const p = base(c, d, { torsoW: 52, torsoH: 48, headR: 12, lean: 6, legLen: 24, armLen: 38, legW: 16 }, dead, 'angry');
    c.strokeStyle = d.palette.accent; c.lineWidth = 3; c.beginPath(); c.moveTo(p.torsoX - 20, p.torsoTop + 2); c.lineTo(p.torsoX + 18, p.torsoTop + 46); c.stroke();
    ellipse(c, p.torsoX + 2, p.torsoTop + 24, 5, 5, d.palette.accent, INK, 2);
  },
  siti(c, d, dead) {
    const p = base(c, d, { ...std, torsoW: 32 }, dead);
    poly(c, [[p.headX - 15, p.headY - 2], [p.headX, p.headY - 18], [p.headX + 15, p.headY - 2], [p.headX + 16, p.headY + 14], [p.headX - 16, p.headY + 14]], d.palette.cloth, INK, 2.4);
    ellipse(c, p.headX - 1, p.headY + 1, 12, 12, d.palette.skin, d.palette.skin, 0);
    face(c, p.headX - 1, p.headY, 0.78, dead ? 'dead' : 'groan', false, '#3a2b2b');
    poly(c, [[20, p.torsoTop + 6], [44, p.torsoTop - 2], [44, p.torsoTop + 20], [20, p.torsoTop + 12]], d.palette.accent, INK, 2.6);
    rrect(c, 44, p.torsoTop + 2, 8, 14, 3, '#444', INK, 2);
    c.strokeStyle = d.palette.accent; c.lineWidth = 2; for (const k of [0, 1]) { c.beginPath(); c.arc(16, p.torsoTop + 9, 6 + k * 6, -50 * R, 50 * R); c.stroke(); }
  },
  roni(c, d, dead) {
    const p = base(c, d, std, dead);
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(28, p.torsoTop + 14); c.quadraticCurveTo(30, 40, 38, 24); c.stroke();
    ellipse(c, 40, 16, 12, 15, d.palette.accent, INK, 2.8); ellipse(c, 36, 11, 3, 4.5, '#fff', '#fff', 0);
    poly(c, [[37, 30], [43, 30], [40, 35]], d.palette.accent, INK, 2);
    poly(c, [[p.headX - 12, p.headY - 10], [p.headX - 6, p.headY - 26], [p.headX, p.headY - 12], [p.headX + 6, p.headY - 26], [p.headX + 12, p.headY - 10]], '#ffd24a', INK, 2.4);
  },
  dedi(c, d, dead) {
    const p = base(c, d, { ...std, legLen: 22, torsoH: 34 }, dead);
    ellipse(c, 64, 114, 40, 11, '#6b4426', INK, 2.6); ellipse(c, 44, 110, 8, 5, '#7c5230', INK, 1.8); ellipse(c, 86, 111, 9, 5, '#7c5230', INK, 1.8);
    rrect(c, p.headX - 16, p.headY - 17, 32, 14, 7, d.palette.cloth); rrect(c, p.headX - 17, p.headY - 6, 34, 5, 2, shade(d.palette.cloth, -0.18));
    ellipse(c, p.headX - 17, p.headY - 11, 5, 5, d.palette.accent, INK, 2);
    c.save(); c.translate(26, 98); c.rotate(-30 * R); rrect(c, -2.5, -44, 5, 54, 2, '#8a6a3f'); poly(c, [[-10, -44], [10, -44], [6, -30], [-6, -30]], '#9aa3ad', INK, 2.2); c.restore();
  },
  agus(c, d, dead) {
    const p = base(c, d, { ...std, torsoW: 28, torsoH: 36, legLen: 34 }, dead);
    c.strokeStyle = '#8a5a2e'; c.lineWidth = 4; c.beginPath(); c.moveTo(16, p.torsoTop + 2); c.lineTo(22, p.torsoTop + 14); c.lineTo(30, p.torsoTop + 2); c.moveTo(22, p.torsoTop + 14); c.lineTo(24, p.torsoTop + 28); c.stroke();
    c.strokeStyle = '#d9c9a0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(16, p.torsoTop + 2); c.lineTo(36, p.torsoTop + 12); c.lineTo(30, p.torsoTop + 2); c.stroke();
    ellipse(c, 37, p.torsoTop + 12, 4, 3.4, '#9b9b9b', INK, 1.8);
    rrect(c, p.torsoX + 10, p.torsoTop + 4, 18, 26, 6, d.palette.accent); for (const [x, y] of [[p.torsoX + 15, p.torsoTop + 2], [p.torsoX + 22, p.torsoTop + 1]] as const) ellipse(c, x, y, 4, 3.4, '#9b9b9b', INK, 1.6);
  },
  tono(c, d, dead, arm) {
    const p = base(c, d, { ...std, torsoW: 42, headR: 14 }, dead);
    if (arm >= 3) { // tanpa armor: hanya kaus sobek
      poly(c, [[p.torsoX - 16, p.torsoTop + 22], [p.torsoX - 10, p.torsoTop + 29], [p.torsoX - 3, p.torsoTop + 22], [p.torsoX + 4, p.torsoTop + 30], [p.torsoX + 12, p.torsoTop + 22]], shade(d.palette.cloth, 0.1), INK, 2);
      return;
    }
    poly(c, [[p.headX - 17, p.headY - 1], [p.headX - 12, p.headY - 17], [p.headX + 12, p.headY - 17], [p.headX + 17, p.headY - 1]], d.palette.cloth, INK, 3);
    rrect(c, p.headX - 4, p.headY - 21, 8, 5, 2, d.palette.accent); ellipse(c, p.headX + 16, p.headY - 8, 3, 3, d.palette.accent, INK, 1.6);
    cracks(c, p.headX, p.headY - 9, 14, arm);
    rrect(c, p.torsoX - 24, p.torsoTop - 1, 48, 24, 6, d.palette.accent, INK, 3.2); rrect(c, p.torsoX - 20, p.torsoTop + 20, 40, 22, 5, d.palette.cloth, INK, 3);
    for (const x of [-12, 0, 12]) ellipse(c, p.torsoX + x, p.torsoTop + 11, 2.6, 2.6, '#8e969f', INK, 1.2);
    rrect(c, p.torsoX - 30, p.torsoTop - 4, 14, 12, 5, d.palette.accent, INK, 2.6);
    cracks(c, p.torsoX, p.torsoTop + 11, 22, arm);
    if (arm === 2) cracks(c, p.torsoX, p.torsoTop + 31, 16, 1);
  },
  pakrt(c, d, dead) {
    const p = base(c, d, { ...std, torsoW: 40, torsoH: 42, headR: 15 }, dead, 'angry');
    rrect(c, p.headX - 16, p.headY - 16, 32, 11, 5, d.palette.cloth); rrect(c, p.headX - 24, p.headY - 8, 20, 4, 2, shade(d.palette.cloth, -0.2));
    ellipse(c, p.headX - 1, p.headY - 11, 4.6, 4.6, d.palette.accent, INK, 1.8);
    poly(c, [[p.torsoX - 20, p.torsoTop + 2], [p.torsoX - 8, p.torsoTop], [p.torsoX + 20, p.torsoTop + 40], [p.torsoX + 8, p.torsoTop + 42]], d.palette.accent, INK, 2.6);
    ellipse(c, p.torsoX, p.torsoTop + 20, 7, 7, '#fff3b0', INK, 2); c.fillStyle = INK; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('RT', p.torsoX, p.torsoTop + 23.5);
    ellipse(c, p.headX - 17, p.headY + 12, 5, 4, d.palette.accent, INK, 2);
  },
  bangjago(c, d, dead) {
    const p = base(c, d, { torsoW: 50, torsoH: 44, headR: 14, lean: 8, legLen: 26, armLen: 40, legW: 15 }, dead, 'angry');
    for (let i = 0; i < 5; i++) poly(c, [[p.headX - 9 + i * 5, p.headY - 12], [p.headX - 6 + i * 5, p.headY - 28 + Math.abs(i - 2) * 3], [p.headX - 2 + i * 5, p.headY - 12]], d.palette.cloth, INK, 2);
    rrect(c, p.headX - 15, p.headY - 7, 30, 6, 3, '#222', INK, 2); c.strokeStyle = '#8fe7ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(p.headX - 8, p.headY - 6); c.lineTo(p.headX - 4, p.headY - 2); c.stroke();
    rrect(c, p.torsoX - 24, p.torsoTop + 2, 48, 10, 4, d.palette.accent); ellipse(c, p.torsoX - 24, p.torsoTop + 32, 10, 10, shade(d.palette.skin, 0.05), INK, 2.6);
    c.strokeStyle = shade(d.palette.skin, -0.3); c.lineWidth = 2; c.beginPath(); c.arc(p.torsoX + 10, p.torsoTop + 28, 7, 200 * R, 340 * R); c.stroke();
  },
  boskampung(c, d, dead) {
    poly(c, [[44, 40], [92, 40], [112, 114], [26, 114]], d.palette.cloth, INK, 3.4);
    const p = base(c, d, { torsoW: 46, torsoH: 46, headR: 15, lean: 4, legLen: 24, armLen: 40, legW: 14 }, dead, 'angry');
    poly(c, [[p.headX - 15, p.headY - 8], [p.headX - 14, p.headY - 26], [p.headX - 7, p.headY - 16], [p.headX, p.headY - 30], [p.headX + 7, p.headY - 16], [p.headX + 14, p.headY - 26], [p.headX + 15, p.headY - 8]], d.palette.accent, INK, 3);
    for (const x of [-6, 6]) ellipse(c, p.headX + x, p.headY - 2, 2.4, 2.4, '#ff4d4d', '#ff4d4d', 0);
    ellipse(c, p.torsoX, p.torsoTop + 22, 9, 9, d.palette.accent, INK, 2.6);
    c.save(); c.translate(24, 86); c.rotate(-18 * R); rrect(c, -4, -66, 8, 86, 4, '#b08a4a', INK, 3); ellipse(c, 0, -70, 12, 15, '#8a6a34', INK, 3); for (const y of [-80, -70, -60]) poly(c, [[-10, y], [-17, y - 3], [-10, y - 6]], '#d6d6d6', INK, 1.6); c.restore();
  }
};

export function drawZombie(c: Ctx, d: ZombieVisualDef, dead = false, arm: ArmorStage = 0): void {
  drawers[d.id](c, d, dead, dead ? 3 : arm);
}

/** Pecahan armor/perisai terpisah (untuk efek lepas). Hanya untuk zombie berarmor. */
export function drawArmorPart(c: Ctx, d: ZombieVisualDef): void {
  if (d.id === 'budi') {
    ellipse(c, 64, 66, 26, 42, d.palette.accent, INK, 3.6);
    for (let i = -2; i <= 2; i++) { c.strokeStyle = shade(d.palette.accent, -0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(64 + i * 9, 30); c.lineTo(64 + i * 8, 100); c.stroke(); }
    ellipse(c, 64, 66, 7, 7, shade(d.palette.accent, -0.25), INK, 2);
    cracks(c, 64, 66, 40, 2);
  } else if (d.id === 'tono') {
    poly(c, [[34, 52], [42, 24], [86, 24], [94, 52]], d.palette.cloth, INK, 3.4);
    rrect(c, 40, 52, 48, 34, 7, d.palette.accent, INK, 3.4);
    for (const x of [-14, 0, 14]) ellipse(c, 64 + x, 69, 3, 3, '#8e969f', INK, 1.2);
    cracks(c, 64, 62, 32, 2);
  }
}
