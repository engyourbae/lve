import { type Ctx, ellipse, poly, rrect, face, shade, INK, type Expression } from './primitives';
import type { NpcDef, NpcMood } from '../data/npcs';

const EXPR: Record<NpcMood, Expression> = { calm: 'calm', happy: 'happy', scared: 'scared', sad: 'sad' };

/** Potret setengah badan (kepala + bahu) pada kanvas logis 128×128, dasar rata di y=118 (ambang jendela/pintu). */
export function drawNpc(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  if (d.id === 'belang') return drawCat(c, d, mood, closed);
  const p = d.palette;
  // bahu / baju
  poly(c, [[14, 118], [20, 92], [44, 82], [84, 82], [108, 92], [114, 118]], p.main);
  poly(c, [[52, 82], [64, 100], [76, 82]], p.accent, INK, 2.2);
  if (mood === 'happy') { // lengan terangkat riang
    rrect(c, 92, 66, 14, 34, 7, p.skin, INK, 2.6);
  }
  // leher + kepala
  rrect(c, 54, 72, 20, 16, 5, shade(p.skin, -0.08), INK, 2.4);
  ellipse(c, 64, 52, 29, 30, p.skin, INK, 3.2);
  ellipse(c, 35, 54, 5, 7, p.skin, INK, 2.4); ellipse(c, 93, 54, 5, 7, p.skin, INK, 2.4);
  if (d.id === 'wakwe') {
    // caping anyaman, rambut & kumis putih
    poly(c, [[16, 32], [64, 6], [112, 32], [100, 38], [64, 30], [28, 38]], '#d9b86a', INK, 3);
    for (const x of [40, 64, 88]) { c.strokeStyle = 'rgba(90,60,10,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(64, 8); c.lineTo(x + (x - 64) * 0.5, 34); c.stroke(); }
    ellipse(c, 38, 40, 6, 9, p.hair, INK, 2); ellipse(c, 90, 40, 6, 9, p.hair, INK, 2);
    face(c, 64, 52, 0.95, EXPR[mood], closed);
    poly(c, [[48, 66], [64, 70], [80, 66], [74, 76], [64, 74], [54, 76]], p.hair, INK, 2.2); // kumis
  } else {
    // Nia: rambut hitam, kuncir dua dengan pita
    ellipse(c, 64, 34, 30, 20, p.hair, INK, 3);
    ellipse(c, 30, 52, 9, 15, p.hair, INK, 2.6); ellipse(c, 98, 52, 9, 15, p.hair, INK, 2.6);
    poly(c, [[34, 24], [64, 20], [94, 24], [92, 38], [64, 30], [36, 38]], p.hair, INK, 0);
    ellipse(c, 28, 38, 6, 5, p.accent, INK, 2); ellipse(c, 100, 38, 6, 5, p.accent, INK, 2);
    face(c, 64, 55, 0.95, EXPR[mood], closed);
  }
  if (mood === 'scared') { c.strokeStyle = '#7ad0ff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(98, 30); c.lineTo(104, 38); c.moveTo(24, 32); c.lineTo(20, 40); c.stroke(); }
  // ambang (dasar rata)
  rrect(c, 8, 112, 112, 12, 4, '#7a4a28', INK, 2.6);
}

function drawCat(c: Ctx, d: NpcDef, mood: NpcMood, closed: boolean): void {
  const p = d.palette;
  const tail = mood === 'scared' ? 1 : 0; // ekor tegak saat kaget
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 12; c.beginPath();
  if (tail) { c.moveTo(100, 112); c.quadraticCurveTo(116, 80, 104, 54); } else { c.moveTo(100, 112); c.quadraticCurveTo(122, 112, 118, 96); }
  c.stroke(); c.strokeStyle = p.accent; c.lineWidth = 7; c.stroke();
  ellipse(c, 64, 100, 38, 22, p.main, INK, 3);                     // badan duduk
  ellipse(c, 38, 76, 4, 4, p.accent, INK, 0);
  poly(c, [[34, 46], [40, 14], [58, 34]], p.main, INK, 3); poly(c, [[94, 46], [88, 14], [70, 34]], p.main, INK, 3);       // telinga
  poly(c, [[39, 38], [42, 22], [51, 33]], '#ffb6c4', '#ffb6c4', 0); poly(c, [[89, 38], [86, 22], [77, 33]], '#ffb6c4', '#ffb6c4', 0);
  ellipse(c, 64, 58, 32, 28, p.main, INK, 3.2);                    // kepala
  ellipse(c, 44, 44, 11, 8, p.accent, p.accent, 0); ellipse(c, 92, 66, 10, 12, p.accent, p.accent, 0);    // belang jingga
  c.strokeStyle = INK; c.lineWidth = 2.2; for (const dir of [-1, 1]) for (const dy of [-2, 5]) { c.beginPath(); c.moveTo(64 + dir * 14, 68 + dy); c.lineTo(64 + dir * 34, 66 + dy * 1.6); c.stroke(); }
  face(c, 64, 55, 0.9, mood === 'calm' ? 'calm' : EXPR[mood], closed);
  ellipse(c, 64, 66, 3.6, 2.6, '#ff8fa3', INK, 1.4);
  rrect(c, 8, 112, 112, 12, 4, '#7a4a28', INK, 2.6);
}
