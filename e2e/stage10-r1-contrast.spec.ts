import { test, expect, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { startStage, unlockAll } from './helpers06';

/**
 * Stage 10 R1 — audit kontras teks DOM pada piksel sebenarnya (844×350).
 * Cara: ukur warna teks (computed, termasuk alpha/opacity) lalu tangkap layar dengan SEMUA teks transparan dan
 * ambil sampel piksel latar tepat di kotak teks (jadi gradasi, gambar, dan overlay ikut dihitung).
 * Rasio terburuk (persentil ke-15 piksel) harus ≥ 4.5:1 (teks besar ≥ 3:1). Teks di dalam canvas Phaser tidak termasuk.
 */
interface Row { op: number; med: number; screen: string; text: string; sel: string; fg: string; ratio: number; need: number; size: number; status: 'OK' | 'MERAH' }
const rows: Row[] = [];

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a.effect?.getComputedTiming().iterations ?? 1) !== Infinity).map((a) => a.finished.catch(() => undefined))));
  await page.waitForTimeout(250);
}

async function contrast(page: Page, screen: string, scope = 'body', waitNotice = true): Promise<number> {
  // pemberitahuan "Siap dimainkan tanpa internet" (4 dtk) menutupi layar; diukur sendiri, selebihnya ditunggu hilang
  if (waitNotice) await page.waitForFunction(() => { const n = document.querySelector('.app-notice'); return !n || (n as HTMLElement).hidden; }, null, { timeout: 10000 }).catch(() => undefined);
  await settle(page);
  const items = await page.evaluate((sc) => {
    const root = document.querySelector(sc) ?? document.body;
    const out: { sel: string; text: string; color: string; op: number; size: number; bold: boolean; x: number; y: number; w: number; h: number; disabled: boolean }[] = [];
    const vw = innerWidth, vh = innerHeight;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement; if (!el || seen.has(el)) continue;
      if (!(n.textContent ?? '').trim()) continue;
      if (['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName) || el.closest('[hidden],[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      seen.add(el);
      const r = document.createRange(); r.selectNodeContents(el);
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (const t of Array.from(el.childNodes)) { if (t.nodeType !== 3 || !(t.textContent ?? '').trim()) continue; const rr = document.createRange(); rr.selectNodeContents(t); for (const q of Array.from(rr.getClientRects())) { x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); } }
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(vw, x1); y1 = Math.min(vh, y1);
      if (x1 - x0 < 3 || y1 - y0 < 3) continue;
      // terpotong oleh leluhur overflow? pakai irisan
      for (let a: Element | null = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflow !== 'visible' || s.overflowX !== 'visible' || s.overflowY !== 'visible') { const b = a.getBoundingClientRect(); x0 = Math.max(x0, b.left); y0 = Math.max(y0, b.top); x1 = Math.min(x1, b.right); y1 = Math.min(y1, b.bottom); } }
      if (x1 - x0 < 3 || y1 - y0 < 3) continue;
      // R6: teks yang tertutup elemen lain (mis. di bawah toolbar yang menempel saat digulir) tidak terlihat, jadi bukan bahan ukur
      { const top = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2); if (top && !el.contains(top) && !top.contains(el)) continue; }
      let op = 1; for (let a: Element | null = el; a; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity || '1');
      out.push({ sel: `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`, text: (n.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40), color: cs.color, op, size: parseFloat(cs.fontSize), bold: parseInt(cs.fontWeight, 10) >= 700, x: x0, y: y0, w: x1 - x0, h: y1 - y0, disabled: !!el.closest('button:disabled,input:disabled,[aria-disabled="true"]') && !!el.closest('button:disabled,input:disabled') });
    }
    return out;
  }, scope);
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}*::placeholder{color:transparent!important}' }).then(async (h) => {
    await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    const shot = (await page.screenshot({ type: 'png', animations: 'disabled' })).toString('base64');
    await h.evaluate((e) => (e as Element).remove());
    const res = await page.evaluate(async ({ b64, items }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
      const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(bmp, 0, 0);
      const k = bmp.width / innerWidth;
      const lin = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
      return items.map((it) => {
        const m = it.color.match(/[\d.]+/g)!.map(Number); const a = (m[3] ?? 1) * it.op;
        const d = g.getImageData(Math.floor(it.x * k), Math.floor(it.y * k), Math.max(1, Math.floor(it.w * k)), Math.max(1, Math.floor(it.h * k))).data;
        const rs: number[] = [];
        for (let i = 0; i < d.length; i += 4) {
          const fr = m[0]! * a + d[i]! * (1 - a), fg = m[1]! * a + d[i + 1]! * (1 - a), fb = m[2]! * a + d[i + 2]! * (1 - a);
          const l1 = L(fr, fg, fb), l2 = L(d[i]!, d[i + 1]!, d[i + 2]!);
          rs.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
        }
        rs.sort((p, q) => p - q);
        return [rs[Math.min(rs.length - 1, Math.floor(rs.length * 0.15))]!, rs[Math.floor(rs.length / 2)]!];
      });
    }, { b64: shot, items });
    items.forEach((it, i) => {
      const large = it.size >= 24 || (it.size >= 18.66 && it.bold);
      const need = large ? 3 : 4.5;
      const ratio = Math.round(res[i]![0]! * 100) / 100;
      rows.push({ op: Math.round(it.op * 100) / 100, med: Math.round(res[i]![1]! * 100) / 100, screen, text: it.text, sel: it.sel, fg: it.color, ratio, need, size: it.size, status: ratio + 0.005 >= need || it.disabled ? 'OK' : 'MERAH' });
    });
  });
  return items.length;
}

