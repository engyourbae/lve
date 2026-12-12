import { type Ctx, cel, celE, celP, celR, glint, shade, INK } from './primitives';
import { ol } from './scenery';
import type { NpcDef, NpcMood } from '../data/npcs';

/**
 * Stage 09-V4 — potret NPC (Wak We, Nia, Belang) dengan toolkit cel-shading yang sama dengan tanaman/zombie.
 * Kanvas logis 128×128, dasar rata (ambang jendela/pintu) di y=112..124. Cahaya dari kiri-atas.
 * Proporsi konsisten: kepala setinggi ±1/2 potret, mata besar berkilau, ekspresi calm/happy/scared/sad + kedip.
 * Desain orisinal LvE: Wak We bertopi caping jerami + jenggot putih + overall biru; Nia berkuncir dua + syal kuning;
 * Belang kucing putih-jingga bersyal merah berlonceng.
 */

const L = 2.6; // tebal garis tepi utama (px logis, sebelum OUTLINE)
const SKIN_SHADE = '#c77f4a';

interface FaceO { gap: number; ey: number; er: number; iris: string; brow: string; lash?: boolean; browUp?: number }

/** Mata + alis per suasana (manusia). Mulut digambar terpisah karena beda tiap karakter. */
function eyes(c: Ctx, cx: number, mood: NpcMood, closed: boolean, o: FaceO): void {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const dir of [-1, 1] as const) {
    const ex = cx + dir * o.gap, ey = o.ey;
    if (mood === 'happy') { // ^ ^
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey + 2.4, o.er * 0.85, 1.12 * Math.PI, 1.88 * Math.PI); c.stroke();
    } else if (closed) {
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey - 1, o.er * 0.8, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
    } else {
      const sc = mood === 'scared', sad = mood === 'sad';
      const rx = o.er * (sc ? 1.15 : 1), ry = o.er * (sc ? 1.3 : sad ? 1.05 : 1.18);
      celE(c, ex, ey, rx, ry, '#ffffff', { lw: 1.35, shade: 0, light: 0, rim: null });
      const px = ex - dir * 0.2 + (sc ? 0 : -1.2), py = ey + (sc ? 0 : sad ? 1.8 : 0.9), pr = sc ? 0.4 : 0.66;
      c.fillStyle = o.iris; c.beginPath(); c.ellipse(px, py, rx * pr, ry * (sc ? 0.42 : 0.76), 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0c1012'; c.beginPath(); c.ellipse(px, py + 0.3, rx * (sc ? 0.26 : 0.42), ry * (sc ? 0.26 : 0.5), 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px - 1.7, py - 2, rx * 0.2, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(px + 1.4, py + 1.9, rx * 0.1, 0, Math.PI * 2); c.fill();
      if (o.lash) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - dir * rx * 0.95, ey - ry * 0.35); c.lineTo(ex - dir * (rx + 2.4), ey - ry * 0.7); c.stroke(); }
    }
    // alis
    c.strokeStyle = o.brow; c.lineWidth = 3.2; c.beginPath();
    const by = ey - o.er * (o.browUp ?? 1.9);
    if (mood === 'scared') { c.moveTo(ex - 5, by - 1.5); c.quadraticCurveTo(ex, by - 5, ex + 5, by - 1.5); }
    else if (mood === 'sad') { c.moveTo(ex + dir * 6, by + 2); c.lineTo(ex - dir * 5, by - 2.5); } // sedih: ujung dalam alis lebih tinggi
    else if (mood === 'happy') { c.moveTo(ex - 5, by + 0.5); c.quadraticCurveTo(ex, by - 2.5, ex + 5, by + 0.5); }
    else { c.moveTo(ex - 5, by + 0.5); c.quadraticCurveTo(ex, by - 1.8, ex + 5, by + 0.5); }
    c.stroke();
  }
  if (mood === 'sad') { c.fillStyle = '#7ad0ff'; c.beginPath(); c.ellipse(cx + o.gap * 1.15, o.ey + o.er * 2.2, 2, 3.4, 0, 0, Math.PI * 2); c.fill(); }
  if (mood === 'scared') { c.fillStyle = '#7ad0ff'; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + o.gap * 2.3, o.ey - o.er * 2.2); c.quadraticCurveTo(cx + o.gap * 2.9, o.ey - o.er * 0.6, cx + o.gap * 2.3, o.ey - o.er * 0.2); c.quadraticCurveTo(cx + o.gap * 1.7, o.ey - o.er * 0.6, cx + o.gap * 2.3, o.ey - o.er * 2.2); c.fill(); c.stroke(); }
}

