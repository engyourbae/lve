/**
 * Render QA zombie (BUKAN tangkapan layar game): menggambar sprite zombie asli lewat canvas Node.
 * Butuh paket di luar proyek: `npm i @napi-rs/canvas tsx` (di folder sementara), lalu:
 *   npx tsx render-zombies.mts <lineup|poses> <keluaran.png>
 * lineup = 12 zombie berjajar dengan skala relatif nyata (displayScale); poses = semua zombie × (biasa, makan, kena, KO / tahap armor).
 */
import { createCanvas, Path2D as NPath } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
(globalThis as any).Path2D = NPath;
(globalThis as any).document = { createElement: () => createCanvas(1, 1) as any };
const SRC = path.resolve(import.meta.dirname, '../../src/game');
const { ZOMBIES } = await import(`${SRC}/data/zombies.ts`);
const sp = await import(`${SRC}/art/sprites.ts`);
const mode = process.argv[2] ?? 'lineup', out = process.argv[3] ?? 'zombies.png';
if (mode === 'lineup') {
  const cell = 250, cols = 6, rows = 2, unit = 118; // unit = px untuk 1 sel
  const cv = createCanvas(cell * cols, cell * rows + 20); const c = cv.getContext('2d');
  c.fillStyle = '#cfe6b0'; c.fillRect(0, 0, cv.width, cv.height);
  ZOMBIES.forEach((z: any, i: number) => {
    const f = sp.spriteFrame('zombie', z.id), img = sp.renderSprite('zombie', z.id, 'normal');
    const size = unit * 1.25 * z.displayScale * 0.9, k = size / 128, px = (i % cols) * cell + cell / 2, foot = Math.floor(i / cols) * cell + cell - 14;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(px, foot, size * 0.35, size * 0.07, 0, 0, 7); c.fill();
    c.drawImage(img as any, px - (64 - f.x) * k, foot - (118 - f.y) * k, f.side * k, f.side * k);
    c.fillStyle = '#123'; c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText(z.name, px, foot + 12);
  });
  fs.writeFileSync(out, cv.toBuffer('image/png'));
} else {
  const cell = 150, cols = 4;
  const cv = createCanvas(cell * cols + 20, cell * ZOMBIES.length + 20); const c = cv.getContext('2d');
  c.fillStyle = '#cfe6b0'; c.fillRect(0, 0, cv.width, cv.height);
  ZOMBIES.forEach((z: any, r: number) => {
    const vs = sp.ALL_SPRITES.find((s: any) => s.kind === 'zombie' && s.id === z.id).variants as string[];
    const want = vs.includes('crack2') ? ['normal', 'crack1', 'crack2', 'bare'] : ['normal', 'eat', 'hurt', 'dead'];
    want.forEach((v, i) => {
      const f = sp.spriteFrame('zombie', z.id), img = sp.renderSprite('zombie', z.id, v), sc = (cell / f.side) * 0.96;
      c.drawImage(img as any, 10 + i * cell, 10 + r * cell, f.side * sc, f.side * sc);
      c.fillStyle = '#000'; c.font = '11px sans-serif'; c.textAlign = 'left'; c.fillText(`${z.id}/${v}`, 12 + i * cell, 20 + r * cell);
    });
  });
  fs.writeFileSync(out, cv.toBuffer('image/png'));
}
