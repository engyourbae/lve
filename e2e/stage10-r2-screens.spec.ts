import { test, expect, type Page } from '@playwright/test';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { startStage, unlockAll } from './helpers06';

/**
 * Stage 10 R2 — potret + pemeriksaan batas untuk semua layar utama pada 4 ukuran landscape.
 * Pelanggaran: tombol/teks di luar viewport, atau teks meluap dari kotaknya (bukan wadah yang bisa digulir).
 * Tabel hasil ditulis ke docs/R2-VISUAL-AUDIT.md.
 */
const SIZES = [{ w: 844, h: 350 }, { w: 915, h: 412 }, { w: 800, h: 360 }, { w: 1280, h: 720 }];
const table: { screen: string; size: string; status: string }[] = [];

async function check(page: Page, screen: string, size: string): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a.effect?.getComputedTiming().iterations ?? 1) !== Infinity).map((a) => a.finished.catch(() => undefined))));
  await page.waitForTimeout(250);
  const slug = screen.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await page.screenshot({ path: `docs/qa-screenshots/stage10-r2-${slug}-${size}.png` });
  const bad = await page.evaluate(() => {
    const W = innerWidth, H = innerHeight, out: string[] = [];
    // Wadah yang memang digulir pada sumbu tertentu (peta level digulir horizontal, halaman vertikal) tidak dianggap pelanggaran di sumbu itu.
    const scrolls = (el: Element, axis: 'x' | 'y'): boolean => { for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); const o = axis === 'x' ? cs.overflowX : cs.overflowY; if ((o === 'auto' || o === 'scroll') && (axis === 'x' ? p.scrollWidth > p.clientWidth + 1 : p.scrollHeight > p.clientHeight + 1)) return true; } return false; };
    document.querySelectorAll<HTMLElement>('button,a[href],input,select,h1,h2,h3,label,.toast,.banner,.hud,.hud__sun,.card').forEach((el) => {
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[hidden],[inert]')) return;
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return;
      const tag = `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}"${(el.textContent ?? '').trim().slice(0, 18)}"`;
      if (((r.left < -1 || r.right > W + 1) && !scrolls(el, 'x')) || ((r.top < -1 || r.bottom > H + 1) && !scrolls(el, 'y'))) out.push(`luar-layar ${tag}`);
      if (/^(button|h1|h2|h3)$/i.test(el.tagName) && el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'visible') out.push(`meluap ${tag}`);
    });
    return out;
  });
  table.push({ screen, size, status: bad.length ? `PELANGGARAN: ${bad.join('; ')}` : 'OK' });
  expect.soft(bad, `${screen} @${size}`).toEqual([]);
}
const closeTop = async (page: Page): Promise<void> => { await page.keyboard.press('Escape'); await page.waitForTimeout(200); };

test.afterAll(() => {
  // Gabungkan dengan hasil run sebelumnya (tes bisa dijalankan terpisah per ukuran/kelompok); baris baru menggantikan yang lama.
  const store = 'docs/.r2-rows.json';
  const old: typeof table = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : [];
  const key = (r: { screen: string; size: string }): string => `${r.screen}|${r.size}`;
  const merged = new Map(old.map((r) => [key(r), r])); for (const r of table) merged.set(key(r), r);
  table.length = 0; table.push(...merged.values()); writeFileSync(store, JSON.stringify(table));
  const bad = table.filter((r) => r.status !== 'OK');
  let md = `# R2 — Audit visual layar × ukuran (otomatis)\n\nDibuat oleh \`e2e/stage10-r2-screens.spec.ts\`. ${table.length} pemeriksaan, **pelanggaran: ${bad.length}**. Potret: \`docs/qa-screenshots/stage10-r2-*.png\`.\n\n| Layar | Ukuran | Status |\n|---|---|---|\n`;
  for (const r of table) md += `| ${r.screen} | ${r.size} | ${r.status} |\n`;
  writeFileSync('docs/R2-VISUAL-AUDIT.md', md);
});

for (const s of SIZES) {
  const size = `${s.w}x${s.h}`;
  test.describe(size, () => {
    test.use({ viewport: { width: s.w, height: s.h } });

    test(`menu, dialog, peta, briefing, kartu`, async ({ page }) => {
      test.setTimeout(150000);
      await unlockAll(page, 2);
      await page.goto('/lve/');
      await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
      await page.waitForTimeout(4500); // pemberitahuan offline sudah hilang
      await check(page, 'Judul', size);
      await page.locator('.settings__trigger').click(); await check(page, 'Pengaturan', size); await closeTop(page);
      await page.getByRole('button', { name: 'Pemain Lokal' }).click(); await check(page, 'Pemain Lokal', size); await closeTop(page);
      await page.getByRole('button', { name: 'Ensiklopedia' }).click(); await check(page, 'Ensiklopedia', size); await closeTop(page);
      await page.getByRole('button', { name: 'Kredit' }).click(); await check(page, 'Kredit', size);
      await page.goto('/lve/');
      await page.getByRole('button', { name: /Main · Adventure/ }).click(); await check(page, 'Peta bab 1', size);
      await page.locator('.stage-card:not([disabled])').last().scrollIntoViewIfNeeded();
      await page.locator('.stage-card:not([disabled])').first().click(); await check(page, 'Briefing', size);
      await page.getByRole('button', { name: 'Pilih kartu' }).click();
      await page.locator('.pick').nth(1).click(); await check(page, 'Pilih kartu', size);
    });

    test(`peta bab 2, Survival, Challenge`, async ({ page }) => {
      test.setTimeout(120000);
      await unlockAll(page, 2);
      await page.goto('/lve/');
      await page.getByRole('button', { name: /Main · Adventure/ }).click();
      const ch2 = page.getByRole('button', { name: /Bab 2|Tab 2|2/ }).filter({ hasText: /Bab 2/ });
      if (await ch2.count()) { await ch2.first().click(); await check(page, 'Peta bab 2', size); }
      await page.goto('/lve/');
      await page.getByRole('button', { name: 'Survival' }).click(); await check(page, 'Survival pilih', size);
      await page.goto('/lve/');
      await page.getByRole('button', { name: 'Challenge' }).click(); await check(page, 'Challenge', size);
    });

    test(`main, jeda, menang, kalah`, async ({ page }) => {
      test.setTimeout(200000);
      await startStage(page, /Halaman|Siang/, '?qa=flow');
      await page.waitForTimeout(1500); await check(page, 'Main', size);
      await page.getByRole('button', { name: 'Jeda permainan' }).click(); await check(page, 'Jeda', size);
      for (const [qa, label, title] of [['win', 'Hasil menang', 'Kebun Aman'], ['lose', 'Hasil kalah', 'Rumah Tertembus']] as const) {
        await startStage(page, /Halaman|Siang/, `?qa=${qa}`);
        await expect(page.locator('.overlay [role=dialog]')).toContainText(title, { timeout: 120000 });
        await check(page, label, size);
      }
    });
  });
}
