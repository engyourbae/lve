/**
 * Membuat ikon aplikasi, favicon, gambar pratinjau 1200x630 dan ilustrasi Kredit dari gambar ikon pemilik
 * (tools/assets/lve-icon-source.png, 1254x1254, persegi). Semua diskalakan seragam (tanpa peregangan).
 * Logo engyourbae (public/branding/engyourbae-logo-original.png) TIDAK disentuh.
 * Pakai: LVE_CHROME_EXE=<chrome> node tools/make-brand-assets.mjs && npm run build
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const exe = process.env.LVE_CHROME_EXE;
const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {});
const page = await browser.newPage();
const src = `data:image/png;base64,${readFileSync('tools/assets/lve-icon-source.png', 'base64')}`;

const out = await page.evaluate(async (url) => {
  const img = new Image(); img.src = url; await img.decode();
  const S = img.width; if (img.width !== img.height) throw new Error('sumber harus persegi');
  const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const hq = (c) => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
  const png = (c) => c.toDataURL('image/png');
  const plain = (size) => { const c = cv(size, size), g = hq(c); g.drawImage(img, 0, 0, size, size); return png(c); };
  const BG = '#0b1020';
  /** Gambar persegi `k` di (x,y) dengan tepi memudar ke warna latar, supaya menyatu tanpa sambungan. */
  const feathered = (g, x, y, k, edges, fade) => {
    g.drawImage(img, x, y, k, k);
    const f = k * fade, solid = 'rgba(11,16,32,1)', clear = 'rgba(11,16,32,0)';
    const side = (x0, y0, x1, y1, rx, ry, rw, rh) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, solid); gr.addColorStop(1, clear); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh); };
    if (edges.includes('t')) side(0, y, 0, y + f, x, y, k, f);
    if (edges.includes('b')) side(0, y + k, 0, y + k - f, x, y + k - f, k, f);
    if (edges.includes('l')) side(x, 0, x + f, 0, x, y, f, k);
    if (edges.includes('r')) side(x + k, 0, x + k - f, 0, x + k - f, y, f, k);
  };
  // Maskable: zona aman = lingkaran 40% → seni diskalakan 0,76, tepi memudar ke latar gelap yang sama dengan tepi gambar.
  const maskable = (size) => {
    const c = cv(size, size), g = hq(c); g.fillStyle = BG; g.fillRect(0, 0, size, size);
    const k = size * 0.76; feathered(g, (size - k) / 2, (size - k) / 2, k, 'tblr', 0.07); return png(c);
  };
  // Favicon: kepala Luti'o saja (gambar penuh tidak terbaca pada 16–32 px).
  const head = { x: 290, y: 215, s: 495 };
  const fav = (size) => { const c = cv(size, size), g = hq(c); g.drawImage(img, head.x, head.y, head.s, head.s, 0, 0, size, size); return png(c); };
  // Pratinjau 1200×630: latar gelap polos + seni persegi di tengah dengan tepi kiri-kanan memudar.
  const og = () => {
    const c = cv(1200, 630), g = hq(c); g.fillStyle = BG; g.fillRect(0, 0, 1200, 630);
    const rg = g.createRadialGradient(600, 300, 60, 600, 300, 700); rg.addColorStop(0, 'rgba(60,78,48,.35)'); rg.addColorStop(1, 'rgba(11,16,32,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1200, 630);
    feathered(g, 285, 0, 630, 'lr', 0.1);
    return png(c);
  };
  const art = () => { const c = cv(960, 960), g = hq(c); g.drawImage(img, 0, 0, 960, 960); return c.toDataURL('image/webp', 0.86); };
  return {
    'icons/icon-192.png': plain(192), 'icons/icon-512.png': plain(512), 'icons/apple-touch-icon.png': plain(180),
    'icons/maskable-512.png': maskable(512), 'icons/favicon-32.png': fav(32), favicon96: fav(96),
    'branding/og-preview.png': og(), 'branding/lve-art.webp': art(), size: S
  };
}, src);

const { favicon96, size, ...files } = out;
for (const [f, url] of Object.entries(files)) writeFileSync(`public/${f}`, Buffer.from(url.split(',')[1], 'base64'));
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><clipPath id="r"><rect width="96" height="96" rx="20"/></clipPath><image width="96" height="96" clip-path="url(#r)" href="${favicon96}"/></svg>\n`);
await browser.close();
console.log('selesai; sumber', size, 'px; berkas:', Object.keys(files).join(', '));
