import type { EnvironmentDef } from '../data/stages';
import { cel, celE, shade, type Ctx } from './primitives';
import { bananaTree, deadTree, farTree, ol, roundTree, type Rnd } from './scenery';

/** Campur dua warna heks (t = 0 → a, 1 → b). */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const f = (s: number): number => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1)}`;
}

/** Pencahayaan per lingkungan (tampilan saja). Satu sumber untuk papan, layar judul, peta, dan thumbnail. */
export interface Lighting { sun: { x: number; y: number; r: number; core: string; glow: string } | null; moon: boolean; stars: boolean; rain: boolean; fog: boolean; ember: boolean; warmWindows: boolean }

export function lightingFor(env: EnvironmentDef): Lighting {
  const id = env.id;
  const base: Lighting = { sun: null, moon: false, stars: false, rain: false, fog: false, ember: false, warmWindows: false };
  if (id === 'malam') return { ...base, moon: true, stars: true, warmWindows: true };
  if (id === 'hujan') return { ...base, rain: true, warmWindows: true };
  if (id === 'kabut') return { ...base, fog: true, sun: { x: 0.74, y: 0.5, r: 0.7, core: '#fffaf0', glow: 'rgba(255,250,235,0.55)' }, warmWindows: true };
  if (id === 'bos') return { ...base, ember: true, sun: { x: 0.5, y: 0.78, r: 0.9, core: '#ffb08a', glow: 'rgba(255,90,60,0.55)' }, warmWindows: true };
  if (id === 'belakang') return { ...base, sun: { x: 0.14, y: 0.74, r: 1.0, core: '#fff0c0', glow: 'rgba(255,170,80,0.7)' } };
  if (id === 'tanahbasah') return { ...base, sun: { x: 0.86, y: 0.45, r: 0.6, core: '#fffbe8', glow: 'rgba(255,248,210,0.45)' } };
  return { ...base, sun: { x: 0.9, y: 0.42, r: 0.9, core: '#fff6c0', glow: 'rgba(255,238,150,0.85)' } };
}

/** Awan statis bervolume (cel-lite): dasar terang, perut berbayang. */
function cloud(c: Ctx, x: number, y: number, s: number, col: string, belly: string, u: number): void {
  for (const [dx, dy, r] of [[-0.9, 0.1, 0.55], [0, -0.1, 0.78], [0.95, 0.12, 0.58], [0.35, 0.2, 0.6], [-0.4, 0.22, 0.55]] as const) {
    celE(c, x + dx * s, y + dy * s, r * s, r * s * 0.72, col, { lw: ol(u) * 0.6, stroke: belly, shade: r * s * 0.3, light: r * s * 0.12, rim: null });
  }
}

export function paintSky(c: Ctx, W: number, H: number, horizon: number, env: EnvironmentDef, rnd: Rnd, u: number): void {
  const p = env.palette, L = lightingFor(env);
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, p.skyTop); g.addColorStop(1, p.skyBottom);
  c.fillStyle = g; c.fillRect(0, 0, W, Math.max(H, horizon));

  if (L.stars) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) { c.globalAlpha = 0.35 + rnd() * 0.65; const s = rnd() > 0.88 ? 2.4 : 1.4; c.fillRect(rnd() * W, rnd() * horizon * 0.85, s, s); }
    c.globalAlpha = 1;
  }
  if (L.moon) {
    const mx = W * 0.84, my = horizon * 0.34, mr = u * 0.36;
    const halo = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.4);
    halo.addColorStop(0, 'rgba(210,226,255,0.55)'); halo.addColorStop(1, 'rgba(210,226,255,0)');
    c.fillStyle = halo; c.fillRect(mx - mr * 3.5, my - mr * 3.5, mr * 7, mr * 7);
    celE(c, mx, my, mr, mr, '#f4f1d0', { lw: ol(u), stroke: '#8a8fb0', shade: mr * 0.18, light: mr * 0.1, rim: '#ffffff' });
    c.fillStyle = 'rgba(150,150,120,0.35)'; for (const [dx, dy, r] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.22], [-0.05, 0.4, 0.12]] as const) { c.beginPath(); c.ellipse(mx + dx * mr, my + dy * mr, r * mr, r * mr, 0, 0, Math.PI * 2); c.fill(); }
  }
  if (L.sun) {
    const sx = W * L.sun.x, sy = horizon * L.sun.y, r = u * 0.3 * L.sun.r;
    const gl = c.createRadialGradient(sx, sy, 0, sx, sy, u * 2.4 * L.sun.r);
    gl.addColorStop(0, L.sun.glow); gl.addColorStop(0.4, L.sun.glow.replace(/[\d.]+\)$/, '0.22)')); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(sx - u * 2.5 * L.sun.r, sy - u * 2.5 * L.sun.r, u * 5 * L.sun.r, u * 5 * L.sun.r);
    if (env.id !== 'kabut') { // sinar cahaya lembut menyapu ke bawah-kiri
      c.save(); c.fillStyle = 'rgba(255,244,190,0.06)';
      for (let i = 0; i < 5; i++) { const a = Math.PI * (0.58 + i * 0.07); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - 0.05) * W, sy + Math.sin(a - 0.05) * W); c.lineTo(sx + Math.cos(a + 0.05) * W, sy + Math.sin(a + 0.05) * W); c.closePath(); c.fill(); }
      c.restore();
    }
    celE(c, sx, sy, r, r, L.sun.core, { lw: 0, shade: 0, light: 0, rim: null });
  }
  // awan statis
  const bank = L.rain ? ['#6d7f92', '#566a7f'] : env.id === 'bos' ? ['#7a3a3a', '#4e2230'] : L.fog ? ['#f3f7f8', '#c4d2d8'] : L.stars ? ['#3a4d80', '#26345f'] : env.id === 'belakang' ? ['#ffe1c0', '#e7a27a'] : ['#ffffff', '#b9d6ee'];
  const n = L.rain || env.id === 'bos' ? 5 : 3;
  for (let i = 0; i < n; i++) cloud(c, ((i + 0.4 + rnd() * 0.3) / n) * W, horizon * (0.22 + rnd() * 0.3), u * (0.55 + rnd() * 0.35), bank[0]!, bank[1]!, u);
}

/** Lanskap jauh: dua punggung gunung berkabut, barisan pohon jauh, atap desa kecil. */
export function paintFarLand(c: Ctx, W: number, base: number, horizon: number, env: EnvironmentDef, rnd: Rnd, u: number): void {
  const p = env.palette, L = lightingFor(env);
  const haze = L.fog ? 0.55 : env.id === 'hujan' ? 0.35 : 0.22;
  const ridges: [string, number, number][] = [[mix(p.far, p.skyBottom, 0.55 + haze * 0.4), 1.05, 0.9], [mix(p.far, p.skyBottom, 0.3 + haze * 0.3), 0.7, 1.7]];
  for (const [col, amp, off] of ridges) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W + 6; x += 6) { const t = x / (u * 3.2) + off; c.lineTo(x, horizon - u * amp * (0.35 + 0.4 * Math.abs(Math.sin(t)) + 0.2 * Math.sin(t * 2.3))); }
    c.lineTo(W, base); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W + 6; x += 6) { const t = x / (u * 3.2) + off; c.lineTo(x, horizon - u * amp * (0.35 + 0.4 * Math.abs(Math.sin(t)) + 0.2 * Math.sin(t * 2.3)) + 2); }
    c.lineTo(W, base); c.closePath(); c.fill();
  }
  const line = mix(p.far, '#000000', 0.12);
  for (let x = -u * 0.2; x < W + u; x += u * (0.34 + rnd() * 0.22)) farTree(c, x, horizon + u * 0.12, u * (0.7 + rnd() * 0.5), mix(line, p.skyBottom, haze * 0.5));
  // atap desa jauh
  if (env.id !== 'bos') {
    const hx = W * 0.64, hy = horizon + u * 0.1, s = u * 0.5;
    cel(c, (q) => { q.rect(hx - s * 0.5, hy - s * 0.42, s, s * 0.42); }, mix('#e9d9b6', p.skyBottom, haze), { lw: ol(u) * 0.6, shade: 1.6, light: 1.1, rim: null });
    cel(c, (q) => { q.moveTo(hx - s * 0.62, hy - s * 0.4); q.lineTo(hx, hy - s * 0.86); q.lineTo(hx + s * 0.62, hy - s * 0.4); q.closePath(); }, mix('#c24a30', p.skyBottom, haze), { lw: ol(u) * 0.6, shade: 1.6, light: 1.2, rim: null });
  }
}

/** Pohon latar di belakang pagar, sesuai karakter lingkungan. Pangkal di `base`. */
export function paintBackTrees(c: Ctx, W: number, base: number, env: EnvironmentDef, rnd: Rnd, u: number): void {
  const p = env.palette, n = Math.max(3, Math.round(W / (u * 3.1)));
  for (let i = 0; i < n; i++) {
    const x = (i + 0.3 + rnd() * 0.4) * (W / n), h = u * (1.7 + rnd() * 0.9);
    const leaf = mix(p.far, '#2f7a3a', 0.35);
    if (env.bossArena) deadTree(c, x, base, h * 0.9, '#3a2a2a', u);
    else if (env.id === 'belakang') (i % 3 === 1 ? roundTree(c, x, base, h, shade(leaf, -0.04), '#6b4a2c', u) : bananaTree(c, x, base, h, '#58a844', u));
    else roundTree(c, x, base, h, shade(leaf, i % 2 ? 0.02 : -0.05), '#6b4a2c', u);
  }
}
