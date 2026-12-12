import { type Ctx, INK, celE, celR, celP, glint, zface, shade, type ZMood } from './primitives';
import type { ZombieId, ZombieVisualDef } from '../data/zombies';

/**
 * Stage 09-V3 — 12 zombie orisinal LvE, gaya cel-shading yang sama dengan tanaman V2 (cahaya kiri-atas, bayangan tegas,
 * rim light, garis tepi tebal). Semua menghadap KIRI. Titik pijak (64, 118). Satu kerangka tubuh (`base`) + wajah `zface`
 * dipakai bersama supaya proporsi dan ekspresi konsisten; yang membedakan adalah SILUET:
 *   Abdul = kaos robek berjambul · Udin = kurus jangkung berikat kepala · Budi = tameng bambu · Joko = perut raksasa berkepala kecil
 *   Siti = sanggul + pengeras suara · Roni = tiga balon + hidung badut · Dedi = helm proyek + cangkul + gundukan
 *   Agus = ketapel + kantong batu · Tono = zirah kuali/nampan · Pak RT = peci + selempang · Bang Jago = jambul + kacamata hitam
 *   Bos Kampung = jubah ungu + mahkota + tongkat berlentera.
 */
interface Build { torsoW: number; torsoH: number; headR: number; lean: number; legLen: number; armLen: number; legW: number; handR?: number }
const std: Build = { torsoW: 34, torsoH: 38, headR: 15, lean: 4, legLen: 30, armLen: 34, legW: 11 };
const R = Math.PI / 180;

/** Pose gambar zombie. 'eat' = mulut lebar saat menggigit/makan, 'hurt' = meringis saat terkena serangan. */
export type ZombiePose = 'normal' | 'dead' | 'eat' | 'hurt';
/** Tahap armor/perisai: 0 utuh · 1 retak · 2 retak parah · 3 lepas. Hanya Budi (perisai) & Tono (armor) memakainya. */
export type ArmorStage = 0 | 1 | 2 | 3;

interface Z { c: Ctx; d: ZombieVisualDef; dead: boolean; mood: ZMood; arm: ArmorStage }
interface Parts { headX: number; headY: number; headR: number; torsoTop: number; torsoX: number; torsoW: number; hipY: number; handX: number; handY: number }

const LW = { lw: 3, shade: 6, light: 3 };
const lite = (hex: string, a = 0.3): string => shade(hex, a);
const O = (lw: number, sh = 2, li = 1.2, rim: string | null = null) => ({ lw, shade: sh, light: li, rim });

/** Tubuh dasar menghadap kiri. Mengembalikan titik penting untuk aksesori. */
function base(k: Z, b: Build, o: { glow?: string; iris?: string } = {}): Parts {
  const { c, d } = k;
  const { skin, cloth } = d.palette;
  const footY = 118, hipY = footY - b.legLen, topY = hipY - b.torsoH, tx = 64 + b.lean, hr = b.handR ?? 6.4;
  const arm = (yy: number, col: string, deg: number): [number, number] => {
    c.save(); c.translate(tx - b.torsoW / 2 + 4, yy); c.rotate(deg * R);
    celR(c, -b.armLen, -4.8, b.armLen, 9.6, 4.8, col, O(2.6, 2.6, 1.6));
    celE(c, -b.armLen, 0, hr, hr * 0.96, skin, O(2.6, 2.6, 1.6, '#f4ffe0'));
    c.restore();
    const a = deg * R; return [tx - b.torsoW / 2 + 4 - b.armLen * Math.cos(a), yy + b.armLen * Math.sin(-a)];
  };
  arm(topY + 9, shade(skin, -0.12), -10); // lengan belakang
  for (const [dx, ph] of [[8, 1], [-6, -1]] as const) { // kaki + sepatu
    celR(c, 64 + dx - b.legW / 2, hipY - 2, b.legW, b.legLen + 2, 4, shade(cloth, -0.2), O(2.6, 3, 1.6));
    celE(c, 64 + dx - 3 * ph, footY - 2, b.legW * 0.8, 5, '#4a3f38', O(2.6, 2, 1.2, '#a8988a'));
  }
  // badan + keliman sobek
  celR(c, tx - b.torsoW / 2, topY, b.torsoW, b.torsoH, 9, cloth, { ...LW, rim: lite(cloth, 0.35) });
  const hemX = tx - b.torsoW / 2;
  celP(c, [[hemX + 2, topY + b.torsoH - 3], [hemX + 8, topY + b.torsoH + 7], [hemX + 14, topY + b.torsoH - 3], [hemX + 20, topY + b.torsoH + 5], [hemX + 26, topY + b.torsoH - 3]], shade(cloth, -0.08), O(2, 0, 0));
  const [handX, handY] = arm(topY + 17, skin, -8); // lengan depan
  // kepala
  const hx = tx - 4, hy = topY - b.headR + 4, hs = b.headR / 15;
  celE(c, hx + b.headR * 0.84, hy + 1, 3.6 * hs, 4.6 * hs, shade(skin, -0.05), O(2.2, 1.4, 0.8)); // telinga
  celE(c, hx, hy, b.headR, b.headR * 1.04, skin, { lw: 3.3, shade: 5, light: 3, rim: '#f4ffe0', detail: (x) => {
    glint(x, hx - b.headR * 0.4, hy - b.headR * 0.55, b.headR * 0.32, b.headR * 0.14, -0.6, 0.45);
    x.fillStyle = shade(skin, -0.17); x.beginPath(); x.ellipse(hx + b.headR * 0.55, hy - b.headR * 0.38, 3.6 * hs, 2.8 * hs, 0, 0, Math.PI * 2); x.fill(); // bercak kulit
  } });
  // jahitan di pipi
  c.save(); c.strokeStyle = shade(skin, -0.42); c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath();
  c.moveTo(hx + b.headR * 0.18, hy + b.headR * 0.45); c.lineTo(hx + b.headR * 0.5, hy + b.headR * 0.56);
  for (const t of [0.22, 0.34, 0.46]) { c.moveTo(hx + b.headR * t, hy + b.headR * (0.34 + t * 0.1)); c.lineTo(hx + b.headR * (t + 0.02), hy + b.headR * (0.66 + t * 0.1)); }
  c.stroke(); c.restore();
  zface(c, hx - 1.4, hy - 1, hs * 0.96, k.mood, { iris: o.iris, glow: o.glow });
  return { headX: hx, headY: hy, headR: b.headR, torsoTop: topY, torsoX: tx, torsoW: b.torsoW, hipY, handX, handY };
}

