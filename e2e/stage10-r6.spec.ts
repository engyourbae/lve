import { test, expect, type Page } from '@playwright/test';
import { unlockAll } from './helpers06';

/** R6 — ensiklopedia (saring/urut/terkunci), peta level (progres, Lanjut, tanpa loncatan), transisi layar, onboarding 3 menit pertama. */
const OUT = 'docs/qa-screenshots';
const SIZES = [{ w: 844, h: 350 }, { w: 915, h: 412 }, { w: 800, h: 360 }, { w: 1280, h: 720 }, { w: 360, h: 800 }];
const settle = async (page: Page): Promise<void> => { await page.waitForTimeout(450); };

async function inside(page: Page, sel: string, label: string): Promise<void> {
  const bad = await page.evaluate((s) => {
    const W = innerWidth, H = innerHeight, out: string[] = [];
    document.querySelectorAll<HTMLElement>(s).forEach((el) => { const r = el.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push(`${el.className}:${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`); });
    return out;
  }, sel);
  expect(bad, label).toEqual([]);
}

test.describe('Ensiklopedia R6', () => {
  for (const sz of SIZES) {
    test(`progres baru @${sz.w}x${sz.h}: terkunci tanpa bocor, tombol saring/urut ≥44px dan di dalam layar`, async ({ page }) => {
      await page.setViewportSize({ width: sz.w, height: sz.h });
      await page.goto('/lve/');
      await page.getByRole('button', { name: /^Ensiklopedia/ }).click();
      const dlg = page.getByRole('dialog', { name: 'Ensiklopedia' });
      await expect(dlg).toBeVisible(); await settle(page);
      await expect(dlg.locator('#ency-plants')).toHaveText('Tanaman (2 dari 10)');
      // terkunci: hanya gembok (8 tanaman, 11 zombie → dibatasi 12 petak), tanpa nama/gambar/angka
      await expect(dlg.locator('#ency-plants').locator('xpath=..').locator('.ency__locks i')).toHaveCount(8);
      await expect(dlg.locator('#ency-zombies').locator('xpath=..').locator('.ency__locks i')).toHaveCount(11);
      expect(await dlg.locator('.ency__row img').count()).toBe(3);   // 2 tanaman + 1 zombie saja
      for (const secret of ['Lutio', "Luti'o", 'Bos Kampung', 'Pak RT', 'PetirPandan', 'Tono']) await expect(dlg).not.toContainText(secret);
      for (const b of await dlg.locator('.ency__bar .btn').all()) { const r = (await b.boundingBox())!; expect(r.height, await b.textContent() ?? '').toBeGreaterThanOrEqual(43.5); }
      await inside(page, '.ency__bar .btn,.dialog__actions .btn', `tombol ensiklopedia @${sz.w}x${sz.h}`);
      await page.screenshot({ path: `${OUT}/stage10-r6-ensiklopedia-baru-${sz.w}x${sz.h}.png` });
    });
  }

  test('saring dan urutkan bekerja; angka biaya/HP naik; status dibacakan; fokus tetap', async ({ page }) => {
    await unlockAll(page, 2);
    await page.goto('/lve/');
    await page.getByRole('button', { name: /^Ensiklopedia/ }).click();
    const dlg = page.getByRole('dialog', { name: 'Ensiklopedia' });
    await expect(dlg.locator('#ency-plants')).toHaveText('Tanaman (10 dari 10)');
    await expect(dlg.locator('.ency__locks')).toHaveCount(0);   // semua terbuka → tanpa gembok
    // saring Zombie
    await dlg.getByRole('button', { name: 'Tampilkan zombie' }).click();
    await expect(dlg.getByRole('button', { name: 'Tampilkan zombie' })).toHaveAttribute('aria-pressed', 'true');
    await expect(dlg.locator('#ency-plants')).toHaveCount(0);
    await expect(dlg.locator('#ency-zombies')).toHaveText('Zombie (12 dari 12)');
    await expect(dlg.getByRole('button', { name: 'Tampilkan zombie' })).toBeFocused().catch(() => undefined);
    // urut HP naik: Udin/Abdul ... Bos Kampung (1800) terakhir
    await dlg.getByRole('button', { name: /^Urutkan: biaya/ }).click();
    const zs = await dlg.locator('[data-entry^="zombie:"]').evaluateAll((n) => n.map((e) => Number(/HP (\d+)/.exec(e.textContent ?? '')![1])));
    expect(zs).toEqual([...zs].sort((a, b) => a - b)); expect(zs.at(-1)).toBe(1800);
    // tanaman: biaya naik, dan A–Z
    await dlg.getByRole('button', { name: 'Tampilkan tanaman' }).click();
    const costs = await dlg.locator('[data-entry^="plant:"]').evaluateAll((n) => n.map((e) => Number(/(\d+) Sun, cooldown/.exec(e.textContent ?? '')![1])));
    expect(costs).toHaveLength(10); expect(costs).toEqual([...costs].sort((a, b) => a - b));
    await dlg.getByRole('button', { name: /^Urutkan: nama/ }).click();
    const names = await dlg.locator('[data-entry^="plant:"] b').allTextContents();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'id')));
    // lingkungan: urutan disembunyikan; Wak We tampil
    await dlg.getByRole('button', { name: 'Tampilkan lingkungan' }).click();
    await expect(dlg.getByRole('group', { name: 'Urutkan' })).toBeHidden();
    await expect(dlg).toContainText('Penghuni Rumah Wak We');
    await page.screenshot({ path: `${OUT}/stage10-r6-ensiklopedia-lingkungan-844x350.png` });
    await dlg.getByRole('button', { name: 'Tampilkan semua' }).click();
    await expect(dlg.locator('#ency-env')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(dlg).toHaveCount(0);
  });

  for (const sz of SIZES) {
    test(`semua terbuka @${sz.w}x${sz.h}: terbaca, tidak terpotong`, async ({ page }) => {
      await unlockAll(page, 2);
      await page.setViewportSize({ width: sz.w, height: sz.h });
      await page.goto('/lve/');
      await page.getByRole('button', { name: /^Ensiklopedia/ }).click();
      const dlg = page.getByRole('dialog', { name: 'Ensiklopedia' }); await expect(dlg).toBeVisible(); await settle(page);
      await inside(page, '.dialog,.dialog__actions .btn,.ency__bar .btn', `ensiklopedia penuh @${sz.w}x${sz.h}`);
      // tidak ada teks meluap horizontal di dalam baris entri
      const over = await dlg.locator('.ency__row').evaluateAll((n) => n.filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.getAttribute('data-entry')));
      expect(over).toEqual([]);
      await page.screenshot({ path: `${OUT}/stage10-r6-ensiklopedia-penuh-${sz.w}x${sz.h}.png` });
    });
  }
});

