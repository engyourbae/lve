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
      const g = c.createRadialGradient(48, 48, 6, 48, 48, 47);
      g.addColorStop(0, 'rgba(255,245,160,1)'); g.addColorStop(0.5, 'rgba(255,205,60,0.6)'); g.addColorStop(1, 'rgba(255,190,40,0)');
      c.fillStyle = g; c.fillRect(0, 0, 96, 96);
      for (let i = 0; i < 12; i++) { // sinar tebal bergaris tepi
        const a = (i / 12) * Math.PI * 2, r0 = 24, r1 = i % 2 ? 36 : 43;
        c.beginPath(); c.moveTo(48 + Math.cos(a - 0.12) * r0, 48 + Math.sin(a - 0.12) * r0); c.lineTo(48 + Math.cos(a) * r1, 48 + Math.sin(a) * r1); c.lineTo(48 + Math.cos(a + 0.12) * r0, 48 + Math.sin(a + 0.12) * r0); c.closePath();
        c.fillStyle = '#ffc21a'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#9a5a00'; c.stroke();
      }
      const b = c.createRadialGradient(42, 40, 2, 48, 48, 22); b.addColorStop(0, '#fffbd0'); b.addColorStop(0.5, '#ffd83a'); b.addColorStop(1, '#f2a500');
      ellipse(c, 48, 48, 21, 21, '#ffd94a', '#8a4e00', 4); c.beginPath(); c.arc(48, 48, 19, 0, Math.PI * 2); c.fillStyle = b; c.fill();
      ellipse(c, 41, 40, 7, 4.5, 'rgba(255,255,255,0.85)', '#fff', 0, -0.6);
    }),
    'fx:seed': mk(48, 28, (c) => {
      const g = c.createLinearGradient(0, 14, 26, 14);
      g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(1, 'rgba(255,170,60,0.9)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 14); c.lineTo(28, 4); c.lineTo(28, 24); c.closePath(); c.fill();
      ellipse(c, 34, 14, 11, 10, '#ff6a1f', '#6a1e08', 3);
      ellipse(c, 37, 14, 6, 6, '#ffb84a', 'rgba(0,0,0,0)', 0);
      ellipse(c, 30, 10, 4, 3, '#fff1c8', '#fff', 0);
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
    // aura Luti'o: cahaya lembut + cincin runik tipis; diberi warna (tint) oleh WorldView sesuai kesiapan ultimate
    'fx:aura': mk(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 8, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.55, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.4; c.setLineDash([9, 7]); c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.stroke();
    }),
    'fx:danger': mk(40, 40, (c) => {
      poly(c, [[20, 4], [37, 35], [3, 35]], '#ff5a5a', '#5a0f1a', 3);
      c.fillStyle = '#fff'; c.fillRect(18, 14, 4, 12); c.beginPath(); c.arc(20, 30, 2.4, 0, Math.PI * 2); c.fill();
    })
  };
}
