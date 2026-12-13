import { test, expect, type Page } from '@playwright/test';
import { startStage, unlockAll } from './helpers06';

/** Stage 10 R2 — kotak tampil elemen kunci harus berada di dalam viewport pada beberapa ukuran landscape. */
const SIZES = [{ w: 844, h: 350 }, { w: 915, h: 412 }, { w: 800, h: 360 }, { w: 1280, h: 720 }];

async function inside(page: Page, selector: string, label: string): Promise<void> {
  const vp = page.viewportSize()!;
  const bad = await page.evaluate(([sel, w, h]) => {
    const out: string[] = [];
    document.querySelectorAll<HTMLElement>(sel as string).forEach((el) => {
      if (el.closest('[hidden]')) return;
      const r = el.getBoundingClientRect(); if (r.width === 0) return;
      if (r.left < -1 || r.top < -1 || r.right > (w as number) + 1 || r.bottom > (h as number) + 1) out.push(`${el.className} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    });
    return out;
  }, [selector, vp.width, vp.height] as const);
  expect(bad, `${label} di luar viewport`).toEqual([]);
}

for (const s of SIZES) {
  test.describe(`${s.w}x${s.h}`, () => {
    test.use({ viewport: { width: s.w, height: s.h } });

    test('pilih kartu: ceklis dan bayangan tidak terpotong', async ({ page }) => {
      await unlockAll(page);
      await page.goto('/lve/');
      await page.getByRole('button', { name: /Main · Adventure/ }).click();
      await page.locator('.stage-card').first().click();
      await page.getByRole('button', { name: 'Pilih kartu' }).click();
      await page.locator('.pick').nth(1).click();
      await inside(page, '.cards__start, .page__head .btn, .pick', 'kartu');
      const grid = await page.locator('.cards-grid').boundingBox();
      const chk = await page.locator('.pick.is-picked .pick__check').first().boundingBox();
      expect(chk!.y).toBeGreaterThanOrEqual(grid!.y - 0.5);          // ceklis tidak lewat tepi atas daftar
      await page.screenshot({ path: `docs/qa-screenshots/stage10-r2-kartu-${s.w}x${s.h}.png` });
    });

    test('banner gelombang hilang sendiri dan HUD di dalam layar', async ({ page }) => {
      await startStage(page, undefined, '?qa=fx');
      await inside(page, '.hud, .topright, .banner, .toast', 'HUD');
      // Regresi: banner/toast ber-atribut hidden harus benar-benar tidak tampil (dulu display:inline-flex menimpanya).
      const disp = await page.evaluate(() => {
        const host = document.querySelector('.play__field')!;
        const mk = (c: string) => { const e = document.createElement('div'); e.className = c; e.hidden = true; host.append(e); const d = getComputedStyle(e).display; e.remove(); return d; };
        return [mk('banner banner--ok'), mk('banner banner--big'), mk('toast')];
      });
      expect(disp).toEqual(['none', 'none', 'none']);
      await page.screenshot({ path: `docs/qa-screenshots/stage10-r2-main-${s.w}x${s.h}.png` });
    });
  });
}