/** Retakan bergerigi yang makin banyak seiring tahap kerusakan. */
function cracks(c: Ctx, cx: number, cy: number, r: number, level: ArmorStage): void {
  if (level < 1 || level > 2) return;
  c.save(); c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
  const lines = level === 1 ? 2 : 4;
  for (let i = 0; i < lines; i++) {
    const a = (i / lines) * Math.PI * 2 + 0.7, seg = 4;
    c.lineWidth = level === 1 ? 2.2 : 2.8; c.beginPath(); c.moveTo(cx, cy);
    for (let n = 1; n <= seg; n++) { const dd = (r * n) / seg, j = (n % 2 ? 1 : -1) * r * 0.12; c.lineTo(cx + Math.cos(a) * dd + Math.cos(a + 1.57) * j, cy + Math.sin(a) * dd + Math.sin(a + 1.57) * j); }
    c.stroke();
  }
  if (level === 2) { // serpihan yang hampir copot
    celP(c, [[cx + r * 0.2, cy - r * 0.55], [cx + r * 0.55, cy - r * 0.35], [cx + r * 0.3, cy - r * 0.1]], 'rgba(22,36,42,0.55)', O(1.6, 0, 0));
    celP(c, [[cx - r * 0.6, cy + r * 0.2], [cx - r * 0.3, cy + r * 0.55], [cx - r * 0.7, cy + r * 0.6]], 'rgba(22,36,42,0.55)', O(1.6, 0, 0));
  }
  c.restore();
}

/** Rambut berduri/jambul dari beberapa segitiga. */
function spikes(c: Ctx, cx: number, cy: number, n: number, w: number, h: number, col: string, lw = 2.4): void {
  for (let i = 0; i < n; i++) {
    const x = cx + (i - (n - 1) / 2) * w * 0.82, tall = h * (1 - Math.abs(i - (n - 1) / 2) * 0.14);
    celP(c, [[x - w / 2, cy], [x - w * 0.12 - (i % 2) * 2, cy - tall], [x + w / 2, cy]], col, O(lw, 2.4, 1.4));
  }
}

type Drawer = (k: Z) => void;