test.afterAll(() => {
  const red = rows.filter((r) => r.status === 'MERAH');
  const per = new Map<string, { n: number; red: number; min: number }>();
  for (const r of rows) { const p = per.get(r.screen) ?? { n: 0, red: 0, min: 99 }; p.n++; if (r.status === 'MERAH') p.red++; p.min = Math.min(p.min, r.ratio); per.set(r.screen, p); }
  let md = `# R1 — Audit kontras teks DOM (piksel nyata)\n\nDibuat oleh \`e2e/stage10-r1-contrast.spec.ts\` pada 844×350. ${rows.length} potong teks di ${per.size} layar/keadaan; **di bawah ambang: ${red.length}**. Ambang 4.5:1 (teks besar ≥ 24px, atau ≥ 18.66px tebal: 3:1). Rasio = persentil ke-15 terburuk piksel latar di bawah teks. Teks di dalam canvas Phaser tidak diukur.\n\n| Layar / keadaan | Potongan teks | Rasio terendah | Di bawah ambang |\n|---|---|---|---|\n`;
  for (const [k, v] of per) md += `| ${k} | ${v.n} | ${v.min.toFixed(2)} | ${v.red} |\n`;
  if (red.length) { md += '\n## Pelanggaran\n\n| Layar | Teks | Selektor | Warna | Ukuran | Rasio (p15) | Median | Opasitas | Perlu |\n|---|---|---|---|---|---|---|---|---|\n'; for (const r of red) md += `| ${r.screen} | ${r.text.replace(/\|/g, '/')} | \`${r.sel}\` | ${r.fg} | ${r.size}px | ${r.ratio} | ${r.med} | ${r.op} | ${r.need} |\n`; }
  writeFileSync('docs/R1-CONTRAST-AUDIT.md', md);
});

test('kontras: judul, dialog, pengaturan, kredit', async ({ page }) => {
  test.setTimeout(120000);
  await unlockAll(page, 2);
  await page.goto('/lve/');
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  await page.waitForSelector('.app-notice:not([hidden])', { timeout: 8000 }).catch(() => undefined);
  if (await page.locator('.app-notice:not([hidden])').count()) await contrast(page, 'Pemberitahuan aplikasi (offline siap)', '.app-notice', false);
  await contrast(page, 'Judul');
  await page.getByRole('button', { name: 'Ensiklopedia' }).click(); await contrast(page, 'Ensiklopedia (semua terbuka)', '.overlay');
  await page.locator('.overlay .dialog__body').evaluate((e) => { e.scrollTop = 99999; }); await contrast(page, 'Ensiklopedia (gulir ke bawah)', '.overlay');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pemain Lokal' }).click(); await contrast(page, 'Dialog Pemain Lokal', '.overlay'); await page.keyboard.press('Escape');
  await page.locator('.settings__trigger').click(); await contrast(page, 'Pengaturan (panel)', '.settings__panel');
  await page.getByRole('button', { name: 'Ekspor' }).click(); await page.getByRole('button', { name: 'Salin teks' }).click(); await contrast(page, 'Dialog Ekspor (setelah salin)', '.overlay'); await page.keyboard.press('Escape');
  await page.locator('.settings__trigger').click(); await page.getByRole('button', { name: 'Impor' }).click();
  await page.getByRole('textbox').fill('rusak'); await page.getByRole('button', { name: 'Impor' }).last().click(); await contrast(page, 'Dialog Impor (galat)', '.overlay'); await page.keyboard.press('Escape');
  await page.locator('.settings__trigger').click(); await page.getByRole('button', { name: 'Reset progres' }).click(); await contrast(page, 'Dialog Reset progres', '.overlay'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Kredit' }).click(); await contrast(page, 'Kredit');
});

test('kontras: peta (baru dan lanjut), briefing, kartu, Kenalan Dulu', async ({ page, browser }) => {
  test.setTimeout(150000);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await contrast(page, 'Peta level (progres baru, ada pita Baru)');
  await page.evaluate(() => localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels: { '1-1': { stars: 2 } } })));
  await page.reload(); await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card[data-level="1-2"]').click(); await contrast(page, 'Dialog Briefing', '.overlay');
  await page.getByRole('button', { name: 'Pilih kartu' }).click(); await page.locator('.pick').first().click(); await contrast(page, 'Pilih kartu');
  await page.getByRole('button', { name: 'Mulai', exact: true }).click(); await contrast(page, 'Dialog Kenalan Dulu', '.overlay');
  const c2 = await browser.newContext({ viewport: { width: 844, height: 350 }, hasTouch: true });
  const p2 = await c2.newPage(); await unlockAll(p2, 2);
  await p2.goto('/lve/'); await p2.getByRole('button', { name: /Main · Adventure/ }).click(); await contrast(p2, 'Peta level (bab 2 terbuka)');
  await p2.locator('.chapters').evaluate((e) => { e.scrollTop = 99999; e.scrollLeft = 99999; }); await contrast(p2, 'Peta level (gulir ke akhir)');
  await c2.close();
});

