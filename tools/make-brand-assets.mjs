/**
 * Membuat ikon (dari logo engyourbae) dan gambar pratinjau 1200x630 (dari layar judul game).
 * Logo hanya dipangkas tepi kosongnya dan diskalakan seragam (tanpa peregangan); berkas asli tidak disentuh.
 * Pakai: npm run build && LVE_CHROME_EXE=<chrome> node tools/make-brand-assets.mjs && npm run build
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { preview } from 'vite';

const exe = process.env.LVE_CHROME_EXE;
const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {});
const page = await browser.newPage();
const logo = `data:image/png;base64,${readFileSync('public/branding/engyourbae-logo-original.png', 'base64')}`;

const out = await page.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const S = img.width;
  const sc = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d');
  sc.drawImage(img, 0, 0);
  const d = sc.getImageData(0, 0, S, S).data;
  const ink = (limitY) => {
    const p = [];
    for (let y = 0; y < limitY; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4] < 160) p.push([x, y]);
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const box = [xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.max(a, b))];
    const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    return { box, cx, cy, w: box[2] - box[0] + 1, h: box[3] - box[1] + 1, r: p.reduce((m, q) => Math.max(m, Math.hypot(q[0] - cx, q[1] - cy)), 0) };
  };
  const full = ink(S);
  // Emblem "e" saja (di atas tulisan) untuk favicon: tulisan nama tidak terbaca pada 16-32px.
  const emblem = ink(Math.round(S * 0.635));
  const draw = (size, m, scale) => {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`; g.fillRect(0, 0, size, size);
    g.drawImage(img, size / 2 - m.cx * scale, size / 2 - m.cy * scale, S * scale, S * scale);
    return c.toDataURL('image/png');
  };
  const fit = (size, m, frac) => draw(size, m, (size * frac) / Math.max(m.w, m.h));
  // Catatan: emblem digambar dengan memotong bagian bawah (tulisan) lewat bidang penutup.
  const fav = (size) => {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`; g.fillRect(0, 0, size, size);
    const k = (size * 0.94) / Math.max(emblem.w, emblem.h);
    g.drawImage(img, emblem.box[0], emblem.box[1], emblem.w, emblem.h, (size - emblem.w * k) / 2, (size - emblem.h * k) / 2, emblem.w * k, emblem.h * k);
    return c.toDataURL('image/png');
  };
  return {
    'icons/icon-192.png': fit(192, full, 0.86),
    'icons/icon-512.png': fit(512, full, 0.86),
    'icons/apple-touch-icon.png': fit(180, full, 0.82),
    // Zona aman maskable = lingkaran berjari-jari 40%: seluruh tinta logo ada di dalamnya.
    'icons/maskable-512.png': draw(512, full, (512 * 0.39) / full.r),
    'icons/favicon-32.png': fav(32),
    favicon96: fav(96)
  };
}, logo);

const { favicon96, ...pngs } = out;
for (const [f, url] of Object.entries(pngs)) writeFileSync(`public/${f}`, Buffer.from(url.split(',')[1], 'base64'));
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><clipPath id="r"><rect width="96" height="96" rx="20"/></clipPath><image width="96" height="96" clip-path="url(#r)" href="${favicon96}"/></svg>\n`);

const server = await preview({ preview: { port: 4188 } });
const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
await og.goto('http://localhost:4188/lve/');
await og.locator('.title').waitFor();
await og.addStyleTag({ content: `
  body > :not(#app), #settings-trigger, .app-notice, .title__panel nav, .title__panel > :not(.title__logo):not(.title__foot), .title__foot span:not(.brand-plate), footer, header { display: none !important; }
  .title { position: fixed !important; inset: 0; width: 1200px; height: 630px; z-index: 99; }
  .title__panel { justify-content: center !important; align-items: center !important; gap: 70px; background: #15223c !important; padding: 0 !important; }
  .title__logo { transform: scale(1.12); width: 400px; } .title__foot { justify-content: center !important; width: 100%; } .brand-plate { transform: scale(2); }` });
await og.screenshot({ path: 'public/branding/og-preview.png' });
await server.close();
await browser.close();