function mouth(c: Ctx, cx: number, y: number, mood: NpcMood): void {
  c.lineCap = 'round'; c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 2.6; c.beginPath();
  if (mood === 'happy') { c.moveTo(cx - 6.5, y - 2); c.quadraticCurveTo(cx, y + 9, cx + 6.5, y - 2); c.closePath(); c.fillStyle = '#5a1a22'; c.fill(); c.stroke(); c.fillStyle = '#ff7a8a'; c.beginPath(); c.ellipse(cx, y + 3.4, 3, 1.8, 0, 0, Math.PI * 2); c.fill(); }
  else if (mood === 'scared') { c.ellipse(cx, y + 1.5, 3.8, 5, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a22'; c.fill(); c.stroke(); }
  else if (mood === 'sad') { c.arc(cx, y + 6, 5.5, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  else { c.moveTo(cx - 4.5, y); c.quadraticCurveTo(cx, y + 3.4, cx + 4.5, y); c.stroke(); }
}

/** Lengan terangkat riang (mood happy) + telapak. */
function wave(c: Ctx, x: number, sleeve: string, skin: string): void {
  celR(c, x, 70, 15, 36, 7, sleeve, { lw: L, shade: 3.4, light: 2.4, rim: shade(sleeve, 0.35) });
  celE(c, x + 7.5, 64, 8, 8.4, skin, { lw: L, shade: 3, light: 2, rim: shade(skin, 0.3) });
}

const sill = (c: Ctx): void => { celR(c, 8, 112, 112, 12, 4, '#7a4a28', { lw: L, shade: 3, light: 2, rim: '#c79668' }); };

/** Potret setengah badan (kepala + bahu) pada kanvas logis 128×128, dasar rata di y=118 (ambang jendela/pintu). */
export function drawNpc(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  if (d.id === 'belang') return drawCat(c, d, mood, closed);
  if (d.id === 'wakwe') drawWakWe(c, d, mood, closed); else drawNia(c, d, mood, closed);
  if (mood === 'scared' && d.id === 'nia') { /* keringat sudah digambar di eyes() */ }
  sill(c);
}

function drawWakWe(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  const p = d.palette, skin = p.skin, straw = '#e2c068', white = '#f7f7f3';
  // badan: kemeja krem + overall biru (bib, tali, saku, kancing)
  celP(c, [[12, 118], [18, 94], [42, 82], [86, 82], [110, 94], [116, 118]], p.accent, { lw: L, shade: 4.5, light: 3, rim: '#ffffff' });
  celP(c, [[42, 118], [44, 96], [54, 88], [74, 88], [84, 96], [86, 118]], p.main, { lw: L, shade: 4, light: 2.8, rim: shade(p.main, 0.4) });
  for (const dir of [-1, 1] as const) celP(c, [[64 + dir * 20, 92], [64 + dir * 30, 82], [64 + dir * 38, 84], [64 + dir * 28, 98]], p.main, { lw: L * 0.9, shade: 2.4, light: 1.6, rim: null });
  celR(c, 54, 102, 20, 12, 3, shade(p.main, 0.1), { lw: L * 0.8, shade: 2, light: 1.4, rim: null });
  for (const dir of [-1, 1] as const) celE(c, 64 + dir * 25, 92, 2.8, 2.8, '#ffd24a', { lw: 1.4, shade: 0.8, light: 0.6, rim: '#fff4c0' });
  if (mood === 'happy') wave(c, 92, p.accent, skin);
  // leher, telinga, kepala
  celR(c, 54, 70, 20, 16, 5, shade(skin, -0.08), { lw: L, shade: 3, light: 1.6, rim: null });
  for (const x of [35, 93]) celE(c, x, 57, 5, 7, skin, { lw: L * 0.9, shade: 2, light: 1.4, rim: null });
  celE(c, 64, 56, 28, 28, skin, { lw: L * 1.1, shade: 5.5, light: 3.4, rim: shade(skin, 0.3) });
  // jenggot putih tebal + kumis
  cel(c, (q) => { q.moveTo(37, 62); q.quadraticCurveTo(33, 92, 64, 101); q.quadraticCurveTo(95, 92, 91, 62); q.quadraticCurveTo(82, 72, 64, 69); q.quadraticCurveTo(46, 72, 37, 62); q.closePath(); }, white, { lw: L, shade: 4.8, light: 3, rim: '#ffffff', stroke: INK,
    detail: (k) => { k.strokeStyle = '#c9ccd0'; k.lineWidth = 1.3; k.lineCap = 'round'; for (const [x, y] of [[50, 84], [60, 90], [70, 90], [80, 84], [55, 76], [74, 78]] as const) { k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + 1.5, y + 4, x - 1, y + 8); k.stroke(); } } });
  if (mood === 'scared' || mood === 'happy') { c.save(); c.globalAlpha = 1; mouth(c, 64, 78, mood); c.restore(); }
  cel(c, (q) => { q.moveTo(64, 65); q.quadraticCurveTo(52, 62, 43, 72); q.quadraticCurveTo(53, 78, 64, 72); q.quadraticCurveTo(75, 78, 85, 72); q.quadraticCurveTo(76, 62, 64, 65); q.closePath(); }, white, { lw: L * 0.9, shade: 2.6, light: 1.8, rim: '#ffffff' });
  celE(c, 64, 62, 6.4, 5, shade(skin, 0.03), { lw: L * 0.8, shade: 1.8, light: 1.4, rim: shade(skin, 0.3) });
  // wajah (mata di bawah tepi caping), alis putih lebat
  eyes(c, 64, mood, closed, { gap: 11.5, ey: 56, er: 5.4, iris: '#5a3a1c', brow: '#d9dde0' });
  if (mood !== 'happy') for (const dir of [-1, 1] as const) { c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(64 + dir * 17, 44); c.lineTo(64 + dir * 9, 44); c.stroke(); }
  // caping jerami: pinggiran lebar + mahkota + pita
  celE(c, 64, 38, 52, 12, straw, { lw: L * 1.1, shade: 4.4, light: 3, rim: '#fff0b0',
    detail: (k) => { k.strokeStyle = 'rgba(120,80,10,0.5)'; k.lineWidth = 1.1; for (let i = -4; i <= 4; i++) { k.beginPath(); k.moveTo(64, 36); k.lineTo(64 + i * 14, 38 + Math.abs(i) * 1.3 + 8); k.stroke(); } k.beginPath(); k.ellipse(64, 38, 38, 8, 0, 0, Math.PI * 2); k.stroke(); } });
  celE(c, 64, 29, 25, 17, straw, { lw: L * 1.1, shade: 4, light: 3, rim: '#fff0b0',
    detail: (k) => { k.strokeStyle = 'rgba(120,80,10,0.45)'; k.lineWidth = 1; for (let i = 0; i < 5; i++) { k.beginPath(); k.moveTo(42, 22 + i * 4); k.quadraticCurveTo(64, 18 + i * 4 + 3, 86, 22 + i * 4); k.stroke(); } } });
  celR(c, 40, 32, 48, 7, 3, '#b8442f', { lw: L * 0.9, shade: 2, light: 1.4, rim: '#ff9a82' });
  glint(c, 50, 24, 5, 2.2, -0.3, 0.6);
  if (mood === 'scared') { c.strokeStyle = '#7ad0ff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(106, 52); c.lineTo(112, 60); c.moveTo(20, 54); c.lineTo(16, 62); c.stroke(); }
}

function drawNia(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  const p = d.palette, skin = p.skin, strap = '#8a5a34';
  // kuncir dua di belakang kepala + pita
  for (const dir of [-1, 1] as const) celE(c, 64 + dir * 36, 62, 9.5, 19, p.hair, { lw: L, shade: 3.6, light: 2.6, rim: '#6a5448', rot: dir * 0.18 });
  // badan: kaus merah muda + tali ransel + syal kuning
  celP(c, [[12, 118], [18, 94], [42, 82], [86, 82], [110, 94], [116, 118]], p.main, { lw: L, shade: 4.5, light: 3, rim: shade(p.main, 0.4) });
  for (const x of [38, 82]) celR(c, x, 84, 9, 34, 3, strap, { lw: L * 0.9, shade: 2.2, light: 1.6, rim: '#d9aa78' });
  if (mood === 'happy') wave(c, 92, p.main, skin);
  celR(c, 55, 71, 18, 15, 5, shade(skin, -0.08), { lw: L, shade: 3, light: 1.6, rim: null });
  celP(c, [[48, 82], [64, 104], [80, 82], [72, 79], [64, 86], [56, 79]], p.accent, { lw: L * 0.95, shade: 3, light: 2, rim: '#fff3b0' });
  celE(c, 64, 85, 5, 4.6, shade(p.accent, -0.06), { lw: L * 0.8, shade: 1.6, light: 1.2, rim: '#fff3b0' });
  // kepala + telinga
  for (const x of [38, 90]) celE(c, x, 58, 4.4, 6, skin, { lw: L * 0.9, shade: 1.8, light: 1.2, rim: null });
  celE(c, 64, 57, 27, 28, skin, { lw: L * 1.1, shade: 5.4, light: 3.4, rim: shade(skin, 0.3) });
  // rambut: tutup kepala berponi bergerigi (tidak menutupi mata); pita kuning di kuncir
  cel(c, (q) => {
    q.moveTo(34, 60); q.quadraticCurveTo(28, 20, 64, 18); q.quadraticCurveTo(100, 20, 94, 60);
    q.quadraticCurveTo(93, 48, 87, 45); q.quadraticCurveTo(80, 51, 72, 44); q.quadraticCurveTo(64, 51, 56, 44); q.quadraticCurveTo(48, 51, 41, 45); q.quadraticCurveTo(35, 48, 34, 60); q.closePath();
  }, p.hair, { lw: L * 1.05, shade: 4.8, light: 3.4, rim: '#7a6558' });
  for (const dir of [-1, 1] as const) { const bx = 64 + dir * 33; celP(c, [[bx, 41], [bx + dir * 9, 35], [bx + dir * 9, 47]], p.accent, { lw: L * 0.85, shade: 1.6, light: 1.2, rim: null }); celP(c, [[bx, 41], [bx - dir * 7, 36], [bx - dir * 7, 46]], p.accent, { lw: L * 0.85, shade: 1.6, light: 1.2, rim: null }); celE(c, bx, 41, 3.4, 3.4, shade(p.accent, -0.12), { lw: 1.4, shade: 0.8, light: 0.6, rim: null }); }
  eyes(c, 64, mood, closed, { gap: 10.5, ey: 65, er: 5.6, iris: '#5a3320', brow: '#4a342a', lash: true, browUp: 1.55 });
  c.fillStyle = 'rgba(190,110,70,0.5)'; for (const [x, y] of [[48, 73], [52, 75], [76, 75], [80, 73]] as const) { c.beginPath(); c.arc(x, y, 0.9, 0, Math.PI * 2); c.fill(); }
  c.save(); c.globalAlpha = mood === 'sad' ? 0.15 : 0.32; c.fillStyle = '#ff5a7a'; for (const dir of [-1, 1] as const) { c.beginPath(); c.ellipse(64 + dir * 16, 73, 4, 2.6, 0, 0, Math.PI * 2); c.fill(); } c.restore();
  celE(c, 64, 71, 1.8, 1.4, shade(skin, -0.12), { lw: 0 });
  mouth(c, 64, 78, mood);
  if (mood === 'scared') { c.strokeStyle = '#7ad0ff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(106, 40); c.lineTo(112, 48); c.moveTo(20, 42); c.lineTo(16, 50); c.stroke(); }
}

function drawCat(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  const p = d.palette, fur = '#f6f1e8', orange = p.accent, scared = mood === 'scared', sad = mood === 'sad';
  // ekor: tegak dan mengembang saat kaget
  c.lineCap = 'round'; c.lineJoin = 'round';
  const tail = (): void => { c.beginPath(); if (scared) { c.moveTo(100, 112); c.quadraticCurveTo(122, 90, 106, 50); } else { c.moveTo(100, 112); c.quadraticCurveTo(124, 112, 118, 94); } };
  tail(); c.strokeStyle = INK; c.lineWidth = scared ? 18 : 13; c.stroke(); tail(); c.strokeStyle = fur; c.lineWidth = scared ? 12.5 : 8; c.stroke();
  tail(); c.strokeStyle = orange; c.lineWidth = scared ? 12.5 : 8; c.setLineDash([5, 7]); c.stroke(); c.setLineDash([]);
  // badan duduk + dada + kaki depan
  celE(c, 64, 100, 38, 22, fur, { lw: L * 1.1, shade: 5.4, light: 3.4, rim: '#ffffff' });
  celE(c, 64, 102, 15, 15, '#ffffff', { lw: 0, shade: 0, light: 0, rim: null });
  for (const x of [48, 80]) celE(c, x, 113, 9.5, 6.4, fur, { lw: L, shade: 2.4, light: 1.8, rim: '#ffffff' });
  // telinga (rebah saat kaget/sedih) + bagian dalam merah muda
  for (const dir of [-1, 1] as const) {
    const flat = scared || sad;
    const pts: [number, number][] = flat ? [[64 + dir * 26, 48], [64 + dir * 44, 34], [64 + dir * 22, 36]] : [[64 + dir * 30, 46], [64 + dir * 24, 14], [64 + dir * 6, 34]];
    celP(c, pts, dir < 0 ? orange : fur, { lw: L, shade: 3, light: 2, rim: '#ffffff' });
    const inn: [number, number][] = flat ? [[64 + dir * 28, 44], [64 + dir * 38, 38], [64 + dir * 24, 39]] : [[64 + dir * 25, 41], [64 + dir * 22, 24], [64 + dir * 13, 34]];
    celP(c, inn, '#ffb6c4', { lw: 0, shade: 0, light: 0, rim: null });
  }
  // kepala lebar berpipi bulu; bercak jingga di dahi kiri & pipi kanan
  celE(c, 64, 60, 33, 28, fur, { lw: L * 1.1, shade: 5.6, light: 3.6, rim: '#ffffff',
    detail: (k) => { k.fillStyle = orange; k.beginPath(); k.ellipse(43, 46, 15, 11, -0.4, 0, Math.PI * 2); k.fill(); k.beginPath(); k.ellipse(95, 68, 9, 12, 0.3, 0, Math.PI * 2); k.fill(); k.fillStyle = shade(orange, 0.2); k.beginPath(); k.ellipse(40, 43, 6, 3.4, -0.5, 0, Math.PI * 2); k.fill(); } });
  // mata kucing: besar, iris hijau, pupil celah
  for (const dir of [-1, 1] as const) {
    const ex = 64 + dir * 13, ey = 58;
    if (mood === 'happy' || closed) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); if (mood === 'happy') c.arc(ex, ey + 2, 6, 1.12 * Math.PI, 1.88 * Math.PI); else c.arc(ex, ey - 1, 5.6, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); continue; }
    const r = scared ? 8.2 : 7;
    celE(c, ex, ey, r, r * 1.12, '#e8f7c8', { lw: L * 0.8, shade: 0, light: 0, rim: null });
    celE(c, ex, ey + (sad ? 1.6 : 0.4), r * 0.82, r * 0.98, '#86c93f', { lw: 0, shade: 0, light: 0, rim: null });
    c.fillStyle = '#0c1012'; c.beginPath(); c.ellipse(ex, ey + 0.4, scared ? r * 0.6 : r * 0.24, r * 0.92, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 2, ey - 2.4, 1.8, 0, Math.PI * 2); c.fill();
    if (sad) { c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ex - dir * 7, ey - 9); c.lineTo(ex + dir * 6, ey - 12.5); c.stroke(); }
  }
  if (sad) { c.fillStyle = '#7ad0ff'; c.beginPath(); c.ellipse(80, 70, 1.8, 3.2, 0, 0, Math.PI * 2); c.fill(); }
  // hidung, mulut 'w', kumis
  celP(c, [[60, 66], [68, 66], [64, 71]], '#ff8fa3', { lw: 1.6, shade: 0.8, light: 0.6, rim: null });
  c.strokeStyle = INK; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
  if (mood === 'happy') { c.moveTo(64, 71); c.quadraticCurveTo(57, 80, 50, 73); c.moveTo(64, 71); c.quadraticCurveTo(71, 80, 78, 73); c.stroke(); c.fillStyle = '#5a1a22'; c.beginPath(); c.ellipse(64, 77, 4, 3, 0, 0, Math.PI * 2); c.fill(); }
  else if (scared) { c.ellipse(64, 77, 3.6, 4.6, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a22'; c.fill(); c.stroke(); }
  else if (sad) { c.moveTo(64, 71); c.lineTo(64, 73); c.moveTo(56, 79); c.quadraticCurveTo(64, 73, 72, 79); c.stroke(); }
  else { c.moveTo(64, 71); c.lineTo(64, 74); c.moveTo(64, 74); c.quadraticCurveTo(58, 79, 52, 74); c.moveTo(64, 74); c.quadraticCurveTo(70, 79, 76, 74); c.stroke(); }
  c.lineWidth = 1.5; c.beginPath(); for (const dir of [-1, 1] as const) for (const dy of [-1, 5]) { c.moveTo(64 + dir * 16, 71 + dy); c.lineTo(64 + dir * 38, 68 + dy * 1.7); } c.stroke();
  // syal merah + lonceng emas
  celP(c, [[42, 84], [86, 84], [78, 90], [64, 106], [50, 90]], '#d9453b', { lw: L, shade: 3.4, light: 2.2, rim: '#ff9a8f' });
  celE(c, 64, 98, 4.6, 4.6, '#ffd24a', { lw: L * 0.8, shade: 1.4, light: 1, rim: '#fff4c0' });
  c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(61, 99); c.lineTo(67, 99); c.stroke();
  void ol;
  sill(c);
}
void SKIN_SHADE;
