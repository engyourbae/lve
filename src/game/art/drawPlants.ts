import { type Ctx, INK, celE, celR, celP, celLeaf, cel, stemV2, moundV2, glint, faceV2, shade, type Mood, type Look } from './primitives';
import type { PlantId, PlantVisualDef } from '../data/plants';

/** Pose gambar tanaman. 'blink' = mata tertutup, 'happy' = menyerang/senang, 'scared' = terkena serangan, 'dead' = layu. */
export type PlantPose = 'normal' | 'blink' | 'happy' | 'scared' | 'dead';

/**
 * Stage 09-V2 — 10 tanaman orisinal LvE, gaya cel-shading: warna dasar + bayangan tegas + cahaya kiri-atas + rim light +
 * garis tepi tebal. Semua menghadap KANAN (ke arah zombie). Titik pijak (64, 117); kotak aman tinggi ~4..118 px logis.
 * Identitas tiap tanaman dibedakan lewat siluet: bola bertunas (Surya), telur bermahkota api (Bara), kubah pakis lebar (Paku),
 * tetes bermahkota madu (Embun), simpul akar menjalar (Akar), kipas bilah petir (Petir), nangka berlaras (Meriam),
 * payung jamur (Kabut), tiang rotan bertopi (Rotan), penjaga bervisor (Luti'o).
 */
interface Ctx2 { c: Ctx; d: PlantVisualDef; mood: Mood; closed: boolean; look: Look }
type Drawer = (k: Ctx2) => void;
const R = Math.PI / 180;
const G1 = '#58c24f', G2 = '#3a9b46', G3 = '#7fd85f';

const spark = (c: Ctx, x: number, y: number, r: number, col = '#fff6b0'): void => {
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y); c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y); c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r); c.closePath();
  c.fillStyle = col; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
};
const face = (k: Ctx2, x: number, y: number, s = 1, iris?: string, mood?: Mood): void => faceV2(k.c, x, y, mood ?? k.mood, { s, iris, look: k.look, closed: k.closed });

