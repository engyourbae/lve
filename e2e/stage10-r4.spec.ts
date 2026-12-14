import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';

const PROD = 'https://engyourbae.github.io/lve/';

test('manifest, ikon, metadata: semua jalur /lve/ dan berkas ada di dist/', async ({ page, request }) => {
  await page.goto('/lve/');
  const m = await (await request.get('/lve/manifest.webmanifest')).json();
  expect(m).toMatchObject({ name: "LvE — Luti'o vs Everybody", short_name: 'LvE', id: '/lve/', start_url: '/lve/', scope: '/lve/', display: 'standalone', orientation: 'landscape', lang: 'id', theme_color: '#101b35', background_color: '#101b35' });
  expect(await page.title()).toBe(m.name);
  for (const n of ['application-name', 'apple-mobile-web-app-title']) await expect(page.locator(`meta[name="${n}"]`)).toHaveAttribute('content', m.short_name);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', m.description);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', m.theme_color);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', PROD);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', PROD);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');

  const links = await page.locator('link[href]').evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  const social = await page.locator('meta[property="og:image"], meta[name="twitter:image"]').evaluateAll((els) => els.map((e) => e.getAttribute('content')!));
  for (const u of social) expect(u).toBe(`${PROD}branding/og-preview.png`);
  const local = links.filter((u) => u !== PROD);
  for (const u of local) expect(u, 'jalur harus berawalan /lve/').toMatch(/^\/lve\//);
  const paths = [...local, ...m.icons.map((i: { src: string }) => `/lve/${i.src}`), social[0]!.replace(PROD, '/lve/')];
  for (const p of new Set(paths)) {
    expect((await request.get(p)).ok(), p).toBe(true);
    expect(existsSync(p.replace('/lve/', 'dist/')), p).toBe(true);
  }
  const size = (src: string) => page.evaluate(async (s) => { const i = new Image(); i.src = s; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; }, src);
  for (const i of m.icons) expect(await size(`/lve/${i.src}`)).toBe(i.sizes);
  expect(await size('/lve/icons/apple-touch-icon.png')).toBe('180x180');
  expect(await size('/lve/branding/og-preview.png')).toBe('1200x630');
});

test('maskable: seluruh isi terang gambar (bulan, daun, tulisan) berada di zona aman (radius 40%); latar gelap polos di luarnya', async ({ page }) => {
  await page.goto('/lve/');
  const r = await page.evaluate(async () => {
    const i = new Image(); i.src = '/lve/icons/maskable-512.png'; await i.decode();
    const g = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }).getContext('2d')!;
    g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, 512, 512).data;
    let max = 0;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const o = (y * 512 + x) * 4; if (0.3 * d[o]! + 0.59 * d[o + 1]! + 0.11 * d[o + 2]! > 110) max = Math.max(max, Math.hypot(x - 256, y - 256)); }
    return max / 512;
  });
  expect(r).toBeGreaterThan(0.3);
  expect(r).toBeLessThanOrEqual(0.4);
});

test('service worker berscope /lve/ dan ikon tetap tersedia offline', async ({ page, context }) => {
  await page.goto('/lve/');
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe('/lve/');
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  const ok = await page.evaluate(() => Promise.all(['favicon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'manifest.webmanifest'].map((f) => fetch(`/lve/${f}`).then((x) => x.ok, () => false))));
  expect(ok).not.toContain(false);
});
