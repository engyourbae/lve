import { test, expect, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { startStage, unlockAll } from './helpers06';

/**
 * Stage 10 R1 — audit semua kontrol (tombol, dropdown, pengaturan, tautan) di semua layar dan dialog pada 844×350.
 * Tiap elemen interaktif yang terlihat diperiksa: nama aksesibel, ukuran sentuh (≥44px; aksi dialog ≥48px tinggi),
 * tidak mati tanpa alasan, dan fokus keyboard terlihat. Hasil ditulis ke docs/R1-CONTROL-AUDIT.md.
 */
interface Row { screen: string; el: string; name: string; fn: string; w: number; h: number; focus: string; status: 'OK' | 'MERAH'; why: string }
const rows: Row[] = [];

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a.effect?.getComputedTiming().iterations ?? 1) !== Infinity).map((a) => a.finished.catch(() => undefined))));
  await page.waitForTimeout(150);
}

/** Periksa semua kontrol yang terlihat di `scope` (selector); kembalikan jumlahnya. */
async function audit(page: Page, screen: string, scope = 'body'): Promise<number> {
  await settle(page);
  await page.keyboard.press('Shift'); // modalitas keyboard → :focus-visible berlaku
  const infos = await page.evaluate((sc) => {
    const root = document.querySelector(sc) ?? document.body;
    const sel = 'button,a[href],input,select,textarea,[role=button],[role=slider],[tabindex]:not([tabindex="-1"])';
    const out: { i: number; tag: string; cls: string; name: string; fn: string; w: number; h: number; disabled: boolean; ariaDisabled: boolean; inActions: boolean; kind: string }[] = [];
    const nameOf = (el: Element): string => {
      const al = el.getAttribute('aria-label')?.trim(); if (al) return al;
      const by = el.getAttribute('aria-labelledby'); if (by) { const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(); if (t) return t; }
      if (el.id) { const l = document.querySelector(`label[for="${el.id}"]`); if (l?.textContent?.trim()) return l.textContent.trim(); }
      const w = el.closest('label'); if (w) { const t = (w.querySelector('span')?.textContent ?? w.textContent ?? '').trim(); if (t) return t; }
      const t = (el.textContent ?? '').trim(); if (t) return t.replace(/\s+/g, ' ');
      return el.getAttribute('title')?.trim() ?? el.querySelector('img')?.getAttribute('alt')?.trim() ?? '';
    };
    let i = 0;
    for (const el of Array.from(root.querySelectorAll<HTMLElement>(sel))) {
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let box = el.getBoundingClientRect(); if (box.width === 0 || box.height === 0) continue;
      if (el.closest('[hidden],[inert]')) continue;
      const inp = el instanceof HTMLInputElement ? el.type : '';
      const lab = el.closest('label');
      if (lab && (inp === 'checkbox' || inp === 'range')) box = lab.getBoundingClientRect(); // target sentuh = seluruh baris label
      const tag = el.tagName.toLowerCase();
      out.push({ i: i++, tag, cls: (el.className?.toString() ?? '').split(/\s+/).slice(0, 2).join('.'), name: nameOf(el), fn: el.getAttribute('aria-haspopup') ? 'membuka dialog' : tag === 'select' ? 'pilih nilai' : inp === 'checkbox' ? 'sakelar' : inp === 'range' ? 'slider' : tag === 'textarea' ? 'isian teks' : el.closest('.dialog__actions') ? 'aksi dialog' : el.classList.contains('stage-card') || el.classList.contains('pick') ? 'pilih kartu/level' : 'tombol', w: Math.round(box.width * 10) / 10, h: Math.round(box.height * 10) / 10, disabled: (el as HTMLButtonElement).disabled === true, ariaDisabled: el.getAttribute('aria-disabled') === 'true', inActions: !!el.closest('.dialog__actions'), kind: inp });
    }
    // tandai elemen agar bisa difokuskan satu per satu
    let k = 0; for (const el of Array.from(root.querySelectorAll<HTMLElement>(sel))) { const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || b.width === 0 || b.height === 0 || el.closest('[hidden],[inert]')) continue; el.dataset.r1 = String(k++); }
    return out;
  }, scope);

  const ringInfo = new Map<number, { inner: string; innerW: number; color: string; w: number; off: number; x: number; y: number; wd: number; ht: number }>();
  for (const f of infos) {
    let focus = 'n/a';
    if (!f.disabled) {
      focus = await page.evaluate((i) => {
        const el = document.querySelector<HTMLElement>(`[data-r1="${i}"]`); if (!el) return 'hilang';
        el.focus({ preventScroll: true });
        if (document.activeElement !== el) return 'tidak bisa difokus';
        const cs = getComputedStyle(el);
        const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
        const shadow = cs.boxShadow !== 'none' && /\dpx/.test(cs.boxShadow) && !/rgba\(0, 0, 0, 0\.\d+\) 0px \d+px/.test(cs.boxShadow);
        const sh = cs.boxShadow.match(/(rgba?\([^)]+\))\s+0px\s+0px\s+0px\s+(\d+(?:\.\d+)?)px/); return ring ? `outline ${cs.outlineWidth}|${cs.outlineColor}|${cs.outlineOffset}|${sh ? sh[1] + '~' + sh[2] : ''}` : shadow ? 'bayangan' : 'TIDAK TERLIHAT';
      }, f.i);
    if (focus.startsWith('outline')) {
      const [w0, col, off, sh] = focus.split('|'); focus = w0! + (sh ? ' + bayangan dalam' : '');
      const r = await page.evaluate((i) => { const b = document.querySelector(`[data-r1="${i}"]`)!.getBoundingClientRect(); return { x: b.x, y: b.y, wd: b.width, ht: b.height }; }, f.i);
      ringInfo.set(f.i, { color: col!, inner: sh ? sh.split('~')[0]! : '', innerW: sh ? parseFloat(sh.split('~')[1]!) : 0, w: parseFloat(w0!.replace('outline ', '')), off: parseFloat(off!), ...r });
    }
    }
    const why: string[] = [];
    if (!f.name) why.push('tanpa nama aksesibel');
    if (f.disabled || f.ariaDisabled) { if (!/Terkunci|Tidak didukung/.test(f.name + (f.fn))) { /* tombol mati hanya sah bila terkunci/tidak didukung */ if (!/Terkunci|Belum|Tidak didukung/.test(f.name)) why.push('tombol mati tanpa alasan'); } }
    const minSide = Math.min(f.w, f.h);
    if (!f.disabled && minSide < 43.5 && f.kind !== 'range') why.push(`target ${f.w}×${f.h} < 44`);
    if (f.inActions && f.h < 47.5) why.push(`aksi dialog tinggi ${f.h} < 48`);
    if (focus === 'TIDAK TERLIHAT' || focus === 'tidak bisa difokus') why.push(`fokus: ${focus}`);
    rows.push({ screen, el: `${f.tag}${f.cls ? '.' + f.cls : ''}`, name: f.name.slice(0, 60), fn: f.fn, w: f.w, h: f.h, focus, status: why.length ? 'MERAH' : 'OK', why: why.join('; ') });
  }
  await page.evaluate(() => document.querySelectorAll('[data-r1]').forEach((e) => e.removeAttribute('data-r1')));
  // Kontras cincin fokus terhadap latar di belakangnya (WCAG 1.4.11, ≥ 3:1): sampel piksel di pita cincin dengan outline dimatikan.
  const h = await page.addStyleTag({ content: '*,*::before,*::after{outline:none!important;box-shadow:none!important;transition:none!important;animation:none!important}' });
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const shot = (await page.screenshot({ type: 'png' })).toString('base64');
  await h.evaluate((e) => (e as Element).remove());
  const ratios = await page.evaluate(async ({ b64, list }) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(bmp, 0, 0);
    const lin = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const out: [number, number][] = [];
    for (const [i, c] of list) {
      const m = c.color.match(/[\d.]+/g)!.map(Number); const lf = L(m[0]!, m[1]!, m[2]!);
      const mi = c.inner ? c.inner.match(/[\d.]+/g)!.map(Number) : null; const li = mi ? L(mi[0]!, mi[1]!, mi[2]!) : null;
      const a = li !== null ? 0 : c.off, b = c.off + c.w; const rs: number[] = [];
      const strips = [[c.x - b, c.y - b, c.wd + 2 * b, b - a], [c.x - b, c.y + c.ht + a, c.wd + 2 * b, b - a], [c.x - b, c.y - a, b - a, c.ht + 2 * a], [c.x + c.wd + a, c.y - a, b - a, c.ht + 2 * a]];
      for (const [sx, sy, sw, sh] of strips) {
        const x0 = Math.max(0, Math.floor(sx!)), y0 = Math.max(0, Math.floor(sy!)), x1 = Math.min(bmp.width, Math.ceil(sx! + sw!)), y1 = Math.min(bmp.height, Math.ceil(sy! + sh!));
        if (x1 <= x0 || y1 <= y0) continue;
        const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
        for (let k = 0; k < d.length; k += 4) { const lb = L(d[k]!, d[k + 1]!, d[k + 2]!); const cr = (x: number) => (Math.max(x, lb) + 0.05) / (Math.min(x, lb) + 0.05); rs.push(li !== null ? Math.max(cr(lf), cr(li)) : cr(lf)); }
      }
      rs.sort((p, q) => p - q);
      out.push([i, rs.length ? rs[Math.floor(rs.length * 0.15)]! : 99]);
    }
    return out;
  }, { b64: shot, list: [...ringInfo.entries()] });
  const base = rows.length - infos.length;
  for (const [i, r] of ratios) {
    const row = rows[base + i]!;
    row.focus += ` (${(Math.round(r * 10) / 10)}:1)`;
    if (r < 3) { row.status = 'MERAH'; row.why += `${row.why ? '; ' : ''}cincin fokus ${(Math.round(r * 100) / 100)}:1 < 3:1 terhadap latar`; }
  }
  return infos.length;
}