const drawers: Record<PlantId, Drawer> = {
  /* Tunas bola-cahaya: umbi emas bercahaya dalam pelukan dua daun — BUKAN bunga berkelopak. */
  suryasprout(k) {
    const { c, d } = k;
    moundV2(c, 64, 30);
    // halo lembut + kilau
    c.save(); const g = c.createRadialGradient(64, 52, 6, 64, 52, 36); g.addColorStop(0, 'rgba(255,225,110,0.55)'); g.addColorStop(1, 'rgba(255,225,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(64, 52, 36, 0, Math.PI * 2); c.fill(); c.restore();
    stemV2(c, 64, 114, 58, 92, 64, 70, 8, G2);
    celLeaf(c, 62, 104, 34, 9, -158 * R, G1); celLeaf(c, 66, 100, 34, 9, -22 * R, G1);
    celLeaf(c, 60, 82, 24, 7, -135 * R, G3, { shade: 2.4 }); celLeaf(c, 68, 80, 24, 7, -45 * R, G3, { shade: 2.4 });
    // umbi cahaya
    celE(c, 64, 50, 23, 23, d.palette.body, { lw: 3.4, shade: 7, light: 4, rim: '#fff3b0', detail: (x) => { glint(x, 55, 40, 7, 4.2, -0.7, 0.8); x.strokeStyle = shade(d.palette.accent, 0); x.globalAlpha = 0.35; x.lineWidth = 1.6; x.beginPath(); x.arc(64, 50, 15, 0.2, 1.3); x.stroke(); x.globalAlpha = 1; } });
    // tunas melengkung di atas umbi
    stemV2(c, 64, 28, 62, 18, 70, 15, 3.4, G2); celLeaf(c, 69, 16, 14, 4.4, -25 * R, G3, { shade: 1.6, light: 1 });
    spark(c, 30, 34, 5.4); spark(c, 100, 28, 4.2, '#ffe28a'); spark(c, 96, 66, 3.2);
    face(k, 64, 48, 0.9, '#6b3d0a');
  },

  /* Telur bara: polong biji berapi dengan jambul api dan moncong terompet. */
  barabiji(k) {
    const { c, d } = k;
    moundV2(c, 64, 29);
    // jambul api (tiga lidah)
    c.save(); c.translate(0, 5);
    cel(c, (p) => { p.moveTo(46, 44); p.bezierCurveTo(38, 28, 50, 20, 44, 6); p.bezierCurveTo(56, 14, 58, 24, 58, 30); p.bezierCurveTo(58, 14, 64, 10, 62, 0); p.bezierCurveTo(74, 10, 78, 24, 72, 42); p.bezierCurveTo(78, 34, 82, 26, 86, 22); p.bezierCurveTo(88, 34, 82, 44, 78, 50); p.closePath(); }, d.palette.accent, { lw: 2.8, shade: 4, light: 2.4, rim: '#fff', detail: (x) => { celE(x, 64, 38, 7, 12, '#fff3a8', { lw: 0, shade: 0, light: 0, rim: null }); } });
    c.restore();
    // badan telur
    celE(c, 62, 76, 29, 38, d.palette.body, { lw: 3.6, shade: 8, light: 4.4, rim: '#ffb59a', detail: (x) => {
      x.fillStyle = shade(d.palette.body, -0.32); // biji tertanam
      for (const [sx, sy] of [[46, 96], [58, 104], [70, 98]] as const) { x.beginPath(); x.ellipse(sx, sy, 4.4, 2.8, -0.3, 0, Math.PI * 2); x.fill(); }
      glint(x, 46, 58, 5, 11, -0.2, 0.55);
    } });
    // moncong terompet menghadap kanan, dalamnya membara
    c.save(); c.translate(88, 70); c.rotate(-8 * R);
    celP(c, [[0, -10], [20, -14], [26, -20], [26, 20], [20, 14], [0, 10]], shade(d.palette.body, -0.12), { lw: 3.2, shade: 4, light: 2, rim: '#ffb59a' });
    celE(c, 26, 0, 5.4, 19, d.palette.dark, { lw: 3, shade: 0, light: 0, rim: null });
    celE(c, 26.8, 0, 2.8, 12, '#ffb347', { lw: 0, shade: 0, light: 0, rim: null });
    c.restore();
    face(k, 58, 66, 0.86, '#5a1a10', k.mood === 'calm' ? 'focused' : k.mood);
  },

  /* Kubah pakis: perisai lebar berlapis frond, wajah di bos tengah. */
  pakuperisai(k) {
    const { c, d } = k;
    moundV2(c, 64, 48);
    for (let i = 0; i < 9; i++) { // frond belakang membentuk kipas yang menyembul di sekeliling kubah
      const a = (-176 + i * 21) * R, len = 58 + (4 - Math.abs(i - 4)) * 5;
      celLeaf(c, 64, 108, len, 11, a, i % 2 ? G2 : '#2f8a45', { shade: 3, light: 1.6 });
    }
    // perisai: kubah dengan tiga barisan sisik-frond
    cel(c, (p) => { p.moveTo(26, 112); p.bezierCurveTo(20, 74, 30, 44, 64, 40); p.bezierCurveTo(98, 44, 108, 74, 102, 112); p.closePath(); }, d.palette.accent, { lw: 3.8, shade: 9, light: 4.4, rim: '#e8ffe0', detail: (x) => {
      x.lineCap = 'round';
      for (let row = 0; row < 3; row++) {
        const y = 58 + row * 17, n = 4 + row;
        for (let j = 0; j < n; j++) {
          const w = 78 / n, cx = 25 + (j + 0.5) * (78 / n) + (row % 2 ? 0 : 0);
          x.beginPath(); x.moveTo(cx - w / 2, y); x.quadraticCurveTo(cx, y + 11, cx + w / 2, y);
          x.strokeStyle = shade(d.palette.body, -0.35); x.lineWidth = 2.2; x.stroke();
        }
      }
      glint(x, 44, 56, 9, 3.4, -0.5, 0.5);
    } });
    celE(c, 64, 78, 20, 17, '#d9f5c8', { lw: 2.8, shade: 4, light: 2, rim: null }); // bos tengah tempat wajah
    face(k, 64, 75, 0.9, '#1d4a2a');
  },

  /* Tetes embun berkristal, bertutup sarang madu yang menetes. */
  embunmadu(k) {
    const { c, d } = k;
    moundV2(c, 64, 25);
    cel(c, (p) => { p.moveTo(64, 22); p.bezierCurveTo(100, 62, 98, 114, 64, 114); p.bezierCurveTo(30, 114, 28, 62, 64, 22); p.closePath(); }, d.palette.body, { lw: 3.6, shade: 9, light: 5, rim: '#e9f8ff', detail: (x) => {
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1.6; x.lineJoin = 'round'; // faset kristal
      x.beginPath(); x.moveTo(64, 30); x.lineTo(50, 66); x.lineTo(64, 112); x.moveTo(50, 66); x.lineTo(34, 72); x.moveTo(64, 60); x.lineTo(80, 68); x.lineTo(64, 112); x.stroke();
      glint(x, 48, 72, 5, 15, -0.25, 0.8); glint(x, 82, 96, 2.6, 4, 0.2, 0.55);
    } });
    // tutup sarang madu
    cel(c, (p) => { p.moveTo(36, 40); p.bezierCurveTo(36, 12, 92, 12, 92, 40); p.quadraticCurveTo(84, 44, 78, 40); p.quadraticCurveTo(76, 56, 70, 42); p.quadraticCurveTo(64, 46, 58, 40); p.quadraticCurveTo(52, 54, 48, 40); p.quadraticCurveTo(42, 44, 36, 40); p.closePath(); }, d.palette.accent, { lw: 3, shade: 5, light: 3, rim: '#fff3c2', detail: (x) => {
      x.strokeStyle = shade(d.palette.accent, -0.3); x.lineWidth = 1.5;
      for (const [hx, hy] of [[50, 24], [64, 20], [78, 24], [57, 33], [71, 33]] as const) { x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 60 * R + 30 * R; x[i ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * 5.4, hy + Math.sin(a) * 5.4); } x.closePath(); x.stroke(); }
    } });
    celE(c, 22, 56, 4.8, 6.4, '#bfe6ff', { lw: 1.9, shade: 2, light: 1.4, rim: null }); celE(c, 107, 72, 4.2, 5.8, '#bfe6ff', { lw: 1.9, shade: 2, light: 1.4, rim: null });
    spark(c, 26, 82, 3.4, '#fff'); 
    face(k, 64, 76, 0.95, '#12476b');
  },

  /* Simpul akar: umbi berbonggol dengan sulur akar menjalar ke kanan. */
  akarjerat(k) {
    const { c, d } = k;
    moundV2(c, 64, 54);
    const roots: [number, number, number, number, number, number][] = [[42, 106, 16, 120, 6, 98], [48, 112, 30, 126, 12, 116], [84, 106, 106, 92, 118, 104], [82, 112, 104, 126, 122, 114], [70, 112, 88, 124, 108, 122]];
    for (const [x0, y0, cx, cy, x1, y1] of roots) { // akar menjalar; ujungnya menggulung
      stemV2(c, x0, y0, cx, cy, x1, y1, 7.4, shade(d.palette.body, -0.04));
      const dx = x1 > 64 ? 1 : -1; stemV2(c, x1, y1, x1 + dx * 6, y1 - 9, x1 + dx * 1, y1 - 12, 4.4, shade(d.palette.body, 0.04));
    }
    // umbi berbonggol
    celE(c, 64, 90, 31, 25, d.palette.body, { lw: 3.6, shade: 7, light: 4, rim: '#e8c79a', detail: (x) => {
      x.strokeStyle = shade(d.palette.body, -0.3); x.lineWidth = 1.8; x.lineCap = 'round';
      for (const [ax, ay, bx, by] of [[44, 80, 50, 92], [78, 78, 84, 90], [58, 104, 66, 110], [70, 70, 76, 74]] as const) { x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2 + 3, (ay + by) / 2, bx, by); x.stroke(); }
      glint(x, 46, 78, 8, 3.6, -0.5, 0.45);
    } });
    for (const [bx, by, r] of [[40, 82, 5], [88, 84, 6], [64, 66, 5.4]] as const) celE(c, bx, by, r, r * 0.86, shade(d.palette.body, 0.1), { lw: 2, shade: 2, light: 1.4, rim: null });
    celLeaf(c, 56, 68, 26, 8, -128 * R, d.palette.accent); celLeaf(c, 72, 68, 26, 8, -52 * R, d.palette.accent);
    face(k, 64, 88, 0.84, '#33220f', k.mood === 'calm' ? 'focused' : k.mood);
  },

  /* Kipas bilah pandan: bilah panjang berujung kuning, bola petir di tengah, busur petir di atas. */
  petirpandan(k) {
    const { c, d } = k;
    moundV2(c, 64, 31);
    const blades: [number, number][] = [[-172, 60], [-152, 74], [-132, 82], [-112, 88], [-90, 92], [-68, 88], [-48, 82], [-28, 74], [-8, 60]];
    blades.forEach(([deg, len], i) => celLeaf(c, 64, 100, len * 0.82, 6.4, deg * R, i % 2 ? d.palette.body : '#2f9a56', { shade: 3, light: 1.6, detail: (x) => { // ujung kuning bercahaya
      const a = deg * R, ex = 64 + Math.cos(a) * len * 0.82, ey = 100 + Math.sin(a) * len * 0.82; const g = x.createRadialGradient(ex, ey, 0, ex, ey, 22); g.addColorStop(0, 'rgba(255,233,74,0.95)'); g.addColorStop(1, 'rgba(255,233,74,0)'); x.fillStyle = g; x.beginPath(); x.arc(ex, ey, 22, 0, Math.PI * 2); x.fill(); } }));
    celE(c, 64, 84, 21, 25, d.palette.body, { lw: 3.4, shade: 6, light: 3.4, rim: '#d8ffd8', detail: (x) => { glint(x, 54, 72, 5, 9, -0.3, 0.55); } });
    // petir mahkota
    celP(c, [[72, 2], [56, 32], [66, 32], [58, 58], [82, 24], [70, 24], [78, 2]], d.palette.accent, { lw: 2.8, shade: 3, light: 2, rim: '#fff' });
    spark(c, 14, 40, 4.4, '#fff27a'); spark(c, 114, 44, 3.8, '#fff27a'); spark(c, 96, 12, 3, '#fff6b0');
    face(k, 64, 82, 0.82, '#103d22', k.mood === 'calm' ? 'focused' : k.mood);
  },

  /* Nangka berlaras: buah bergerigi sisik, laras kayu bergelang kuningan. */
  meriamnangka(k) {
    const { c, d } = k;
    moundV2(c, 64, 46);
    // laras (di belakang badan, mengarah kanan-atas)
    c.save(); c.translate(76, 66); c.rotate(-22 * R);
    celR(c, 0, -12, 44, 24, 8, '#9a6a3a', { lw: 3.2, shade: 4, light: 2.4, rim: '#e3b886', detail: (x) => { x.strokeStyle = '#6d4724'; x.lineWidth = 1.4; for (const gy of [-6, 0, 6]) { x.beginPath(); x.moveTo(2, gy); x.lineTo(42, gy + 0.6); x.stroke(); } } });
    celR(c, 36, -16, 13, 32, 5, '#d5a843', { lw: 3, shade: 3, light: 2, rim: '#fff0b0' });
    celE(c, 49, 0, 4, 11, '#5a4a1a', { lw: 2.6, shade: 0, light: 0, rim: null }); celE(c, 49.6, 0, 1.8, 6.6, '#ffe27a', { lw: 0, shade: 0, light: 0, rim: null });
    c.restore();
    // buah nangka
    celE(c, 56, 84, 38, 33, d.palette.body, { lw: 3.8, shade: 8, light: 4.2, rim: '#fffbb0', detail: (x) => {
      for (let i = 0; i < 22; i++) { const a = i * 2.39996, r = 8 + (i % 6) * 5.2, bx = 56 + Math.cos(a) * r * 1.3, by = 84 + Math.sin(a) * r; x.beginPath(); for (let q = 0; q < 6; q++) { const t = q * 60 * R; x[q ? 'lineTo' : 'moveTo'](bx + Math.cos(t) * 4, by + Math.sin(t) * 3.4); } x.closePath(); x.fillStyle = shade(d.palette.body, i % 2 ? -0.1 : 0.04); x.fill(); x.strokeStyle = shade(d.palette.body, -0.38); x.lineWidth = 1; x.stroke(); }
      glint(x, 38, 70, 7, 4, -0.5, 0.35);
    } });
    stemV2(c, 46, 54, 44, 46, 50, 42, 4, '#6f8a2f'); celLeaf(c, 49, 44, 22, 7, -110 * R, '#5fb04a'); celLeaf(c, 49, 46, 20, 6, -165 * R, '#4a9a3e', { shade: 2 });
    face(k, 50, 84, 0.92, '#4a4a12', k.mood === 'calm' ? 'proud' : k.mood);
  },

  /* Payung jamur: kubah ungu bergerigi, bunga melati, kabut di kaki. */
  kabutmelati(k) {
    const { c, d } = k;
    // kabut di kaki
    c.save(); c.globalAlpha = 0.55; for (const [mx, my, mr] of [[20, 108, 12], [38, 114, 9], [96, 110, 13], [110, 114, 8]] as const) { c.fillStyle = '#e8dcff'; c.beginPath(); c.ellipse(mx, my, mr, mr * 0.5, 0, 0, Math.PI * 2); c.fill(); } c.restore();
    moundV2(c, 64, 34);
    // batang
    celR(c, 49, 62, 30, 52, 13, '#f3e8d4', { lw: 3.2, shade: 6, light: 3, rim: '#ffffff', detail: (x) => { x.fillStyle = 'rgba(120,90,160,0.18)'; x.beginPath(); x.ellipse(64, 68, 22, 5, 0, 0, Math.PI * 2); x.fill(); } });
    // kubah
    cel(c, (p) => { p.moveTo(8, 72); p.bezierCurveTo(8, 18, 120, 18, 120, 72); p.quadraticCurveTo(110, 82, 100, 72); p.quadraticCurveTo(90, 84, 80, 72); p.quadraticCurveTo(70, 84, 60, 72); p.quadraticCurveTo(50, 84, 40, 72); p.quadraticCurveTo(30, 84, 20, 72); p.quadraticCurveTo(14, 78, 8, 72); p.closePath(); }, d.palette.body, { lw: 3.6, shade: 8, light: 5, rim: '#f1e4ff', detail: (x) => {
      x.fillStyle = shade(d.palette.body, 0.22); x.strokeStyle = shade(d.palette.body, -0.35); x.lineWidth = 1.4;
      for (const [sx, sy, sr] of [[30, 54, 6.4], [60, 36, 7.4], [90, 48, 6], [46, 64, 4], [78, 62, 4.2]] as const) { x.beginPath(); x.ellipse(sx, sy, sr, sr * 0.8, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
      glint(x, 34, 40, 14, 4, -0.5, 0.4);
    } });
    // bunga melati
    for (const [fx, fy, fs] of [[98, 28, 1], [28, 36, 0.78]] as const) {
      for (let q = 0; q < 5; q++) { const a = (q * 72 - 90) * R; celE(c, fx + Math.cos(a) * 6.4 * fs, fy + Math.sin(a) * 6.4 * fs, 4.6 * fs, 3 * fs, '#ffffff', { lw: 1.5, shade: 1.4, light: 0.8, rim: null, rot: a }); }
      celE(c, fx, fy, 3 * fs, 3 * fs, '#ffd24a', { lw: 1.2, shade: 0, light: 0, rim: null });
    }
    face(k, 64, 86, 0.78, '#3e2766');
  },

  /* Tiang rotan: ruas-ruas anyaman, topi ranger lebar, sumpit panjang mengarah kanan. */
  rotanranger(k) {
    const { c, d } = k;
    moundV2(c, 64, 26);
    // sumpit (di belakang tubuh)
    c.save(); c.translate(70, 50); c.rotate(-6 * R);
    celR(c, 0, -3.6, 52, 7.2, 3.6, '#e2d4b4', { lw: 2.4, shade: 2.4, light: 1.6, rim: '#fff' });
    celR(c, 46, -5, 8, 10, 3, '#b8863a', { lw: 2.2, shade: 1.6, light: 1, rim: null });
    c.restore();
    // badan beruas
    const seg = [[64, 112, 15], [66, 92, 14], [62, 72, 13], [65, 54, 12]] as const;
    seg.forEach(([sx, sy, sw], i) => { celE(c, sx, sy, sw, 12, i % 2 ? d.palette.body : shade(d.palette.body, -0.07), { lw: 3, shade: 5, light: 3, rim: '#ffe7b8', detail: (x) => { x.strokeStyle = shade(d.palette.body, -0.3); x.lineWidth = 1.4; for (let q = -2; q <= 2; q++) { x.beginPath(); x.moveTo(sx + q * 5, sy - 10); x.lineTo(sx + q * 5 + 2, sy + 10); x.stroke(); } } }); });
    celLeaf(c, 68, 74, 26, 7, -22 * R, d.palette.accent); celLeaf(c, 60, 66, 24, 6.4, -158 * R, G2);
    // kepala + syal
    celE(c, 64, 32, 17, 16.5, shade(d.palette.body, 0.1), { lw: 3.2, shade: 5, light: 3, rim: '#ffe7b8' });
    celP(c, [[49, 46], [79, 46], [74, 54], [64, 52], [54, 54]], '#d9552f', { lw: 2.2, shade: 2, light: 1.4, rim: '#ffb59a' });
    // topi ranger
    celE(c, 64, 21, 31, 6.4, '#8a6a34', { lw: 2.8, shade: 3, light: 2, rim: '#efd29a' });
    celR(c, 46, 3, 36, 20, 9, '#9a7840', { lw: 3, shade: 4, light: 2.4, rim: '#efd29a' });
    celR(c, 46, 14, 36, 5, 2.4, d.palette.accent, { lw: 1.6, shade: 0, light: 0, rim: null });
    face(k, 64, 33, 0.66, '#4d3512', k.mood === 'calm' ? 'focused' : k.mood);
  },

  /* Luti'o: penjaga turquoise — visor bercahaya, mahkota emas bermata permata, jubah daun, inti dada, cincin runik. */
  lutio(k) {
    const { c, d } = k;
    // aura: cahaya lembut + cincin runik putus-putus + kilau berputar
    c.save(); const g = c.createRadialGradient(64, 58, 20, 64, 58, 56); g.addColorStop(0, 'rgba(120,255,235,0.38)'); g.addColorStop(0.7, 'rgba(255,214,90,0.2)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(64, 58, 56, 0, Math.PI * 2); c.fill(); c.restore();
    c.save(); c.beginPath(); c.arc(64, 58, 52, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,214,90,0.9)'; c.lineWidth = 2.6; c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]); c.restore();
    for (const [sx, sy, sr] of [[18, 38, 5], [112, 46, 4.4], [104, 94, 3.6], [22, 90, 3.6]] as const) spark(c, sx, sy, sr);
    moundV2(c, 64, 42);
    // jubah daun di belakang
    for (let i = 0; i < 7; i++) celLeaf(c, 64, 100, 46, 11, (-190 + i * 33) * R, i % 2 ? '#37c27a' : '#1fa56a', { shade: 3.4, light: 1.8 });
    // tubuh
    celE(c, 64, 74, 37, 40, d.palette.body, { lw: 3.8, shade: 9, light: 5, rim: '#c8fff6', detail: (x) => { glint(x, 46, 64, 7, 14, -0.3, 0.45); x.fillStyle = shade(d.palette.body, 0.16); x.beginPath(); x.ellipse(64, 90, 24, 18, 0, 0, Math.PI * 2); x.fill(); } });
    // visor gelap + mata menyala
    celR(c, 33, 44, 62, 30, 15, d.palette.dark, { lw: 3.2, shade: 4, light: 2, rim: '#7fe9dc' });
    if (k.closed || k.mood === 'wilt') {
      c.strokeStyle = '#aaf6ee'; c.lineWidth = 3; c.lineCap = 'round';
      for (const dx of [-14, 14]) { c.beginPath(); if (k.mood === 'wilt') { c.moveTo(64 + dx - 7, 59); c.quadraticCurveTo(64 + dx, 63, 64 + dx + 7, 60); } else c.arc(64 + dx, 57, 7, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    } else if (k.mood === 'happy') {
      c.strokeStyle = '#aaf6ee'; c.lineWidth = 3.2; c.lineCap = 'round';
      for (const dx of [-14, 14]) { c.beginPath(); c.arc(64 + dx, 62, 7.4, 1.12 * Math.PI, 1.88 * Math.PI); c.stroke(); }
    } else {
      const sc = k.mood === 'scared';
      for (const dx of [-14, 14]) {
        celE(c, 64 + dx, 58, sc ? 9 : 8.6, sc ? 12 : 10.6, '#aaf6ee', { lw: 2.2, shade: 0, light: 0, rim: null });
        c.fillStyle = '#0b3b46'; c.beginPath(); c.ellipse(64 + dx + k.look * (sc ? 0.4 : 1.6), 59, sc ? 2.6 : 4.6, sc ? 3.6 : 6.2, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(64 + dx - 1.6, 54, 2.2, 0, Math.PI * 2); c.fill();
      }
    }
    c.strokeStyle = '#aaf6ee'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
    if (k.mood === 'scared') c.ellipse(64, 68, 3, 4, 0, 0, Math.PI * 2); else if (k.mood === 'wilt') c.arc(64, 72, 6, 1.15 * Math.PI, 1.85 * Math.PI); else c.arc(64, 64, 7.4, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    // mahkota emas bermata permata
    celP(c, [[36, 36], [41, 10], [52, 26], [64, 4], [76, 26], [87, 10], [92, 36]], d.palette.accent, { lw: 3.2, shade: 4, light: 2.6, rim: '#fff6c0' });
    celE(c, 64, 26, 4.8, 4.8, '#ff5a8a', { lw: 1.8, shade: 1.6, light: 1.2, rim: '#ffd0e0' });
    // inti dada
    celE(c, 64, 94, 8.4, 8.4, d.palette.accent, { lw: 2.6, shade: 3, light: 2, rim: '#fff6c0' }); glint(c, 61.5, 91.5, 2.4, 1.8, -0.5, 0.9);
    // bahu daun
    celLeaf(c, 30, 76, 20, 7, -150 * R, '#37c27a'); celLeaf(c, 98, 76, 20, 7, -30 * R, '#37c27a');
  }
};

/** Warna layu: coklat-kusam dilapisi pada gambar yang sudah jadi (hanya piksel yang sudah terisi). */
function wilt(c: Ctx): void {
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(122,98,52,0.5)'; c.fillRect(-96, -96, 320, 320); c.restore();
}

export function drawPlant(c: Ctx, d: PlantVisualDef, pose: PlantPose | boolean = 'normal'): void {
  const p: PlantPose = pose === true ? 'blink' : pose === false ? 'normal' : pose;
  const mood: Mood = p === 'happy' ? 'happy' : p === 'scared' ? 'scared' : p === 'dead' ? 'wilt' : 'calm';
  if (p === 'dead') { // terkulai: menyusut sedikit dan miring, lalu dilapisi warna layu
    c.save(); c.translate(64, 117); c.transform(1, 0, -0.1, 0.86, 0, 0); c.translate(-64, -117);
    drawers[d.id]({ c, d, mood, closed: false, look: 1 });
    c.restore(); wilt(c);
    return;
  }
  drawers[d.id]({ c, d, mood, closed: p === 'blink', look: 1 });
}