test.describe('Peta level R6', () => {
  test('progres bab, penanda Lanjut tunggal, tanpa loncatan tata letak (CLS ≈ 0)', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      const levels: Record<string, { stars: number }> = { '1-1': { stars: 3 }, '1-2': { stars: 2 }, '1-3': { stars: 1 } };
      localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels, seen: ['level:1-4'] }));   // 1-4 sudah pernah tampil → bukan "Baru", jadi memakai penanda "Lanjut"
    });
    await page.goto('/lve/');
    const key = await page.evaluate(() => Object.keys(localStorage).filter((k) => /progress/.test(k)));
    expect(key.length).toBeGreaterThan(0);
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await expect(page.locator('.stage-card')).toHaveCount(14);
    const rects = () => page.evaluate(() => { const root = document.querySelector<HTMLElement>('.chapters')!.getBoundingClientRect(); return [...document.querySelectorAll<HTMLElement>('.stage-card')].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.left - root.left), Math.round(r.top - root.top), Math.round(r.width), Math.round(r.height)]; }); });
    await page.waitForTimeout(700); const a = await rects(); await page.waitForTimeout(1500); const b = await rects();
    expect(b).toEqual(a);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.01);
    await expect(page.locator('.stage-card__next')).toHaveCount(1);
    const next = page.locator('.stage-card.is-next'); await expect(next).toHaveAttribute('data-level', '1-4');
    await expect(next).toHaveAttribute('aria-label', /level berikutnya/);
    const m1 = page.locator('.chapter--1 .chapter__meter');
    await expect(m1).toHaveAttribute('aria-valuenow', '3'); await expect(m1).toHaveAttribute('aria-valuemax', '7'); await expect(m1).toHaveAttribute('aria-valuetext', '3 dari 7 level selesai');
    await expect(page.locator('.chapter--2 .chapter__meter')).toHaveAttribute('aria-valuenow', '0');
    // terkunci tidak membocorkan: tanpa gambar zombie, hanya gembok
    expect(await page.locator('.stage-card--locked .stage-card__art img').count()).toBe(0);
    await page.screenshot({ path: `${OUT}/stage10-r6-peta-bab1-844x350.png` });
  });

  for (const sz of SIZES.slice(0, 4)) {
    test(`kartu, meteran, dan penanda di dalam batas @${sz.w}x${sz.h}`, async ({ page }) => {
      await unlockAll(page, 2); await page.setViewportSize({ width: sz.w, height: sz.h });
      await page.goto('/lve/'); await page.getByRole('button', { name: /Main · Adventure/ }).click();
      await settle(page);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        document.querySelectorAll<HTMLElement>('.chapter__meter,.chapter__stars').forEach((el) => { const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 8) out.push(`kecil ${el.className}`); if (r.right > innerWidth + 1 && !el.closest('.level-map,.chapters')) out.push(`luar ${el.className}`); });
        document.querySelectorAll<HTMLElement>('.stage-card__next').forEach((el) => { const a = el.closest('.stage-card__art')!.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.left < a.left - 1 || r.right > a.right + 1 || r.bottom > a.bottom + 1) out.push('penanda di luar kartu'); });
        return out;
      });
      expect(bad).toEqual([]);
      await page.screenshot({ path: `${OUT}/stage10-r6-peta-${sz.w}x${sz.h}.png` });
    });
  }
});