const closeTop = async (page: Page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(150); };

test.afterAll(() => {
  const red = rows.filter((r) => r.status === 'MERAH');
  const screens = [...new Set(rows.map((r) => r.screen))];
  let md = `# R1 — Audit kontrol (otomatis)\n\nDibuat oleh \`e2e/stage10-r1-controls.spec.ts\` pada 844×350 (sentuh). ${rows.length} kontrol di ${screens.length} layar/dialog; **baris merah: ${red.length}**.\nKriteria: nama aksesibel; target sentuh ≥ 44px (aksi dialog tinggi ≥ 48px); tidak mati tanpa alasan (terkunci / tidak didukung sah); fokus keyboard terlihat (outline ≥ 2px atau bayangan).\n\n`;
  md += '| Layar | Elemen | Nama aksesibel | Fungsi | Ukuran (px) | Fokus | Hasil |\n|---|---|---|---|---|---|---|\n';
  for (const r of rows) md += `| ${r.screen} | \`${r.el}\` | ${r.name.replace(/\|/g, '/')} | ${r.fn} | ${r.w}×${r.h} | ${r.focus} | ${r.status}${r.why ? ' — ' + r.why : ''} |\n`;
  writeFileSync('docs/R1-CONTROL-AUDIT.md', md);
});

test('audit kontrol: judul, dialog judul, pengaturan, data progres, kredit', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/lve/');
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeVisible();
  await audit(page, 'Judul');

  await page.getByRole('button', { name: 'Pemain Lokal' }).click();
  await audit(page, 'Dialog Pemain Lokal', '.overlay'); await closeTop(page);

  await page.getByRole('button', { name: 'Ensiklopedia' }).click();
  await audit(page, 'Dialog Ensiklopedia (progres baru)', '.overlay'); await closeTop(page);

  await page.locator('.settings__trigger').click();
  await audit(page, 'Pengaturan (panel)', '.settings__panel');
  await page.getByRole('button', { name: 'Ekspor' }).click();
  await audit(page, 'Dialog Ekspor', '.overlay'); await closeTop(page);
  await page.locator('.settings__trigger').click();
  await page.getByRole('button', { name: 'Impor' }).click();
  await audit(page, 'Dialog Impor', '.overlay'); await closeTop(page);
  await page.locator('.settings__trigger').click();
  await page.getByRole('button', { name: 'Reset progres' }).click();
  await audit(page, 'Dialog Reset progres', '.overlay'); await closeTop(page);

  await page.getByRole('button', { name: 'Kredit' }).click();
  await audit(page, 'Kredit');
  expect(errors).toEqual([]);
});