test('kontras: Survival dan Challenge', async ({ page, browser }) => {
  test.setTimeout(120000);
  await page.goto('/lve/');
  await page.getByRole('button', { name: 'Survival' }).click(); await contrast(page, 'Survival (terkunci sebagian)');
  await page.getByRole('button', { name: '← Menu' }).click(); await page.getByRole('button', { name: 'Challenge' }).click(); await contrast(page, 'Challenge (terkunci)');
  const c2 = await browser.newContext({ viewport: { width: 844, height: 350 }, hasTouch: true });
  const p2 = await c2.newPage(); await unlockAll(p2, 2);
  await p2.goto('/lve/'); await p2.getByRole('button', { name: 'Survival' }).click(); await contrast(p2, 'Survival (terbuka)');
  await p2.getByRole('button', { name: '← Menu' }).click(); await p2.getByRole('button', { name: 'Challenge' }).click(); await contrast(p2, 'Challenge (terbuka)');
  await p2.locator('.stage-card:not([disabled])').first().click(); await contrast(p2, 'Dialog Briefing Challenge', '.overlay');
  await c2.close();
});

test('kontras: HUD, toast dalam game, banner, jeda, tutorial', async ({ page }) => {
  test.setTimeout(150000);
  await unlockAll(page);
  await page.goto('/lve/?qa=flow');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: /Halaman|Siang/ }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await contrast(page, 'Dialog Cara Bermain', '.overlay');
  await page.getByRole('button', { name: 'Lewati' }).click();
  await page.locator('canvas').waitFor(); await page.waitForTimeout(1500);
  await contrast(page, 'HUD (main)', '.play');
  await page.keyboard.press('s'); await page.waitForSelector('.toast:not([hidden])'); await contrast(page, 'Toast dalam game', '.play__field .toast');
  for (let i = 0; i < 40; i++) { if (await page.locator('.banner:not([hidden])').count()) break; await page.waitForTimeout(500); }
  if (await page.locator('.banner:not([hidden])').count()) await contrast(page, 'Banner gelombang (info)', '.banner');
  await page.keyboard.press('p'); await contrast(page, 'Dialog Jeda', '.overlay');
});

for (const [qa, title, label] of [['win', 'Kebun Aman', 'Hasil menang + banner ok'], ['lose', 'Rumah Tertembus', 'Hasil kalah + banner bahaya']] as const) {
  test(`kontras: ${label}`, async ({ page }) => {
    test.setTimeout(120000);
    await startStage(page, /Halaman|Siang/, `?qa=${qa}`);
    for (let i = 0; i < 40; i++) { if (await page.locator('.banner:not([hidden])').count()) break; await page.waitForTimeout(100); }
    // Dialog hasil bisa menutupi banner (terlihat di mesin lambat): sembunyikan sementara agar latar asli banner yang diukur.
    if (await page.locator('.banner:not([hidden])').count()) {
      const cover = await page.addStyleTag({ content: '.overlay{visibility:hidden!important}' });
      await contrast(page, `Banner ${qa === 'win' ? 'menang (ok)' : 'kalah (danger)'}`, '.banner');
      await cover.evaluate((e) => (e as Element).remove());
    }
    await expect(page.locator('.overlay [role=dialog]')).toContainText(title, { timeout: 40000 });
    await contrast(page, label, '.overlay');
  });
}

test('kontras: Survival hasil kalah', async ({ page }) => {
  test.setTimeout(150000);
  await unlockAll(page, 2);
  await page.goto('/lve/?qa=lose');
  await page.getByRole('button', { name: 'Survival' }).click();
  await page.locator('.stage-card:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' }); if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.locator('.overlay [role=dialog]')).toContainText('Rumah Tertembus', { timeout: 40000 });
  await contrast(page, 'Hasil Survival (kalah)', '.overlay');
});

test('kontras: layar galat fatal dan pemberitahuan aplikasi', async ({ page }) => {
  await page.goto('/lve/');
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'uji kontras', error: new Error('uji kontras') })));
  await expect(page.locator('.fatal')).toBeVisible();
  await contrast(page, 'Layar galat fatal');
});

test('tidak ada teks di bawah ambang kontras', () => {
  const red = rows.filter((r) => r.status === 'MERAH');
  expect(red.map((r) => `${r.screen} | ${r.sel} | "${r.text}" | ${r.ratio} < ${r.need}`)).toEqual([]);
  expect(rows.length).toBeGreaterThan(300);
});