const drawers: Record<ZombieId, Drawer> = {
  /* Abdul: zombie dasar — kaos biru robek berkantong, jambul acak, gigi ompong. */
  abdul(k) {
    const { c, d } = k;
    const p = base(k, std);
    celP(c, [[p.torsoX - 17, p.torsoTop + 2], [p.torsoX - 3, p.torsoTop + 2], [p.torsoX - 10, p.torsoTop + 13]], shade(d.palette.skin, -0.05), O(2, 1.6, 0.8)); // leher bolong robek
    celR(c, p.torsoX + 2, p.torsoTop + 17, 13, 12, 3, d.palette.accent, O(2.2, 2, 1.2, '#fff4c0')); // kantong
    c.strokeStyle = shade(d.palette.cloth, -0.3); c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.torsoX - 14, p.torsoTop + 12); c.lineTo(p.torsoX - 4, p.torsoTop + 12); c.moveTo(p.torsoX - 14, p.torsoTop + 21); c.lineTo(p.torsoX - 8, p.torsoTop + 21); c.stroke();
    spikes(c, p.headX + 1, p.headY - p.headR * 0.78, 3, 9, 12, '#4a3a2c');
  },
  /* Udin: pelari kurus jangkung — ikat kepala merah berekor, sepatu besar putih, gelang tangan. */
  udin(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 26, torsoH: 34, headR: 13, lean: -10, legLen: 36, armLen: 36, legW: 9 });
    for (const x of [44, 80]) celE(c, x, 115.5, 12, 5.6, '#ffffff', O(2.6, 3, 1.4, '#cfe8ff'));
    for (const x of [40, 76]) { c.strokeStyle = d.palette.accent; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, 113); c.lineTo(x + 10, 113); c.stroke(); }
    spikes(c, p.headX + 2, p.headY - p.headR * 0.98, 2, 6, 7, '#3a2c22', 2);
    celR(c, p.headX - p.headR * 1.02, p.headY - p.headR * 0.98, p.headR * 2.04, 5, 2.5, d.palette.accent, O(2.4, 2, 1.4, '#fff9c4')); // ikat kepala
    celP(c, [[p.headX + p.headR * 0.95, p.headY - p.headR * 0.9], [p.headX + p.headR * 2.5, p.headY - p.headR * 1.25], [p.headX + p.headR * 1.9, p.headY - p.headR * 0.6], [p.headX + p.headR * 2.7, p.headY - p.headR * 0.2], [p.headX + p.headR * 0.95, p.headY - p.headR * 0.5]], d.palette.accent, O(2.2, 2, 1));
    celR(c, p.handX - 4, p.handY - 11, 9, 5.4, 2, d.palette.accent, O(1.8, 1, 1)); // gelang
  },
  /* Budi: pembawa perisai — tameng anyaman bambu bundar besar bertepi rotan; bandana di kepala. */
  budi(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 38 });
    celR(c, p.headX - p.headR * 1.02, p.headY - p.headR * 0.98, p.headR * 2.04, 5, 2.4, '#d9552f', O(2.2, 1.6, 1, '#ffb59a'));
    celP(c, [[p.headX + p.headR * 0.95, p.headY - p.headR * 0.9], [p.headX + p.headR * 1.9, p.headY - p.headR * 0.6], [p.headX + p.headR * 1.2, p.headY - p.headR * 0.35]], '#d9552f', O(2, 1.4, 0.8));
    if (k.arm >= 3) return; // perisai sudah lepas
    const sx = 34, sy = p.torsoTop + 28;
    celE(c, sx, sy, 17, 30, d.palette.accent, { lw: 3.6, shade: 7, light: 3.6, rim: '#fff0c0', detail: (x) => { // anyaman silang
      x.lineWidth = 1.7; x.strokeStyle = shade(d.palette.accent, -0.34);
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(sx + i * 5.2, sy - 32); x.lineTo(sx + i * 5.2, sy + 32); x.stroke(); }
      x.strokeStyle = shade(d.palette.accent, 0.2);
      for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(sx - 20, sy + i * 6); x.lineTo(sx + 20, sy + i * 6 + 2); x.stroke(); }
      glint(x, sx - 7, sy - 17, 5, 9, -0.35, 0.4);
    } });
    c.save(); c.strokeStyle = '#6b4a1c'; c.lineWidth = 3; c.beginPath(); c.ellipse(sx, sy, 15.4, 28, 0, 0, Math.PI * 2); c.stroke(); c.restore(); // lingkar rotan
    celE(c, sx, sy, 5.6, 5.6, shade(d.palette.accent, -0.3), O(2.2, 2, 1.4, '#fff0c0'));
    cracks(c, sx, sy, 28, k.arm);
  },
  /* Joko: raksasa — perut bulat besar, kepala kecil, kepalan besar, bretel. */
  joko(k) {
    const { c, d } = k;
    const p = base(k, { torsoW: 52, torsoH: 48, headR: 12, lean: 6, legLen: 24, armLen: 38, legW: 16, handR: 9.4 });
    celE(c, p.torsoX - 2, p.torsoTop + 31, 26, 22, shade(d.palette.cloth, 0.08), { lw: 3.2, shade: 6, light: 3.4, rim: lite(d.palette.cloth, 0.4) }); // perut
    c.strokeStyle = d.palette.accent; c.lineWidth = 5; c.lineCap = 'round'; // bretel
    for (const dx of [-14, 12]) { c.beginPath(); c.moveTo(p.torsoX + dx, p.torsoTop + 1); c.lineTo(p.torsoX + dx * 0.9, p.torsoTop + 30); c.stroke(); }
    for (const dx of [-14, 11]) celE(c, p.torsoX + dx, p.torsoTop + 33, 3.4, 3.4, d.palette.accent, O(1.8, 1.2, 1));
    celE(c, p.torsoX - 4, p.torsoTop + 36, 2.6, 2, shade(d.palette.skin, -0.3), O(1.4, 0, 0)); // pusar
    celR(c, p.torsoX - 26, p.torsoTop - 2, 18, 9, 4, shade(d.palette.cloth, -0.05), O(2.4, 2, 1.4)); // bahu besar
    spikes(c, p.headX + 2, p.headY - p.headR * 0.8, 2, 6, 5, '#2e2018', 2);
  },
  /* Siti: pendukung — sanggul besar berpita, gaun mengembang, pengeras suara. */
  siti(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 32 });
    celP(c, [[p.torsoX - 18, p.torsoTop + 36], [p.torsoX + 18, p.torsoTop + 36], [p.torsoX + 25, p.hipY + 12], [p.torsoX - 25, p.hipY + 12]], d.palette.cloth, { lw: 3, shade: 5, light: 3, rim: lite(d.palette.cloth, 0.35) }); // rok mengembang
    c.strokeStyle = shade(d.palette.cloth, -0.25); c.lineWidth = 1.6; for (const dx of [-14, -4, 6, 16]) { c.beginPath(); c.moveTo(p.torsoX + dx * 0.7, p.torsoTop + 38); c.lineTo(p.torsoX + dx * 1.2, p.hipY + 10); c.stroke(); }
    celE(c, p.headX + 2, p.headY - p.headR * 1.15, 9, 8, '#3b2430', O(2.8, 3, 1.8, '#8a5a72')); // sanggul
    celE(c, p.headX, p.headY - p.headR * 0.86, p.headR * 1.02, p.headR * 0.36, '#3b2430', { lw: 0, shade: 0, light: 0, rim: null }); // poni
    for (const dd of [-1, 1]) celP(c, [[p.headX + 2, p.headY - p.headR * 1.5], [p.headX + 2 + dd * 11, p.headY - p.headR * 1.85], [p.headX + 2 + dd * 11, p.headY - p.headR * 1.1]], d.palette.accent, O(2.2, 1.6, 1)); // pita
    celE(c, p.headX + 2, p.headY - p.headR * 1.5, 3, 3, shade(d.palette.accent, -0.2), O(1.8, 0, 0));
    const mx = p.handX, my = p.handY; // pengeras suara di tangan depan
    celP(c, [[mx + 2, my - 3], [mx - 22, my - 12], [mx - 22, my + 10], [mx + 2, my + 4]], d.palette.accent, O(2.8, 4, 2.4, '#fff3b0'));
    celR(c, mx + 1, my - 5, 11, 11, 3, '#444a52', O(2.4, 2.4, 1.4, '#9aa3ad'));
    c.strokeStyle = d.palette.accent; c.lineWidth = 2.2; c.lineCap = 'round';
    for (const q of [0, 1]) { c.beginPath(); c.arc(mx - 22, my - 1, 7 + q * 6, 150 * R, 210 * R); c.stroke(); }
  },
  /* Roni: pengalih perhatian — tiga balon di tangan, baju belang, hidung badut, jambul kuning. */
  roni(k) {
    const { c, d } = k;
    const p = base(k, std);
    c.save(); c.beginPath(); c.roundRect(p.torsoX - p.torsoW / 2, p.torsoTop, p.torsoW, 38, 9); c.clip(); // belang pada baju
    c.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 4; i++) c.fillRect(p.torsoX - 19, p.torsoTop + 4 + i * 9, 40, 4);
    c.restore();
    spikes(c, p.headX + 1, p.headY - p.headR * 0.78, 5, 6.4, 15, '#ffd24a', 2.2);
    celE(c, p.headX - p.headR * 0.62, p.headY + 3.5, 3.7, 3.7, d.palette.accent, O(1.8, 1.4, 1, '#ffd0d0')); // hidung badut
    const hx = p.handX, hy = p.handY;
    c.strokeStyle = INK; c.lineWidth = 1.5; c.lineCap = 'round';
    const balloons: [number, number, number, string][] = [[hx - 12, hy - 42, 11, d.palette.accent], [hx + 7, hy - 50, 10.4, '#ffd24a'], [hx - 28, hy - 31, 9.6, '#6ec6ff']];
    for (const [bx, by] of balloons) { c.beginPath(); c.moveTo(hx, hy - 3); c.quadraticCurveTo((hx + bx) / 2 + 3, (hy + by) / 2 + 6, bx, by + 12); c.stroke(); }
    for (const [bx, by, br, col] of balloons) {
      celE(c, bx, by, br, br * 1.22, col, { lw: 2.6, shade: 3.4, light: 2.2, rim: '#ffffff', detail: (x) => glint(x, bx - br * 0.35, by - br * 0.5, br * 0.22, br * 0.38, -0.4, 0.8) });
      celP(c, [[bx - 2.4, by + br * 1.2], [bx + 2.4, by + br * 1.2], [bx, by + br * 1.2 + 3.6]], col, O(1.6, 0, 0));
    }
  },
  /* Dedi: penggali — helm proyek kuning berlampu, cangkul, lutut berpelindung, gundukan tanah di kaki. */
  dedi(k) {
    const { c, d } = k;
    celE(c, 64, 114, 40, 11, '#6b4426', O(2.8, 4, 2.4, '#c9955f')); // gundukan tanah di belakang kaki
    celE(c, 44, 109, 8, 5, '#7c5230', O(2, 1.6, 1)); celE(c, 86, 110, 9, 5, '#7c5230', O(2, 1.6, 1));
    const p = base(k, { ...std, legLen: 22, torsoH: 34 });
    for (const dx of [8, -6]) celE(c, 64 + dx, 105, 6.4, 5.4, '#3f4752', O(2.2, 2, 1.2, '#9aa3ad')); // pelindung lutut
    c.save(); c.translate(p.handX + 4, p.handY + 4); c.rotate(-24 * R); // cangkul bersandar ke tangan depan
    celR(c, -2.8, -58, 5.6, 76, 2.4, '#9a7342', O(2.6, 2.4, 1.4, '#e3c590'));
    celP(c, [[-13, -62], [-2, -64], [-1, -46], [-13, -50]], '#a9b2bc', O(2.8, 3, 1.6, '#ffffff')); // mata cangkul (tegak lurus tangkai)
    c.restore();
    c.save(); c.globalAlpha = 0.35; c.fillStyle = d.palette.accent; c.beginPath(); c.moveTo(p.headX - p.headR * 0.95, p.headY - p.headR * 1.35); c.lineTo(p.headX - p.headR * 2.6, p.headY - p.headR * 1.9); c.lineTo(p.headX - p.headR * 2.6, p.headY - p.headR * 0.6); c.closePath(); c.fill(); c.restore();
    celE(c, p.headX, p.headY - p.headR * 1.22, p.headR * 1.08, p.headR * 0.58, d.palette.cloth, { lw: 3, shade: 4, light: 2.6, rim: '#fff0b0' }); // helm proyek
    celR(c, p.headX - p.headR * 1.3, p.headY - p.headR * 0.86, p.headR * 2.6, 4.6, 2.2, shade(d.palette.cloth, -0.16), O(2.4, 1.6, 1));
    celE(c, p.headX - p.headR * 0.78, p.headY - p.headR * 1.35, 4.2, 4.2, d.palette.accent, O(2, 1.4, 1, '#ffffff')); // lampu
  },
  /* Agus: jarak jauh — kurus, topi pet, ketapel, kantong batu di pinggang. */
  agus(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 28, torsoH: 36, legLen: 34 });
    celR(c, p.torsoX - 14, p.hipY - 7, 28, 5, 2, '#5a3a22', O(2, 1.4, 1)); // sabuk
    celE(c, p.torsoX + 13, p.hipY - 1, 8.6, 10, d.palette.accent, O(2.6, 3, 1.6, '#f0d9b4')); // kantong batu
    for (const [dx, dy] of [[10, -9], [15, -8]] as const) celE(c, p.torsoX + dx, p.hipY + dy, 3.4, 3, '#9b9b9b', O(1.6, 1, 0.8));
    c.save(); c.translate(p.handX - 1, p.handY); c.lineCap = 'round'; // ketapel: cabang Y + karet
    c.strokeStyle = INK; c.lineWidth = 7.4; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -2); c.moveTo(0, -2); c.lineTo(-9, -18); c.moveTo(0, -2); c.lineTo(9, -18); c.stroke();
    c.strokeStyle = '#8a5a2e'; c.lineWidth = 4.2; c.stroke();
    c.strokeStyle = '#d9c9a0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9, -18); c.lineTo(4, -4); c.lineTo(9, -18); c.stroke();
    celE(c, 4, -4, 3.8, 3.2, '#9b9b9b', O(1.8, 1.2, 1, '#e8e8e8'));
    c.restore();
    celE(c, p.headX + 1, p.headY - p.headR * 1.22, p.headR * 1.05, p.headR * 0.58, d.palette.cloth, { lw: 3, shade: 4, light: 2.4, rim: lite(d.palette.cloth, 0.4) }); // topi pet
    celP(c, [[p.headX - p.headR * 1.0, p.headY - p.headR * 0.98], [p.headX - p.headR * 1.9, p.headY - p.headR * 0.9], [p.headX - p.headR * 1.8, p.headY - p.headR * 0.72], [p.headX - p.headR * 0.7, p.headY - p.headR * 0.74]], shade(d.palette.cloth, -0.14), O(2.4, 1.4, 0.8));
    celE(c, p.headX + 1, p.headY - p.headR * 1.7, 2.6, 2.6, d.palette.accent, O(1.6, 0, 0));
  },
  /* Tono: berlapis armor — topi kuali berkuping gagang, zirah dari nampan, tutup panci, dan pelat. */
  tono(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 42, headR: 14 });
    if (k.arm >= 3) { // tanpa armor: hanya kaus sobek
      celP(c, [[p.torsoX - 16, p.torsoTop + 20], [p.torsoX - 10, p.torsoTop + 29], [p.torsoX - 3, p.torsoTop + 21], [p.torsoX + 4, p.torsoTop + 30], [p.torsoX + 12, p.torsoTop + 20]], shade(d.palette.cloth, 0.1), O(2, 0, 0));
      spikes(c, p.headX + 1, p.headY - p.headR * 0.8, 3, 6, 7, '#3a2c22', 2);
      return;
    }
    celR(c, p.headX - p.headR * 1.1 - 6, p.headY - p.headR * 1.08, 7, 4.4, 2, '#3b3f46', O(2.2, 1.4, 1)); // gagang kuali (kiri-kanan)
    celR(c, p.headX + p.headR * 1.1 - 1, p.headY - p.headR * 1.08, 7, 4.4, 2, '#3b3f46', O(2.2, 1.4, 1));
    celE(c, p.headX, p.headY - p.headR * 1.25, p.headR * 1.1, p.headR * 0.58, d.palette.cloth, { lw: 3.2, shade: 5, light: 3, rim: '#f3f6fa', detail: (x) => glint(x, p.headX - p.headR * 0.4, p.headY - p.headR * 1.6, p.headR * 0.36, p.headR * 0.12, -0.5, 0.6) });
    celR(c, p.headX - p.headR * 1.14, p.headY - p.headR * 0.9, p.headR * 2.28, 4.4, 2, shade(d.palette.cloth, -0.18), O(2.2, 1.4, 1));
    celE(c, p.headX, p.headY - p.headR * 1.85, 3.2, 2.6, d.palette.accent, O(1.8, 1, 0.8, '#ffffff')); // gagang tutup di puncak
    cracks(c, p.headX, p.headY - p.headR * 1.25, 14, k.arm);
    celR(c, p.torsoX - 24, p.torsoTop + 5, 48, 20, 6, d.palette.accent, { lw: 3.2, shade: 5, light: 3, rim: '#ffffff' }); // nampan dada
    celR(c, p.torsoX - 20, p.torsoTop + 23, 40, 19, 5, d.palette.cloth, { lw: 3, shade: 5, light: 3, rim: '#e9eef3' }); // pelat perut
    for (const x of [-12, 0, 12]) celE(c, p.torsoX + x, p.torsoTop + 15, 2.6, 2.6, '#8e969f', O(1.4, 0.8, 0.6));
    celE(c, p.torsoX - 24, p.torsoTop + 8, 10, 8, d.palette.accent, O(2.8, 3, 2, '#ffffff')); // bahu = tutup panci
    celE(c, p.torsoX - 24, p.torsoTop + 8, 2.8, 2.4, shade(d.palette.cloth, -0.3), O(1.4, 0, 0));
    cracks(c, p.torsoX, p.torsoTop + 15, 22, k.arm);
    if (k.arm === 2) cracks(c, p.torsoX, p.torsoTop + 32, 16, 1);
  },
  /* Pak RT: kapten — peci hitam berlencana, kumis tebal, selempang jabatan, peluit. */
  pakrt(k) {
    const { c, d } = k;
    const p = base(k, { ...std, torsoW: 40, torsoH: 42, headR: 15 });
    celP(c, [[p.headX - 12, p.headY + 6], [p.headX - 2, p.headY + 3.4], [p.headX + 8, p.headY + 6], [p.headX + 1, p.headY + 9], [p.headX - 6, p.headY + 9.6]], '#2a1c14', O(1.8, 1.6, 0.8)); // kumis
    celP(c, [[p.torsoX - 20, p.torsoTop + 5], [p.torsoX - 10, p.torsoTop + 5], [p.torsoX + 20, p.torsoTop + 40], [p.torsoX + 8, p.torsoTop + 42]], d.palette.accent, O(2.8, 4, 2.4, '#fff3b0')); // selempang
    celE(c, p.torsoX, p.torsoTop + 20, 7.4, 7.4, '#fff3b0', O(2.2, 2, 1.4, '#ffffff'));
    c.fillStyle = INK; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('RT', p.torsoX, p.torsoTop + 23.5);
    celE(c, p.torsoX - 10, p.torsoTop + 28, 3.6, 3, '#c7ced6', O(1.6, 1, 0.8)); // peluit
    celR(c, p.headX - p.headR * 0.96, p.headY - p.headR * 1.6, p.headR * 1.92, p.headR * 0.9, 5, '#1d1d22', O(3, 4, 2.4, '#8a8a96')); // peci
    celE(c, p.headX - 1, p.headY - p.headR * 1.15, 3.6, 3.6, d.palette.accent, O(1.8, 1.2, 1, '#fff6c0'));
  },
  /* Bang Jago: elite — jambul merah, kacamata hitam, bahu lebar bersinglet, gelang berduri, tato. */
  bangjago(k) {
    const { c, d } = k;
    const p = base(k, { torsoW: 50, torsoH: 44, headR: 14, lean: 8, legLen: 26, armLen: 40, legW: 15, handR: 8 });
    for (let i = 0; i < 5; i++) celP(c, [[p.headX - 9 + i * 5, p.headY - 12], [p.headX - 6 + i * 5, p.headY - 30 + Math.abs(i - 2) * 3], [p.headX - 2 + i * 5, p.headY - 12]], d.palette.cloth, O(2.4, 2.4, 1.4));
    celP(c, [[p.torsoX - 20, p.torsoTop + 6], [p.torsoX - 8, p.torsoTop + 6], [p.torsoX, p.torsoTop + 18], [p.torsoX + 8, p.torsoTop + 6], [p.torsoX + 20, p.torsoTop + 6], [p.torsoX + 18, p.torsoTop + 44], [p.torsoX - 18, p.torsoTop + 44]], '#f1f1f1', O(2.6, 5, 2.4, '#ffffff')); // singlet
    celR(c, p.torsoX - 24, p.torsoTop + 6, 48, 7, 3.5, d.palette.accent, O(2.2, 2, 1.4, '#fff3b0')); // pita bahu
    c.strokeStyle = shade(d.palette.skin, -0.34); c.lineWidth = 2; c.beginPath(); c.arc(p.torsoX + 10, p.torsoTop + 30, 7, 200 * R, 340 * R); c.stroke(); // tato
    celR(c, p.handX + 1, p.handY - 12, 11, 7, 2, '#2a2d33', O(2.2, 1.6, 1, '#9aa3ad')); // gelang berduri
    for (const dx of [3, 7, 11]) celP(c, [[p.handX + dx - 2, p.handY - 12], [p.handX + dx, p.handY - 17], [p.handX + dx + 2, p.handY - 12]], '#c7ced6', O(1.4, 0, 0));
    const gy = k.dead ? p.headY - p.headR * 0.78 : p.headY - 1.5; // kacamata hitam (di dahi bila KO)
    celR(c, p.headX - 17, gy - 5, 32, 10, 4.5, '#15171c', O(2.6, 2, 1.4, '#7fe9dc'));
    c.strokeStyle = '#8fe7ff'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.headX - 12, gy - 2.4); c.lineTo(p.headX - 8, gy + 1.6); c.moveTo(p.headX + 1, gy - 2.4); c.lineTo(p.headX + 5, gy + 1.6); c.stroke();
    if (k.mood === 'hurt') { c.strokeStyle = '#e8f6ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(p.headX - 4, gy - 5); c.lineTo(p.headX - 1, gy); c.lineTo(p.headX - 5, gy + 5); c.stroke(); } // lensa retak
  },
  /* Bos Kampung: bos — jubah ungu berlis emas, mahkota, mata merah menyala, bahu emas, tongkat berlentera. */
  boskampung(k) {
    const { c, d } = k;
    celP(c, [[42, 36], [90, 36], [114, 114], [24, 114]], d.palette.cloth, { lw: 3.6, shade: 8, light: 4, rim: lite(d.palette.cloth, 0.4) }); // jubah di belakang
    c.strokeStyle = d.palette.accent; c.lineWidth = 3; c.beginPath(); c.moveTo(24, 114); c.lineTo(114, 114); c.stroke();
    const p = base(k, { torsoW: 46, torsoH: 46, headR: 16.5, lean: 4, legLen: 24, armLen: 40, legW: 14, handR: 7.4 }, { iris: '#7a1414', glow: '#ff3b3b' });
    celR(c, p.torsoX - 27, p.torsoTop + 3, 16, 10, 5, d.palette.accent, O(2.6, 3, 2, '#fff6c0')); // bahu emas
    celR(c, p.torsoX + 12, p.torsoTop + 3, 15, 10, 5, d.palette.accent, O(2.6, 3, 2, '#fff6c0'));
    celE(c, p.torsoX, p.torsoTop + 24, 9, 9, d.palette.accent, { lw: 2.6, shade: 3, light: 2, rim: '#fff6c0', detail: (x) => glint(x, p.torsoX - 2.5, p.torsoTop + 21, 2.6, 2, -0.5, 0.9) }); // permata sabuk
    celE(c, p.torsoX, p.torsoTop + 24, 3.4, 3.4, '#ff3b5a', O(1.4, 0, 0));
    celP(c, [[p.headX - 16, p.headY - 12], [p.headX - 15, p.headY - 31], [p.headX - 7, p.headY - 21], [p.headX, p.headY - 36], [p.headX + 7, p.headY - 21], [p.headX + 15, p.headY - 31], [p.headX + 16, p.headY - 12]], d.palette.accent, O(3, 4, 2.6, '#fff6c0')); // mahkota
    celE(c, p.headX, p.headY - 18, 3.2, 3.2, '#ff3b5a', O(1.6, 1, 0.8, '#ffd0d8'));
    c.save(); c.translate(p.handX + 2, p.handY + 2); c.rotate(-8 * R); // tongkat berlentera
    celR(c, -4, -78, 8, 98, 4, '#b08a4a', { lw: 3.2, shade: 3, light: 2, rim: '#f1d9a0', detail: (x) => { x.strokeStyle = '#6d5224'; x.lineWidth = 1.6; for (const yy of [-56, -34, -12]) { x.beginPath(); x.moveTo(-5, yy); x.lineTo(5, yy); x.stroke(); } } });
    celE(c, 0, -86, 10, 11.6, '#e0453a', { lw: 3, shade: 4, light: 2.4, rim: '#ffd0a0', detail: (x) => glint(x, -3, -90, 2.8, 4.4, -0.4, 0.8) });
    celR(c, -7, -99, 14, 4.4, 2, d.palette.accent, O(2, 1.2, 0.8));
    c.restore();
  }
};