test('audit kontrol: peta, briefing, kartu, Kenalan Dulu (progres baru)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await audit(page, 'Peta level (progres baru, banyak terkunci)');
  await page.evaluate(() => localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels: { '1-1': { stars: 2 } } })));
  await page.reload();
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card[data-level="1-2"]').click();
  await audit(page, 'Dialog Briefing', '.overlay');
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await audit(page, 'Pilih kartu');
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await audit(page, 'Dialog Kenalan Dulu', '.overlay');
  await page.getByRole('button', { name: 'Lanjut' }).first().click().catch(() => undefined);
  await closeTop(page);
});

test('audit kontrol: Survival dan Challenge (terkunci dan terbuka)', async ({ page, browser }) => {
  test.setTimeout(120000);
  await page.goto('/lve/');
  await page.getByRole('button', { name: 'Survival' }).click();
  await audit(page, 'Survival (progres baru)');
  await page.getByRole('button', { name: '← Menu' }).click();
  await page.getByRole('button', { name: 'Challenge' }).click();
  await audit(page, 'Challenge (terkunci)');
  const ctx2 = await browser.newContext({ viewport: { width: 844, height: 350 }, hasTouch: true });
  const p2 = await ctx2.newPage();
  await unlockAll(p2, 2);
  await p2.goto('/lve/');
  await p2.getByRole('button', { name: 'Survival' }).click();
  await audit(p2, 'Survival (bab 2 terbuka)');
  await p2.getByRole('button', { name: '← Menu' }).click();
  await p2.getByRole('button', { name: 'Challenge' }).click();
  await audit(p2, 'Challenge (terbuka)');
  await p2.locator('.stage-card:not([disabled])').first().click();
  await audit(p2, 'Dialog Briefing Challenge', '.overlay');
  await p2.keyboard.press('Escape');
  await p2.getByRole('button', { name: '← Menu' }).click();
  await p2.getByRole('button', { name: /Main · Adventure/ }).click();
  await audit(p2, 'Peta level (bab 1 selesai, bab 2 terbuka)');
  await ctx2.close();
});

