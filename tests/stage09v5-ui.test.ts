import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_BODY, ICON_NAMES, icon, iconSvg, starRow } from '../src/app/ui/icons';
import { openDialog } from '../src/app/ui/dialog';
import { PlantCard } from '../src/app/ui/PlantCard';
import { PLANTS } from '../src/game/data/plants';
import { BURST_POOL, FX_SHAPE_SLOTS, MAX_ACTIVE_PARTICLES, PARTICLE_BUDGET, totalParticleBudget } from '../src/game/systems/motion';
import { FxPool } from '../src/game/systems/fxPool';
import { FxShapes } from '../src/game/views/FxShapes';
import { renderGameFxTextures } from '../src/game/art/gameFx';

/* ===== util kontras (WCAG) dari token ===== */
const tokensCss = readFileSync('src/styles/tokens.css', 'utf8');
const tok = (n: string): string => { const m = tokensCss.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`)); if (!m) throw new Error(`token ${n} tidak ada`); return m[1]!; };
const lum = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

/* Canvas 2D palsu (jsdom tidak punya) untuk sprite kartu & tekstur */
const realGet = HTMLCanvasElement.prototype.getContext;
  beforeAll(() => {
  const grad = { addColorStop: () => undefined };
  const ctx = new Proxy({}, { get: (t: Record<string, unknown>, k: string) => (k in t ? t[k] : k.startsWith('create') ? () => grad : () => undefined), set: (t: Record<string, unknown>, k: string, v) => { t[k] = v; return true; } });
  (HTMLCanvasElement.prototype as unknown as { getContext: () => unknown }).getContext = () => ctx;
});
afterAll(() => { HTMLCanvasElement.prototype.getContext = realGet; });

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

describe('Stage 09-V5: set ikon', () => {
  it('semua ikon punya isi SVG, nama unik, dan tidak memuat URL eksternal selain xmlns W3C', () => {
    expect(ICON_NAMES.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);
    for (const n of ICON_NAMES) {
      expect(ICON_BODY[n].length, n).toBeGreaterThan(40);
      const svg = iconSvg(n);
      expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 48 48"/);
      for (const m of svg.matchAll(/https?:\/\/[^\s"']+/g)) expect(m[0], n).toBe('http://www.w3.org/2000/svg');
      expect(svg, n).not.toMatch(/NaN|undefined/);
    }
  });
  it('ikon dekoratif: aria-hidden, tanpa teks (nama aksesibel tidak berubah)', () => {
    for (const n of ICON_NAMES) { const el = icon(n); expect(el.getAttribute('aria-hidden')).toBe('true'); expect(el.textContent).toBe(''); expect(el.querySelector('svg')).not.toBeNull(); }
  });
  it('starRow(n): selalu 3 bintang, n menyala, sisanya redup', () => {
    for (const n of [0, 1, 2, 3]) { const r = starRow(n); expect(r.querySelectorAll('svg').length).toBe(3); expect(r.querySelectorAll('.is-on').length).toBe(n); expect(r.querySelectorAll('.is-off').length).toBe(3 - n); expect(r.getAttribute('aria-hidden')).toBe('true'); }
  });
  it('dialog: ikon kepala dan ikon aksi ada tetapi tidak mengubah teks tombol/judul', () => {
    const d = openDialog({ title: 'Kebun Aman!', icon: 'trophy', body: 'isi', actions: [{ label: 'Ulangi', icon: 'retry', kind: 'primary' }, { label: 'Menu', icon: 'home', kind: 'ghost' }] });
    expect(d.root.querySelector('.dialog__head .ico--trophy')).not.toBeNull();
    const btns = Array.from(d.root.querySelectorAll('.dialog__actions .btn'));
    expect(btns.map((b) => b.textContent)).toEqual(['Ulangi', 'Menu']);
    expect(btns.every((b) => b.querySelector('.ico') !== null)).toBe(true);
    expect(d.root.querySelector('.dialog__title')!.textContent).toBe('Kebun Aman!');
    d.close();
  });
  it('kartu tanaman: harga tampil dengan ikon Sun; teks kartu tetap angka saja dan label aksesibel ikut harga baru', () => {
    const def = PLANTS[1]!;
    const c = new PlantCard(def, 0, () => undefined);
    expect(c.el.querySelector('.card__cost .ico--sun')).not.toBeNull();
    expect(c.el.querySelector('.card__cost')!.textContent).toBe(String(def.provisionalCost));
    c.setCost(75);
    expect(c.el.querySelector('.card__cost')!.textContent).toBe('75');
    expect(c.el.querySelector('.card__cost .ico--sun')).not.toBeNull();
    expect(c.el.getAttribute('aria-label')).toContain('75 Sun');
    c.destroy();
  });
  it('tidak ada lagi karakter bintang/kunci teks atau emoji di layar (diganti ikon)', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    for (const f of walk('src/app/screens')) { const t = readFileSync(f, 'utf8'); expect(t, f).not.toContain('🔒'); expect(t, f).not.toContain("'★'.repeat"); }
  });
});

describe('Stage 09-V5: kontras palet UI (≥ 4.5:1)', () => {
  const pairs: [string, string][] = [
    ['c-paper-ink', 'c-paper'], ['c-paper-ink', 'c-paper-2'], ['c-paper-ink', 'c-paper-3'],
    ['c-paper-dim', 'c-paper'], ['c-paper-dim', 'c-paper-2'], ['c-paper-dim', 'c-paper-3'],
    ['c-paper-gold', 'c-paper'], ['c-paper-gold', 'c-paper-2'],
    ['c-wood-text', 'c-wood-1'], ['c-wood-text', 'c-wood-2'],
    ['c-wood-text', 'c-win-1'], ['c-wood-text', 'c-win-2'], ['c-wood-text', 'c-lose-1'], ['c-wood-text', 'c-lose-2'],
    ['c-leaf-ink', 'c-leaf-1'], ['c-leaf-ink', 'c-leaf-2'], ['c-rose-ink', 'c-rose-1'], ['c-rose-ink', 'c-rose-2']
  ];
  it.each(pairs)('%s di atas %s', (fg, bg) => { expect(ratio(tok(fg), tok(bg))).toBeGreaterThanOrEqual(4.5); });
  it('kontras pada ujung gradasi tombol dasar (#fff7de → paper-3) dan harga emas (#3a2200 di #ffe27a/#f3b52c)', () => {
    for (const bg of ['#fff7de', tok('c-paper-3')]) expect(ratio(tok('c-paper-ink'), bg)).toBeGreaterThanOrEqual(4.5);
    for (const bg of ['#ffe27a', '#f3b52c']) expect(ratio('#3a2200', bg)).toBeGreaterThanOrEqual(4.5);
  });
  it('ketergantungan CSS: aksi dialog ≥ 48px, konfeti & animasi bintang mati saat reduced motion', () => {
    const v5 = readFileSync('src/styles/stage09v5.css', 'utf8'), s7 = readFileSync('src/styles/stage07.css', 'utf8');
    expect(s7).toMatch(/\.dialog__actions \.btn[^{]*\{[^}]*min-height:48px/);
    expect(v5).toMatch(/data-reduced-motion="true"\] \.confetti\{display:none\}/);
    expect(v5).toMatch(/prefers-reduced-motion:reduce\)\{\.confetti\{display:none\}\}/);
    const ui = readFileSync('src/styles/ui.css', 'utf8');
    expect(ui).toMatch(/data-reduced-motion="true"\] \*,[^{]*\{animation:none!important/); // aturan global yang juga mematikan starPop
  });
});

/* ===== efek & anggaran partikel ===== */
class FakeImg {
  visible = true; tex: string; rot = 0; texCalls = 0;
  constructor(public x: number, public y: number, key: string) { this.tex = key; }
  set rotation(v: number) { this.rot = v; } get rotation(): number { return this.rot; }
  setDepth() { return this; } setVisible(v: boolean) { this.visible = v; return this; } setAlpha() { return this; } setScale() { return this; } setTint() { return this; } clearTint() { return this; }
  setPosition(x: number, y: number) { this.x = x; this.y = y; return this; } setTexture(k: string) { this.tex = k; this.texCalls++; return this; } setOrigin() { return this; } setRotation() { return this; } setDisplaySize() { return this; } destroy() { /* palsu */ }
}
function fakeScene() {
  const made: FakeImg[] = [];
  const g = { clear() { return g; }, lineStyle() { return g; }, beginPath() { return g; }, moveTo() { return g; }, lineTo() { return g; }, strokePath() { return g; }, setDepth() { return g; }, destroy() { /* palsu */ } };
  return { scene: { add: { image: (x: number, y: number, k: string) => { const i = new FakeImg(x, y, k); made.push(i); return i; }, graphics: () => g } } as never, made };
}

describe('Stage 09-V5: anggaran efek (maks 120 aktif)', () => {
  it('kolam partikel + slot efek berbentuk = jatah burst; total anggaran tetap ≤ 120', () => {
    expect(BURST_POOL + FX_SHAPE_SLOTS).toBe(PARTICLE_BUDGET.burst);
    expect(totalParticleBudget()).toBeLessThanOrEqual(MAX_ACTIVE_PARTICLES);
  });
  it('FxPool: tekstur bawaan tidak memanggil setTexture; tekstur lain dipasang dan dikembalikan', () => {
    const { scene, made } = fakeScene(); const fx = new FxPool(scene, 6);
    fx.burst(0, 0, { tint: 1, count: 3, speed: 5, size: 5 }, false);
    expect(made.every((m) => m.texCalls === 0)).toBe(true);
    fx.burst(0, 0, { tint: 1, count: 6, speed: 5, size: 5, tex: 'spark' }, false);
    expect(made.filter((m) => m.tex === 'fx:spark').length).toBe(3); // 3 slot kosong dipakai, 3 lainnya masih aktif
    fx.clear(); fx.burst(0, 0, { tint: 1, count: 6, speed: 5, size: 5 }, false);
    expect(made.every((m) => m.tex === 'fx:puff')).toBe(true);
  });
  it('FxPool: tekstur berputar (pecahan/bintang) berotasi saat update; kerlip tidak', () => {
    const { scene, made } = fakeScene(); const fx = new FxPool(scene, 4);
    fx.burst(0, 0, { tint: 1, count: 2, speed: 5, size: 5, tex: 'shard' }, false); fx.update(100);
    expect(made.slice(0, 2).some((m) => m.rot !== 0)).toBe(true);
    fx.clear(); fx.burst(0, 0, { tint: 1, count: 2, speed: 5, size: 5, tex: 'dust' }, false); fx.update(100);
    expect(made.slice(0, 2).every((m) => m.rot === 0)).toBe(true);
  });
  it('FxShapes: tidak pernah melebihi slot walau diminta berlebihan; reduced motion = tidak ada efek; slot kembali setelah selesai', () => {
    const { scene } = fakeScene(); const s = new FxShapes(scene as never);
    for (let i = 0; i < 30; i++) { s.spawn('blast', 0, 0, 100, false); s.bolt(0, 0, 50, 50, false); }
    expect(s.active).toBe(FX_SHAPE_SLOTS);
    s.update(10_000, false);
    expect(s.active).toBe(0);
    expect(s.spawn('root', 0, 0, 40, true)).toBe(false); expect(s.bolt(0, 0, 9, 9, true)).toBe(false);
    expect(s.active).toBe(0);
    s.spawn('slash', 0, 0, 90, false); s.update(50, true); expect(s.active).toBe(1); // jeda: tidak maju
    s.clear(); expect(s.active).toBe(0);
  });
  it('FxShapes + FxPool bersama tak pernah melebihi jatah burst', () => {
    const { scene } = fakeScene(); const fx = new FxPool(scene, BURST_POOL); const s = new FxShapes(scene as never);
    for (let i = 0; i < 40; i++) { fx.burst(0, 0, { tint: 1, count: 30, speed: 5, size: 5 }, false); s.spawn('mist', 0, 0, 50, false); s.bolt(0, 0, 9, 9, false); }
    expect(fx.active + s.active).toBeLessThanOrEqual(PARTICLE_BUDGET.burst);
  });
});

describe('Stage 09-V5: tekstur efek', () => {
  const sources = ['src/game/views/WorldView.ts', 'src/game/views/ZombieFx.ts'];
  it('semua tekstur baru dihasilkan tanpa galat dan dengan ukuran yang diharapkan (partikel 48×48)', () => {
    const t = renderGameFxTextures();
    for (const k of ['fx:sun', 'fx:seed', 'fx:dart', 'fx:dust', 'fx:spark', 'fx:drop', 'fx:petal', 'fx:shard', 'fx:star', 'fx:coin', 'fx:frost', 'fx:heal', 'fx:blast', 'fx:root', 'fx:slash', 'fx:mistpuff', 'fx:puff', 'fx:aura', 'fx:cart', 'fx:danger']) expect(t[k], k).toBeDefined();
    for (const k of ['dust', 'spark', 'drop', 'petal', 'shard', 'star', 'coin', 'frost', 'heal']) { expect(t[`fx:${k}`]!.width, k).toBe(48); expect(t[`fx:${k}`]!.height, k).toBe(48); }
  });
  it('setiap `tex: …` yang dipakai di kode ada di daftar tekstur partikel (cegah salah ketik)', () => {
    const keys = new Set(Object.keys(renderGameFxTextures()).map((k) => k.slice(3)));
    const used = new Set<string>();
    for (const f of sources) for (const m of readFileSync(f, 'utf8').matchAll(/tex: '(\w+)'/g)) used.add(m[1]!);
    expect(used.size).toBeGreaterThanOrEqual(7);
    for (const u of used) expect(u === 'puff' || keys.has(u), u).toBe(true);
  });
  it('tiap tanaman beraksi punya efek khas di WorldView (petir, akar, ledakan, kabut, tebasan, sembuh, sumpit)', () => {
    const wv = readFileSync('src/game/views/WorldView.ts', 'utf8');
    for (const k of ["case 'petirpandan'", "case 'akarjerat'", "case 'meriamnangka'", "case 'kabutmelati'", "case 'lutio'", "e.kind === 'heal'", "e.kind === 'ultimate'", "'fx:dart'", "case 'stage-won'"]) expect(wv, k).toContain(k);
    expect(wv).toMatch(/shapes\.bolt\(/); expect(wv).toMatch(/shapes\.spawn\('root'/); expect(wv).toMatch(/shapes\.spawn\('blast'/); expect(wv).toMatch(/shapes\.spawn\('mist'/); expect(wv).toMatch(/shapes\.spawn\('slash'/);
  });
});