/** Warna kusam KO: abu-hijau dilapisi pada gambar yang sudah jadi (hanya piksel terisi). */
function dull(c: Ctx): void {
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(110,128,104,0.38)'; c.fillRect(-96, -96, 320, 320); c.restore();
}

export function drawZombie(c: Ctx, d: ZombieVisualDef, pose: ZombiePose | boolean = 'normal', arm: ArmorStage = 0): void {
  const p: ZombiePose = pose === true ? 'dead' : pose === false ? 'normal' : pose;
  const angry = d.id === 'joko' || d.id === 'pakrt' || d.id === 'bangjago' || d.id === 'boskampung';
  const mood: ZMood = p === 'dead' ? 'dead' : p === 'eat' ? 'eat' : p === 'hurt' ? 'hurt' : angry ? 'angry' : 'groan';
  const dead = p === 'dead';
  const k: Z = { c, d, dead, mood, arm: dead ? 3 : arm };
  if (dead) { // roboh ke belakang: condong ke kanan + warna kusam
    c.save(); c.translate(64, 118); c.transform(1, 0, -0.13, 0.94, 0, 0); c.translate(-64, -118);
    drawers[d.id](k);
    c.restore(); dull(c);
    return;
  }
  drawers[d.id](k);
}

/** Pecahan armor/perisai terpisah (untuk efek lepas). Hanya untuk zombie berarmor. */
export function drawArmorPart(c: Ctx, d: ZombieVisualDef): void {
  if (d.id === 'budi') {
    celE(c, 64, 66, 26, 42, d.palette.accent, { lw: 3.8, shade: 8, light: 4, rim: '#fff0c0', detail: (x) => {
      x.lineWidth = 2; x.strokeStyle = shade(d.palette.accent, -0.34);
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(64 + i * 8, 22); x.lineTo(64 + i * 8, 110); x.stroke(); }
      x.strokeStyle = shade(d.palette.accent, 0.2);
      for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(36, 66 + i * 7); x.lineTo(92, 66 + i * 7 + 3); x.stroke(); }
    } });
    c.save(); c.strokeStyle = '#6b4a1c'; c.lineWidth = 4; c.beginPath(); c.ellipse(64, 66, 23, 39, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    celE(c, 64, 66, 7.6, 7.6, shade(d.palette.accent, -0.3), O(2.4, 2, 1.4, '#fff0c0'));
    cracks(c, 64, 66, 40, 2);
  } else if (d.id === 'tono') {
    celE(c, 64, 42, 26, 20, d.palette.cloth, { lw: 3.6, shade: 6, light: 3.4, rim: '#f3f6fa' }); // kuali
    celR(c, 36, 50, 56, 5, 2, shade(d.palette.cloth, -0.18), O(2.4, 1.4, 1));
    celR(c, 40, 62, 48, 34, 7, d.palette.accent, { lw: 3.6, shade: 6, light: 3.4, rim: '#ffffff' }); // nampan zirah
    for (const x of [-14, 0, 14]) celE(c, 64 + x, 79, 3, 3, '#8e969f', O(1.4, 0.8, 0.6));
    cracks(c, 64, 78, 32, 2);
  }
}
