import { test, expect, type Page } from '@playwright/test';

/** Ikon baru, menu judul kaca cair, dan layar Kredit baru: batas layar, kaca aktif, isi tidak kosong. */
const OUT = 'docs/qa-screenshots';
const SIZES = [{ w: 844, h: 350 }, { w: 915, h: 412 }, { w: 800, h: 360 }, { w: 1280, h: 720 }, { w: 360, h: 800 }];

async function within(page: Page, sel: string, label: string): Promise<void> {
  const bad = await page.evaluate((s) => {
    const W = innerWidth, out: string[] = [];
    document.querySelectorAll<HTMLElement>(s).forEach((el) => { const r = el.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1)) out.push(`${el.className}:${Math.round(r.left)}-${Math.round(r.right)}`); });
    return out;
  }, sel);
  expect(bad, label).toEqual([]);
}

for (const sz of SIZES) {
  test(`menu judul kaca @${sz.w}x${sz.h}: panel kaca aktif, semua tombol di dalam layar dan ≥44px`, async ({ page }) => {
    await page.setViewportSize({ width: sz.w, height: sz.h });
    await page.goto('/lve/'); await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
    await page.waitForTimeout(500);
    const glass = await page.locator('.title__panel').evaluate((e) => { const c = getComputedStyle(e); return { bf: c.backdropFilter || c.getPropertyValue('-webkit-backdrop-filter'), br: c.borderTopLeftRadius }; });
    expect(glass.bf).toContain('blur'); expect(parseFloat(glass.br)).toBeGreaterThan(16);
    expect(await page.locator('.title').evaluate((e) => getComputedStyle(e, '::before').backgroundImage)).toContain('url(');
    const H = sz.h;
    for (const b of await page.locator('.menu .btn').all()) { const r = (await b.boundingBox())!; expect(r.height).toBeGreaterThanOrEqual(43.5); expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(sz.w + 1); if (sz.h >= 700 || sz.w > sz.h) { /* gulir panel diizinkan di potret */ } }
    if (sz.w > sz.h) for (const b of await page.locator('.menu .btn').all()) { const r = (await b.boundingBox())!; expect(r.y, 'tombol menu terpotong bawah').toBeGreaterThanOrEqual(0); expect(r.y + r.height).toBeLessThanOrEqual(H + 1); }
    await page.screenshot({ path: `${OUT}/stage10-brand-judul-${sz.w}x${sz.h}.png` });
  });

  test(`kredit baru @${sz.w}x${sz.h}: berisi, tidak melebar, bisa digulir sampai hak cipta`, async ({ page }) => {
    await page.setViewportSize({ width: sz.w, height: sz.h });
    await page.goto('/lve/'); await page.getByRole('button', { name: 'Kredit' }).click();
    await expect(page.getByRole('heading', { name: 'Kredit' })).toBeVisible(); await page.waitForTimeout(500);
    for (const t of ['engyourbae', 'Wak We', "Luti'o", 'Nia', 'Belang', 'Sumber dan lisensi', '© 2026 engyourbae']) await expect(page.locator('.cr')).toContainText(t);
    await expect(page.locator('.cr-stats li')).toHaveCount(5);
    expect(await page.locator('.cr-hero__art').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    await within(page, '.cr-card,.cr-hero,.cr-stats,.cr-thanks', 'kartu kredit');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `${OUT}/stage10-brand-kredit-atas-${sz.w}x${sz.h}.png` });
    await page.locator('.page--credits').evaluate((e) => { e.scrollTop = 99999; }); await page.waitForTimeout(200);
    await expect(page.locator('.cr-copy')).toBeInViewport();
    await page.screenshot({ path: `${OUT}/stage10-brand-kredit-bawah-${sz.w}x${sz.h}.png` });
  });
}

test('ikon aplikasi memakai gambar baru: manifest, favicon, apple-touch, pratinjau', async ({ page, request }) => {
  const m = await (await request.get('/lve/manifest.webmanifest')).json();
  expect(m.icons.map((i: { src: string }) => i.src)).toEqual(['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png']);
  const dims = async (u: string): Promise<string> => { await page.goto('/lve/'); return page.evaluate(async (p) => { const i = new Image(); i.src = p; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; }, u); };
  expect(await dims('/lve/icons/icon-192.png')).toBe('192x192'); expect(await dims('/lve/icons/icon-512.png')).toBe('512x512'); expect(await dims('/lve/icons/maskable-512.png')).toBe('512x512');
  expect(await dims('/lve/icons/apple-touch-icon.png')).toBe('180x180'); expect(await dims('/lve/icons/favicon-32.png')).toBe('32x32'); expect(await dims('/lve/branding/og-preview.png')).toBe('1200x630');
  // piksel nyata: ikon 512 memuat hijau daun Luti'o dan latar gelap (bukan logo putih lama)
  const px = await page.evaluate(async () => { const i = new Image(); i.src = '/lve/icons/icon-512.png'; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const corner = g.getImageData(8, 8, 1, 1).data; const leaf = g.getImageData(256, 150, 1, 1).data; return { corner: [...corner], leaf: [...leaf] }; });
  expect(px.corner[0]! + px.corner[1]! + px.corner[2]!).toBeLessThan(200);   // pojok gelap
  expect(px.leaf[1]!).toBeGreaterThan(px.leaf[0]!);                            // area daun cenderung hijau
});
