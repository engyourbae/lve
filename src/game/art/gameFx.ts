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
    // Sun V5: cakram emas bervolume, 12 sinar berujung bulat (dua ukuran), cahaya kiri-atas, rim hangat kanan-bawah, glow lembut
    'fx:sun': mk(96, 96, (c) => {
      const g = c.createRadialGradient(48, 48, 6, 48, 48, 47);
      g.addColorStop(0, 'rgba(255,245,160,0.95)'); g.addColorStop(0.5, 'rgba(255,205,60,0.5)'); g.addColorStop(1, 'rgba(255,190,40,0)');
      c.fillStyle = g; c.fillRect(0, 0, 96, 96);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, r0 = 22, r1 = i % 2 ? 35 : 43, hw = i % 2 ? 0.14 : 0.17;
        c.beginPath(); c.moveTo(48 + Math.cos(a - hw) * r0, 48 + Math.sin(a - hw) * r0); c.lineTo(48 + Math.cos(a - hw * 0.3) * r1, 48 + Math.sin(a - hw * 0.3) * r1);
        c.lineTo(48 + Math.cos(a + hw * 0.3) * r1, 48 + Math.sin(a + hw * 0.3) * r1); c.lineTo(48 + Math.cos(a + hw) * r0, 48 + Math.sin(a + hw) * r0); c.closePath();
        c.fillStyle = i % 2 ? '#ffb81a' : '#ffd23a'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = '#8a4e00'; c.stroke();
      }
      ellipse(c, 48, 48, 22, 22, '#ffd94a', '#8a4e00', 4);
      const b = c.createRadialGradient(41, 39, 2, 48, 48, 21); b.addColorStop(0, '#fffbd0'); b.addColorStop(0.5, '#ffd83a'); b.addColorStop(1, '#f09a00');
      c.beginPath(); c.arc(48, 48, 19.5, 0, Math.PI * 2); c.fillStyle = b; c.fill();
      c.beginPath(); c.arc(48, 48, 15.5, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = 'rgba(214,120,0,0.55)'; c.lineWidth = 3; c.stroke(); // rim hangat bawah
      ellipse(c, 40, 39, 7, 4.5, 'rgba(255,255,255,0.9)', '#fff', 0, -0.6);
      ellipse(c, 33, 46, 2.2, 2.2, 'rgba(255,255,255,0.8)', '#fff', 0);
    }),
    // Biji BaraBiji V5: telur bara dengan ekor api bergaris tepi
    'fx:seed': mk(48, 28, (c) => {
      const g = c.createLinearGradient(0, 14, 26, 14);
      g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(1, 'rgba(255,170,60,0.95)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(14, 5, 28, 3); c.lineTo(28, 25); c.quadraticCurveTo(14, 23, 0, 14); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,236,150,0.85)'; c.beginPath(); c.moveTo(8, 14); c.lineTo(26, 9); c.lineTo(26, 19); c.closePath(); c.fill();
      ellipse(c, 34, 14, 11.5, 10.5, '#ff6a1f', '#5a1606', 3);
      ellipse(c, 37.5, 15, 6, 5.5, '#ffb84a', '#fff', 0);
      ellipse(c, 30, 9.5, 4.5, 2.8, '#fff1c8', '#fff', 0, -0.5);
    }),
    // Sumpit RotanRanger: batang bambu runcing + bulu ekor hijau, garis tepi tebal
    'fx:dart': mk(56, 20, (c) => {
      poly(c, [[2, 4], [14, 9], [14, 11], [2, 16], [7, 10]], '#7fd36a', INK, 2.2);
      rrect(c, 12, 7, 30, 6, 3, '#e8c887', INK, 2.4);
      c.strokeStyle = '#a87a3a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(22, 7.5); c.lineTo(22, 12.5); c.moveTo(32, 7.5); c.lineTo(32, 12.5); c.stroke();
      poly(c, [[40, 5], [54, 10], [40, 15]], '#dfe6ea', INK, 2.4);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(15, 8.6); c.lineTo(38, 8.6); c.stroke();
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
    // ===== Stage 09-V5: tekstur efek (partikel 48×48 bisa diberi tint; bentuk lain berwarna sendiri) =====
    'fx:dust': mk(48, 48, (c) => { // gumpalan debu lembut bervolume: tiga bulatan bergradasi, tepi memudar, bayangan di bawah
      const blob = (x: number, y: number, r: number, a: number) => { const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, 1, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.65, `rgba(255,255,255,${a * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
      c.globalCompositeOperation = 'source-over';
      const sh = c.createRadialGradient(24, 32, 2, 24, 32, 18); sh.addColorStop(0, 'rgba(0,0,0,0.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(0, 0, 48, 48);
      blob(25, 28, 16, 0.85); blob(15, 26, 11, 0.85); blob(33, 25, 11, 0.85); blob(21, 20, 9, 0.9);
    }),
    'fx:spark': mk(48, 48, (c) => { // kerlip empat sudut + glow
      const g = c.createRadialGradient(24, 24, 1, 24, 24, 22); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 48, 48);
      c.fillStyle = '#fff'; c.beginPath();
      c.moveTo(24, 2); c.quadraticCurveTo(26, 22, 46, 24); c.quadraticCurveTo(26, 26, 24, 46); c.quadraticCurveTo(22, 26, 2, 24); c.quadraticCurveTo(22, 22, 24, 2); c.closePath(); c.fill();
    }),
    'fx:drop': mk(48, 48, (c) => { // tetes air, bisa di-tint
      c.beginPath(); c.moveTo(24, 5); c.bezierCurveTo(34, 20, 38, 27, 38, 31); c.arc(24, 31, 14, 0, Math.PI, false); c.bezierCurveTo(10, 27, 14, 20, 24, 5); c.closePath();
      c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.ellipse(28, 36, 8, 5, 0.3, 0, Math.PI * 2); c.fill();
      ellipse(c, 19, 28, 3.2, 6, 'rgba(255,255,255,1)', '#fff', 0, 0.3);
    }),
    'fx:petal': mk(48, 48, (c) => { // kelopak/daun kecil dengan tulang daun
      c.beginPath(); c.moveTo(6, 40); c.quadraticCurveTo(6, 8, 42, 8); c.quadraticCurveTo(42, 40, 6, 40); c.closePath();
      c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.38)'; c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 36); c.quadraticCurveTo(22, 24, 36, 13); c.stroke();
    }),
    'fx:shard': mk(48, 48, (c) => { // pecahan bersudut dengan sisi terang & gelap
      poly(c, [[8, 34], [20, 6], [41, 19], [34, 42]], '#fff', 'rgba(0,0,0,0.5)', 3);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.moveTo(20, 6); c.lineTo(41, 19); c.lineTo(34, 42); c.lineTo(24, 24); c.closePath(); c.fill();
    }),
    'fx:star': mk(48, 48, (c) => { // bintang emas bergaris tepi (tidak di-tint)
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9.5 : 21; pts.push([24 + Math.cos(a) * r, 25 + Math.sin(a) * r]); }
      poly(c, pts, '#ffc93c', '#6b3f00', 3);
      c.strokeStyle = '#fff6c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(24, 11); c.lineTo(27, 19); c.stroke();
    }),
    'fx:coin': mk(48, 48, (c) => { // koin emas dengan tunas
      ellipse(c, 24, 24, 19, 19, '#ffc93c', '#6b3f00', 3.4);
      c.strokeStyle = '#c98a00'; c.lineWidth = 2.4; c.beginPath(); c.arc(24, 24, 13, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#6b3f00'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(24, 33); c.lineTo(24, 21); c.stroke();
      c.fillStyle = '#8bd45a'; c.beginPath(); c.ellipse(19, 20, 5.5, 3, -0.6, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.ellipse(29, 18, 5.5, 3, 0.6, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = '#fff6c8'; c.lineWidth = 3; c.beginPath(); c.arc(24, 24, 15.5, Math.PI * 1.05, Math.PI * 1.4); c.stroke();
    }),
    'fx:frost': mk(48, 48, (c) => { // kristal es enam lengan, bisa di-tint
      c.translate(24, 24); c.lineCap = 'round';
      for (const [w, col] of [[7, 'rgba(0,0,0,0.4)'], [3.6, '#fff']] as const) {
        c.strokeStyle = col; c.lineWidth = w;
        for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -19); c.moveTo(0, -11); c.lineTo(-5, -16); c.moveTo(0, -11); c.lineTo(5, -16); c.stroke(); c.restore(); }
      }
    }),
    'fx:heal': mk(48, 48, (c) => { // tanda tambah hijau-biru untuk penyembuhan (EmbunMadu)
      rrect(c, 17, 5, 14, 38, 6, '#6ee7c0', '#0f4a3a', 3); rrect(c, 5, 17, 38, 14, 6, '#6ee7c0', '#0f4a3a', 3);
      rrect(c, 18.5, 18.5, 11, 11, 2, '#6ee7c0', 'rgba(0,0,0,0)', 0);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(21, 10); c.lineTo(21, 15); c.moveTo(10, 21); c.lineTo(15, 21); c.stroke();
    }),
    // Ledakan Nangka: bintang api bergerigi + inti terang, tidak di-tint
    'fx:blast': mk(128, 128, (c) => {
      const pts: [number, number][] = [];
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 36 : 60 + (i % 4) * 2; pts.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r]); }
      poly(c, pts, '#ff8a2a', '#6a1e08', 4);
      const pts2: [number, number][] = [];
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2, r = i % 2 ? 22 : 40; pts2.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r]); }
      poly(c, pts2, '#ffd24a', '#a8500a', 3);
      ellipse(c, 64, 64, 19, 19, '#fff6c8', 'rgba(0,0,0,0)', 0);
      ellipse(c, 55, 53, 8, 5, 'rgba(255,255,255,0.9)', '#fff', 0, -0.6);
    }),
    // Akar AkarJerat: sulur akar menyembul dari tanah dengan ujung runcing
    'fx:root': mk(48, 64, (c) => {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [w, col] of [[11, INK], [7, '#8a5a2a']] as const) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(24, 62); c.bezierCurveTo(10, 46, 36, 34, 22, 12); c.stroke();
      }
      c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(25, 46); c.quadraticCurveTo(38, 42, 41, 30); c.stroke();
      c.strokeStyle = '#8a5a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(25, 46); c.quadraticCurveTo(38, 42, 41, 30); c.stroke();
      ellipse(c, 22, 11, 4.5, 4.5, '#9ee06a', INK, 2.4);
      c.strokeStyle = 'rgba(255,230,170,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(24, 56); c.bezierCurveTo(14, 44, 30, 34, 19, 18); c.stroke();
      ellipse(c, 24, 61, 17, 4, 'rgba(60,35,12,0.85)', 'rgba(0,0,0,0)', 0);
    }),
    // Tebasan Luti'o: bulan sabit cahaya putih-teal (di-tint emas saat ultimate)
    'fx:slash': mk(96, 48, (c) => {
      for (const [w, col] of [[14, 'rgba(15,90,80,0.85)'], [9, '#7ff0e0'], [4, '#fff']] as const) {
        c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, 40); c.quadraticCurveTo(48, -6, 88, 40); c.stroke();
      }
    }),
    // Kabut melati: awan ungu-putih lembut berlapis
    'fx:mistpuff': mk(64, 64, (c) => {
      for (const [x, y, r, a] of [[32, 34, 26, 0.38], [20, 38, 18, 0.5], [44, 36, 18, 0.5], [30, 26, 16, 0.6], [38, 40, 14, 0.5]] as const) {
        const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a + 0.3})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    }),
    'fx:danger': mk(40, 40, (c) => {
      poly(c, [[20, 4], [37, 35], [3, 35]], '#ff5a5a', '#5a0f1a', 3);
      c.fillStyle = '#fff'; c.fillRect(18, 14, 4, 12); c.beginPath(); c.arc(20, 30, 2.4, 0, Math.PI * 2); c.fill();
    })
  };
}
