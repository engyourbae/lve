import { test, expect } from '@playwright/test';
import { unlockAll } from './helpers06';

/** Stage 08 Bagian 0 — peta level, briefing, dan pilih kartu di landscape pendek: tombol ≥ 48px, tidak ada yang terpotong. */
for (const [w, h] of [[844, 350], [800, 360], [915, 412]] as const) {
  test(`peta level → briefing → pilih kartu ${w}×${h}: tombol ≥ 48px dan tombol aksi terlihat`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await unlockAll(page);
    await page.goto('/lve/');
    await page.getByRole('button', { name: /Main · Adventure/ }).click();

    const big = async (sel: string, label: string): Promise<void> => {
      for (const el of await page.locator(sel).all()) {
        const r = (await el.boundingBox())!;
        expect(r.height, `${label} tinggi`).toBeGreaterThanOrEqual(47.5);
        expect(r.width, `${label} lebar`).toBeGreaterThanOrEqual(47.5);
      }
    };
    await big('.page__head .btn', 'tombol Menu');
    // peta: halaman tidak menggulung vertikal, kartu level utuh di dalam layar
    const noVScroll = await page.evaluate(() => { const p = document.querySelector('.page')!; return p.scrollHeight <= p.clientHeight + 1; });
    expect(noVScroll, 'peta level tidak boleh menggulung vertikal').toBe(true);
    for (const el of await page.locator('.stage-card').all()) {
      const r = (await el.boundingBox())!;
      expect(r.y + r.height, 'kartu level terpotong bawah').toBeLessThanOrEqual(h + 0.5);
    }

    await page.locator('.stage-card').nth(3).click();
    await page.waitForTimeout(500);   // tunggu animasi pop dialog (skala) selesai sebelum mengukur
    await big('.dialog__actions .btn', 'tombol briefing');
    const act = (await page.getByRole('button', { name: 'Pilih kartu' }).boundingBox())!;
    expect(act.y + act.height, 'Pilih kartu masuk layar').toBeLessThanOrEqual(h);
    await page.getByRole('button', { name: 'Pilih kartu' }).click();

    await big('.page__head .btn, .cards__start', 'tombol pilih kartu');
    const start = (await page.locator('.cards__start').boundingBox())!;
    expect(start.y + start.height, 'Mulai masuk layar').toBeLessThanOrEqual(h);
    for (const el of await page.locator('.pick').all()) {
      const r = (await el.boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(47.5);
      expect(r.y + r.height, 'kartu pilihan terpotong').toBeLessThanOrEqual(h);
    }
  });
}