test('audit kontrol: main, tutorial, jeda, konfirmasi, hasil menang dan kalah', async ({ page }) => {
  test.setTimeout(150000);
  await unlockAll(page);
  await page.goto('/lve/?qa=flow');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: /Halaman|Siang/ }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Cara Bermain' })).toBeVisible();
  await audit(page, 'Dialog Cara Bermain', '.overlay');
  await page.getByRole('button', { name: 'Lewati' }).click();
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(1500);
  await audit(page, 'Main (HUD)', '.play');
  await page.getByRole('button', { name: 'Jeda permainan' }).click();
  await audit(page, 'Dialog Jeda', '.overlay');
  await page.getByRole('button', { name: 'Ulangi' }).click();
  await audit(page, 'Dialog Konfirmasi ulang', '.overlay'); await closeTop(page);
  await page.getByRole('button', { name: 'Keluar ke menu' }).click();
  await audit(page, 'Dialog Konfirmasi keluar', '.overlay'); await closeTop(page);
  await page.getByRole('button', { name: 'Bantuan' }).click();
  await audit(page, 'Dialog Bantuan (Cara Bermain dari Jeda)', '.overlay'); await closeTop(page);
});

for (const [qa, label, title] of [['win', 'Hasil menang', 'Kebun Aman'], ['lose', 'Hasil kalah', 'Rumah Tertembus']] as const) {
  test(`audit kontrol: ${label.toLowerCase()}`, async ({ page }) => {
    test.setTimeout(120000);
    await startStage(page, /Halaman|Siang/, `?qa=${qa}`);
    const dlg = page.locator('.overlay [role=dialog]');
    await expect(dlg).toContainText(title, { timeout: 40000 });
    await audit(page, label, '.overlay');
  });
}

test('audit kontrol: Survival kalah dan ensiklopedia dari HUD', async ({ page }) => {
  test.setTimeout(150000);
  await unlockAll(page, 2);
  await page.goto('/lve/?qa=lose');
  await page.getByRole('button', { name: 'Survival' }).click();
  await page.locator('.stage-card:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  const dlg = page.locator('.overlay [role=dialog]');
  await expect(dlg).toContainText('Rumah Tertembus', { timeout: 40000 });
  await audit(page, 'Hasil Survival (kalah)', '.overlay');
});

test('audit kontrol: overlay putar perangkat (portrait sentuh)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await unlockAll(page);
  await page.setViewportSize({ width: 844, height: 350 });
  await page.goto('/lve/');
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' }); if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator('.rotate')).toBeVisible();
  await expect(page.locator('.rotate')).toHaveAttribute('role', 'alert');
  rows.push({ screen: 'Overlay putar perangkat (360×800)', el: 'div.rotate', name: 'Putar HP-mu ke mode lanskap', fn: 'pesan (tanpa kontrol)', w: 0, h: 0, focus: 'n/a', status: 'OK', why: '' });
  await ctx.close();
});

test('tidak ada baris merah di tabel audit', () => {
  const red = rows.filter((r) => r.status === 'MERAH');
  expect(red.map((r) => `${r.screen} | ${r.el} | ${r.name} | ${r.why}`)).toEqual([]);
  expect(rows.length).toBeGreaterThan(80);
});
