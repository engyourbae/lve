import { INK, ellipse, poly, rrect, shade, type Ctx } from './primitives';

const mk = (w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  if (!c) throw new Error('Canvas 2D tidak tersedia');
  c.lineJoin = 'round'; c.lineCap = 'round';
  draw(c);
  return cv;
};

/** Tekstur efek gameplay (Sun, biji penembak, asap, gerobak pengaman, tanda bahaya). Semua orisinal & prosedural. */
export function renderGameFxTextures(): Record<string, HTMLCanvasElement> {
  return {
    'fx:sun': mk(96, 96, (c) => {
      const g = c.createRadialGradient(48, 48, 6, 48, 48, 46);
      g.addColorStop(0, 'rgba(255,240,150,0.95)'); g.addColorStop(0.55, 'rgba(255,200,60,0.45)'); g.addColorStop(1, 'rgba(255,190,40,0)');
      c.fillStyle = g; c.fillRect(0, 0, 96, 96);
      c.strokeStyle = '#ffb300'; c.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        c.beginPath(); c.moveTo(48 + Math.cos(a) * 24, 48 + Math.sin(a) * 24); c.lineTo(48 + Math.cos(a) * 34, 48 + Math.sin(a) * 34); c.stroke();
      }
      ellipse(c, 48, 48, 19, 19, '#ffd94a', '#c27a00', 3);
      ellipse(c, 42, 41, 7, 5, 'rgba(255,255,255,0.75)', '#fff', 0, -0.5);
    }),
    'fx:seed': mk(40, 24, (c) => {
      const g = c.createLinearGradient(0, 12, 22, 12);
      g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(1, 'rgba(255,150,60,0.8)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 12); c.lineTo(24, 5); c.lineTo(24, 19); c.closePath(); c.fill();
      ellipse(c, 28, 12, 9, 8, '#ff7a2f', '#7a2a0e', 2.5);
      ellipse(c, 25, 9, 3.5, 2.5, '#ffd9a0', '#ffd9a0', 0);
    }),
    'fx:puff': mk(48, 48, (c) => {
      const g = c.createRadialGradient(24, 24, 0, 24, 24, 22);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 48, 48);
    }),
    'fx:cart': mk(112, 72, (c) => {
      const wood = '#b9824a';
      poly(c, [[18, 12], [96, 12], [90, 48], [24, 48]], wood, INK, 3);
      for (const x of [34, 52, 70]) { c.strokeStyle = shade(wood, -0.2); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, 14); c.lineTo(x - 2, 46); c.stroke(); }
      rrect(c, 16, 8, 82, 9, 4, shade(wood, 0.12), INK, 3);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(18, 14); c.lineTo(4, 4); c.stroke();
      c.beginPath(); c.moveTo(6, 3); c.lineTo(14, 3); c.stroke();
      for (const x of [34, 80]) { ellipse(c, x, 54, 13, 13, '#3b3b46', INK, 3); ellipse(c, x, 54, 5, 5, '#d8c28a', INK, 2); }
      ellipse(c, 58, 30, 9, 9, '#ffd24a', '#8a5a00', 2.5);
    }),
    'fx:danger': mk(40, 40, (c) => {
      poly(c, [[20, 4], [37, 35], [3, 35]], '#ff5a5a', '#5a0f1a', 3);
      c.fillStyle = '#fff'; c.fillRect(18, 14, 4, 12); c.beginPath(); c.arc(20, 30, 2.4, 0, Math.PI * 2); c.fill();
    })
  };
}