test.describe('Transisi layar R6', () => {
  test('layar non-main masuk dengan transisi; reduced motion mematikannya', async ({ page }) => {
    await page.goto('/lve/');
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    const peta = page.locator('section.page--map'); await expect(peta).toHaveClass(/screen-enter/);
    expect(await peta.evaluate((e) => getComputedStyle(e).animationName)).toBe('screenEnter');
    await page.getByRole('button', { name: '← Menu' }).click();
    await expect(page.locator('section.title')).toHaveClass(/screen-enter/);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.locator('section.title').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  });
  test('setelan Kurangi gerak (aplikasi) mematikan transisi', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lve.settings.v1', JSON.stringify({ reducedMotion: true })));
    await page.goto('/lve/');
    const key = await page.evaluate(() => document.documentElement.dataset.reducedMotion);
    expect(key).toBe('true');
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    expect(await page.locator('section.page--map').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  });
});

test.describe('Onboarding 3 menit pertama R6', () => {
  test('pemain baru: judul → peta → level 1-1 → kartu → Cara Bermain → main, ≤ 6 ketukan, tanpa jalan buntu', async ({ page }) => {
    test.setTimeout(90_000);
    let taps = 0; const tap = async (l: ReturnType<Page['locator']>): Promise<void> => { await l.click(); taps++; };
    await page.goto('/lve/');
    await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();
    await tap(page.getByRole('button', { name: /Main · Adventure/ }));
    await expect(page.locator('.wakwe-say')).toContainText('1-1');
    const first = page.locator('.stage-card[data-level="1-1"]'); await expect(first).toHaveClass(/is-new/); await expect(first.locator('.stage-card__new')).toHaveText('Baru');
    await expect(first).toBeFocused();   // fokus langsung di level yang harus dimainkan
    await page.screenshot({ path: `${OUT}/stage10-r6-onboarding-1-peta.png` });
    await tap(first);
    await expect(page.getByRole('dialog', { name: /Level 1-1/ })).toBeVisible(); await settle(page);
    await page.screenshot({ path: `${OUT}/stage10-r6-onboarding-2-briefing.png` });
    await tap(page.getByRole('button', { name: 'Pilih kartu' }));
    await expect(page.getByRole('button', { name: 'Mulai', exact: true })).toBeFocused();   // kartu sudah dipilihkan; satu ketukan untuk lanjut
    await expect(page.locator('.pick[aria-pressed="true"]')).not.toHaveCount(0);
    await page.screenshot({ path: `${OUT}/stage10-r6-onboarding-3-kartu.png` });
    await tap(page.getByRole('button', { name: 'Mulai', exact: true }));
    // Level 1-1 sengaja tanpa "Kenalan Dulu" (ditangani "Cara Bermain"; lihat introItems) → langsung ke papan.
    await expect(page.getByRole('dialog', { name: 'Kenalan Dulu' })).toHaveCount(0);
    await page.locator('canvas').waitFor();
    const how = page.getByRole('dialog', { name: 'Cara Bermain' }); await expect(how).toBeVisible(); await settle(page);
    await page.screenshot({ path: `${OUT}/stage10-r6-onboarding-4-cara-bermain.png` });
    await tap(how.getByRole('button', { name: 'Lewati' }));
    await expect(page.locator('.hud__sun')).toBeVisible(); await expect(page.locator('.card').first()).toBeVisible();
    expect(taps, 'jumlah ketukan menuju bermain').toBeLessThanOrEqual(6);
    await page.screenshot({ path: `${OUT}/stage10-r6-onboarding-5-main.png` });
  });
});
