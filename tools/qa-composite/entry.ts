/**
 * Komposit QA (BUKAN tangkapan layar permainan): menyusun lapisan seni asli (latar, sprite, tekstur efek) ke satu kanvas
 * 844×350 per lingkungan, untuk memeriksa palet/kontras/efek tanpa menjalankan Phaser. Jalankan: lihat docs/PROGRESS-LOG.md.
 */
import { ENVIRONMENTS } from '../../src/game/data/stages';
import { paintBackground, renderFxTextures } from '../../src/game/art/background';
import { renderSprite } from '../../src/game/art/sprites';
import { computeLayout, cellRect } from '../../src/game/systems/layout';
import { puddleCells, PLANT_TAGS } from '../../src/game/data/envEffects';
import { NPCS } from '../../src/game/data/npcs';
import { PORCH_SLOTS } from '../../src/game/views/PorchView';
import type { PlantId } from '../../src/game/data/plants';
import type { ZombieId } from '../../src/game/data/zombies';

const W = 844, H = 350, DPR = 2;
const fx = renderFxTextures();
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const PLANTS: [PlantId, number, number][] = [['suryasprout', 0, 0], ['suryasprout', 1, 0], ['barabiji', 0, 1], ['kabutmelati', 1, 1], ['petirpandan', 2, 1], ['pakuperisai', 2, 3], ['meriamnangka', 3, 1], ['lutio', 4, 0], ['rotanranger', 3, 2], ['embunmadu', 4, 2]];
const ZOMBS: [ZombieId, number, number][] = [['abdul', 0, 6.6], ['udin', 1, 5.4], ['budi', 2, 7.2], ['joko', 3, 6.2], ['siti', 4, 4.4], ['roni', 2, 3.6]];

for (const env of ENVIRONMENTS) {
  const cv = document.createElement('canvas'); cv.width = W * DPR; cv.height = H * DPR; cv.id = env.id; cv.style.width = `${W}px`; cv.style.height = `${H}px`;
  const c = cv.getContext('2d')!; c.scale(DPR, DPR);
  const l = computeLayout(W, H);
  paintBackground(c, l, env);
  const draw = (k: string, x: number, y: number, w: number, h: number, a = 1, rot = 0) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.drawImage(fx[k]!, -w / 2, -h / 2, w, h); c.restore(); };
  const aw = env.weather;
  if (env.ambience.clouds) for (let i = 0; i < 4; i++) draw('fx:cloud', 80 + i * 210, l.y0 - 12 - (i % 2) * 8, 120 * (l.cell / 52) * 1.2, 48 * (l.cell / 52) * 1.2, aw === 'rain' ? 0.35 : 0.6);
  if (env.ambience.cloudShadow) for (let i = 0; i < 3; i++) draw('fx:cloudshadow', l.x0 + 120 + i * 190, l.y0 + l.boardH * (0.25 + 0.28 * i), 160 * 2.6 * (l.cell / 52), 64 * 2.6 * (l.cell / 52), 0.5);
  // teras: NPC mengintip
  const wallW = Math.max(l.ch * 0.5, l.x0 * 0.34);
  for (const s of PORCH_SLOTS) {
    const n = NPCS.find((q) => q.id === s.id)!; void n;
    const door = s.door; const ry = l.y0 + s.row * l.ch; const size = l.ch * (door ? 0.98 : 0.8);
    const cx = door ? wallW * 0.5 + l.ch * 0.06 : wallW * 0.5, base = door ? ry + l.ch * 0.97 : ry + l.ch * 0.76;
    c.drawImage(renderSprite('npc', s.id, env.id === 'hujan' || env.id === 'bos' ? 'scared' : 'normal'), cx - size / 2, base - size * (118 / 128), size, size);
  }
  // genangan: riak
  if (env.fx.puddles) for (const [r, col] of puddleCells(env.id, env.fx.puddles, l.rows, l.cols)) { const rc = cellRect(l, r, col); draw('fx:ripple', rc.x + rc.w * 0.5, rc.y + rc.h * 0.72, l.cw * 0.5, l.cw * 0.25, 0.7); }
  // lampu
  if (env.ambience.dim >= 0.1 || env.fx.fog) for (const [p, r, col] of PLANTS) if (PLANT_TAGS[p].includes('light')) { const rc = cellRect(l, r, col); c.save(); c.globalCompositeOperation = 'lighter'; draw('fx:glow', rc.x + rc.w / 2, rc.y + rc.h / 2, l.cw * 3.2, l.cw * 3.2, 0.32); c.restore(); }
  // tanaman + zombie (urut baris agar tumpang tindih benar)
  const items = [...PLANTS.map(([p, r, col]) => ({ r, t: 'p' as const, id: p, x: col + 0.5 })), ...ZOMBS.map(([z, r, x]) => ({ r, t: 'z' as const, id: z, x }))].sort((a, b) => a.r - b.r);
  const fogLit = (r: number, x: number) => PLANTS.some(([p, pr, pc]) => pr === r && x <= pc + 0.5 + (env.fx.fog ? env.fx.fog.sight + (PLANTS.some(([q, qr, qc]) => PLANT_TAGS[q].includes('light') && Math.abs(qr - pr) <= 1 && Math.abs(qc - pc) <= 1) ? env.fx.fog.lightBonus : 0) : 99));
  for (const it of items) {
    const rc = cellRect(l, it.r, 0), foot = rc.y + rc.h * 0.9, x = l.x0 + it.x * l.cw, size = l.ch * (it.t === 'p' ? 1.0 : 1.15);
    const fogged = env.fx.fog && it.t === 'z' && it.x > env.fx.fog.nearX && !fogLit(it.r, it.x);
    c.save(); c.globalAlpha = fogged ? 0.36 : 1;
    c.drawImage(renderSprite(it.t === 'p' ? 'plant' : 'zombie', it.id), x - size / 2, foot - size * 0.92, size, size);
    c.restore();
  }
  // selubung kabut
  if (env.fx.fog) { c.globalAlpha = 0.85; c.drawImage(fx['fx:fogveil']!, l.x0, l.y0, l.boardW, l.boardH); c.globalAlpha = 1; for (let i = 0; i < 8; i++) draw('fx:mist', (i / 8) * W + 40, l.y0 + (i % 4) * l.boardH * 0.28 + 20, 260, 98, 0.45); }
  if (aw === 'rain') for (let i = 0; i < 40; i++) { const back = i % 2 === 0; draw('fx:rain', rnd() * W, rnd() * H, back ? 3 : 4, back ? 15 : 24, back ? 0.4 : 0.75, 0.15); }
  if (aw === 'fireflies') for (let i = 0; i < 18; i++) draw('fx:glow', rnd() * W, l.y0 + rnd() * l.boardH, 14 + rnd() * 10, 14 + rnd() * 10, 0.9);
  if (aw === 'embers') { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { c.globalAlpha = 0.7; c.fillStyle = '#ff8a3d'; c.beginPath(); c.arc(rnd() * W, l.y0 + rnd() * l.boardH, 1.6 + rnd() * 2, 0, 7); c.fill(); } c.restore(); }
  if (env.ambience.leaves && (aw === 'wind' || aw === 'none')) for (let i = 0; i < 10; i++) draw('fx:leaf', rnd() * W, rnd() * H * 0.7, 12, 7, 0.9, rnd() * 3);
  document.body.append(cv);
}
(window as unknown as { __done: boolean }).__done = true;
