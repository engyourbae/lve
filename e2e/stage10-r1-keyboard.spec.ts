import { test, expect, type Page } from '@playwright/test';

/**
 * Stage 10 R1 — alur penuh HANYA dengan keyboard (Tab / Shift+Tab / Enter / Spasi / Esc / panah / pintasan game).
 * Tidak ada klik atau sentuh sama sekali. Menanam di papan (canvas) belum punya jalur keyboard: dicatat sebagai keterbatasan.
 */
const key = (page: Page, k: string, n = 1) => (async () => { for (let i = 0; i < n; i++) await page.keyboard.press(k); })();
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a ? `${a.tagName.toLowerCase()}|${a.getAttribute('aria-label') ?? ''}|${(a.textContent ?? '').trim().slice(0, 40)}` : 'none'; });
const inDialog = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('.overlay'));
const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a.effect?.getComputedTiming().iterations ?? 1) !== Infinity).map((a) => a.finished.catch(() => undefined)))).then(() => page.waitForTimeout(120));

/** Fokus terjebak: Tab (maju dan mundur) lebih banyak dari jumlah kontrol tidak pernah keluar dari dialog; latar inert. */
async function expectTrapped(page: Page): Promise<void> {
  await expect(page.locator('#app')).toHaveAttribute('inert', '');
  const n = await page.locator('.overlay button:visible, .overlay textarea:visible, .overlay input:visible').count();
  for (let i = 0; i < n + 3; i++) { await key(page, 'Tab'); expect(await inDialog(page), `Tab ${i + 1}`).toBe(true); }
  for (let i = 0; i < n + 3; i++) { await key(page, 'Shift+Tab'); expect(await inDialog(page), `Shift+Tab ${i + 1}`).toBe(true); }
}

test('keyboard saja: judul → peta → kartu → Cara Bermain → main → jeda → keluar', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/lve/');
  // Judul: fokus awal di "Main · Adventure"; urutan Tab menu
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();
  const order: string[] = [];
  for (let i = 0; i < 6; i++) { await key(page, 'Tab'); order.push((await active(page)).split('|')[2]!); }
  expect(order.join(',')).toMatch(/Survival.*Challenge.*Ensiklopedia.*Pemain Lokal.*Pengaturan.*Kredit/);
  await key(page, 'Shift+Tab', 6);
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();

  // Peta: fokus ke level pertama yang terbuka; Enter membuka briefing
  await key(page, 'Enter');
  await expect(page.getByRole('heading', { name: 'Peta Level' })).toBeVisible();
  await expect(page.locator('.stage-card[data-status="open"]').first()).toBeFocused();
  await key(page, 'Enter');
  const brief = page.getByRole('dialog', { name: /Level 1-1/ });
  await expect(brief).toBeVisible();
  await settle(page);
  await expect(page.getByRole('button', { name: 'Pilih kartu' })).toBeFocused();
  await expectTrapped(page);
  // Esc menutup dan fokus kembali ke kartu level
  await key(page, 'Escape');
  await expect(brief).toBeHidden();
  await expect(page.locator('.stage-card[data-status="open"]').first()).toBeFocused();
  await key(page, 'Enter');
  await settle(page);
  await key(page, 'Enter'); // Pilih kartu (autofokus)

  // Pilih kartu: fokus di Mulai; Shift+Tab ke kartu; Spasi/Enter memilih-lepas
  await expect(page.getByRole('heading', { name: /Pilih Kartu/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mulai', exact: true })).toBeFocused();
  await key(page, 'Shift+Tab');
  const pickBtn = page.locator('.pick').last();
  await expect(pickBtn).toBeFocused();
  const before = await pickBtn.getAttribute('aria-pressed');
  await key(page, 'Space');
  expect(await pickBtn.getAttribute('aria-pressed')).not.toBe(before);
  await key(page, 'Enter');
  expect(await pickBtn.getAttribute('aria-pressed')).toBe(before);
  await key(page, 'Tab'); // kembali ke Mulai
  await expect(page.getByRole('button', { name: 'Mulai', exact: true })).toBeFocused();
  await key(page, 'Enter');

  // Cara Bermain (tutorial pertama): Lanjut ×4 lalu selesai
  const tut = page.getByRole('dialog', { name: 'Cara Bermain' });
  await expect(tut).toBeVisible({ timeout: 20000 });
  await settle(page);
  await expectTrapped(page);
  for (let g = 0; g < 6 && (await tut.isVisible()); g++) { await tut.locator('.btn--primary').focus(); await key(page, 'Enter'); await page.waitForTimeout(150); }
  await expect(tut).toBeHidden();
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(1200);

  // Main: pintasan game
  await key(page, '1');
  await expect(page.locator('.card').first()).toHaveAttribute('aria-pressed', 'true');
  await key(page, 'Escape'); // membatalkan pilihan, bukan menjeda
  await expect(page.locator('.card').first()).toHaveAttribute('aria-pressed', 'false');
  await key(page, 'x');
  await expect(page.locator('.shovel')).toHaveAttribute('aria-pressed', 'true');
  await key(page, 'x');
  await expect(page.locator('.shovel')).toHaveAttribute('aria-pressed', 'false');
  await key(page, 's');

  // Jeda lewat keyboard
  await key(page, 'p');
  const pause = page.getByRole('dialog', { name: 'Jeda' });
  await expect(pause).toBeVisible();
  await settle(page);
  await expect(pause.getByRole('button', { name: 'Lanjut' })).toBeFocused();
  await page.screenshot({ path: 'docs/qa-screenshots/stage10-r1-fokus-jeda-844x350.png' });
  await expectTrapped(page);
  // Keluar ke menu → konfirmasi → Esc kembali ke menu Jeda (perbaikan R1), lalu keluar sungguhan
  await pause.getByRole('button', { name: 'Keluar ke menu' }).focus();
  await key(page, 'Enter');
  const conf = page.getByRole('dialog', { name: 'Keluar ke menu?' });
  await expect(conf).toBeVisible();
  await settle(page);
  await expect(conf.getByRole('button', { name: 'Batal' })).toBeFocused();
  await key(page, 'Escape');
  await expect(page.getByRole('dialog', { name: 'Jeda' })).toBeVisible();
  await settle(page);
  await page.getByRole('dialog', { name: 'Jeda' }).getByRole('button', { name: 'Keluar ke menu' }).focus();
  await key(page, 'Enter');
  await settle(page);
  await conf.getByRole('button', { name: 'Keluar' }).focus();
  await key(page, 'Enter');
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();
  expect(errors).toEqual([]);
});

test('keyboard saja: Pengaturan, Ekspor, Impor (galat), Reset, Ensiklopedia, Pemain Lokal, Kredit', async ({ page }) => {
  test.setTimeout(100000);
  await page.goto('/lve/');
  const trigger = page.locator('#settings-trigger');
  await trigger.focus();
  await key(page, 'Enter');
  await expect(page.locator('#settings-panel')).toBeVisible();
  // Panel: slider (panah), kotak centang (Spasi), select (panah), Tab berputar
  const slider = page.locator('#settings-panel input[type=range]').first();
  await expect(slider).toBeFocused();
  await page.screenshot({ path: 'docs/qa-screenshots/stage10-r1-fokus-pengaturan-844x350.png' });
  const v0 = Number(await slider.inputValue());
  await key(page, 'ArrowLeft', 3);
  expect(Number(await slider.inputValue())).toBe(v0 - 3);
  const items = await page.locator('#settings-panel input:visible,#settings-panel select:visible,#settings-panel button:visible').count();
  for (let i = 0; i < items + 2; i++) { await key(page, 'Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('#settings-panel')), `Tab ${i}`).toBe(true); }
  const motion = page.getByLabel('Kurangi gerakan'); await motion.focus();
  const m0 = await motion.isChecked(); await key(page, 'Space'); expect(await motion.isChecked()).toBe(!m0); await key(page, 'Space');
  const lang = page.getByLabel('Bahasa'); await lang.focus(); await key(page, 'ArrowDown'); await key(page, 'ArrowUp');
  await key(page, 'Escape');
  await expect(page.locator('#settings-panel')).toBeHidden();
  await expect(trigger).toBeFocused();

  // Ekspor
  await key(page, 'Enter');
  await page.getByRole('button', { name: 'Ekspor' }).focus(); await key(page, 'Enter');
  const exp = page.getByRole('dialog', { name: 'Ekspor progres' }); await expect(exp).toBeVisible(); await settle(page);
  await expect(exp.getByRole('button', { name: 'Salin teks' })).toBeFocused();
  await expectTrapped(page);
  await key(page, 'Enter'); await expect(exp.getByRole('status')).not.toBeEmpty();
  await key(page, 'Escape'); await expect(exp).toBeHidden();
  await expect(trigger).toBeFocused();

  // Impor: teks rusak → pesan galat (role=alert), fokus kembali ke isian; Esc menutup
  await key(page, 'Enter');
  await page.getByRole('button', { name: 'Impor' }).focus(); await key(page, 'Enter');
  const imp = page.getByRole('dialog', { name: 'Impor progres' }); await expect(imp).toBeVisible(); await settle(page);
  await expectTrapped(page);
  const area = imp.getByRole('textbox'); await area.focus(); await page.keyboard.type('bukan progres');
  await imp.getByRole('button', { name: 'Impor' }).focus(); await key(page, 'Enter');
  await expect(imp.getByRole('alert')).not.toBeEmpty();
  await expect(area).toBeFocused(); await expect(area).toHaveAttribute('aria-invalid', 'true');
  await key(page, 'Escape'); await expect(imp).toBeHidden();

  // Reset: Batal berfokus awal; Esc menutup tanpa menghapus
  await trigger.focus(); await key(page, 'Enter');
  await page.getByRole('button', { name: 'Reset progres' }).focus(); await key(page, 'Enter');
  const rst = page.getByRole('dialog', { name: 'Reset progres?' }); await expect(rst).toBeVisible(); await settle(page);
  await expect(rst.getByRole('button', { name: 'Batal' })).toBeFocused();
  await expectTrapped(page);
  await key(page, 'Escape'); await expect(rst).toBeHidden();

  // Ensiklopedia dan Pemain Lokal dari judul
  await page.getByRole('button', { name: 'Ensiklopedia' }).focus(); await key(page, 'Enter');
  const ency = page.getByRole('dialog', { name: 'Ensiklopedia' }); await expect(ency).toBeVisible(); await settle(page);
  await expect(ency.getByRole('button', { name: 'Tutup' })).toBeFocused();
  await expectTrapped(page);
  await key(page, 'Escape'); await expect(page.getByRole('button', { name: 'Ensiklopedia' })).toBeFocused();
  await page.getByRole('button', { name: 'Pemain Lokal' }).focus(); await key(page, 'Enter');
  await expect(page.getByRole('dialog', { name: 'Pemain Lokal' })).toBeVisible(); await settle(page);
  await key(page, 'Enter'); // Tutup (autofokus)
  await expect(page.getByRole('dialog', { name: 'Pemain Lokal' })).toBeHidden();

  // Kredit dan kembali
  await page.getByRole('button', { name: 'Kredit' }).focus(); await key(page, 'Enter');
  await expect(page.getByRole('heading', { name: 'Kredit' })).toBeVisible();
  await expect(page.getByRole('button', { name: '← Kembali' })).toBeFocused();
  await key(page, 'Enter');
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();
});

test('keyboard saja: Survival dan Challenge (kartu terkunci tidak bisa diaktifkan, kembali dengan Enter)', async ({ page }) => {
  await page.goto('/lve/');
  await page.getByRole('button', { name: 'Survival' }).focus(); await key(page, 'Enter');
  await expect(page.getByRole('heading', { name: 'Survival' })).toBeVisible();
  await expect(page.locator('.survival-map .stage-card[data-status="open"]').first()).toBeFocused();
  await page.getByRole('button', { name: '← Menu' }).focus(); await key(page, 'Enter');
  await page.getByRole('button', { name: 'Challenge' }).focus(); await key(page, 'Enter');
  await expect(page.getByRole('heading', { name: 'Challenge' })).toBeVisible();
  await expect(page.getByRole('button', { name: '← Menu' })).toBeFocused(); // semua terkunci → fokus ke Kembali
  await key(page, 'Enter');
  await expect(page.getByRole('button', { name: /Main · Adventure/ })).toBeFocused();
});

test('keyboard saja: Kenalan Dulu (level 1-2): Lanjut, Kembali, Lewati, Esc', async ({ page }) => {
  test.setTimeout(100000);
  await page.addInitScript(() => { if (!localStorage.getItem('lve.progress.v1')) localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels: { '1-1': { stars: 2 } } })); });
  await page.goto('/lve/');
  await key(page, 'Enter'); // Main · Adventure
  await expect(page.locator('.stage-card[data-level="1-2"]')).toBeFocused();
  await key(page, 'Enter'); await settle(page); await key(page, 'Enter'); // briefing → Pilih kartu
  await expect(page.getByRole('button', { name: 'Mulai', exact: true })).toBeFocused();
  await key(page, 'Enter');
  const intro = page.getByRole('dialog', { name: 'Kenalan Dulu' });
  await expect(intro).toBeVisible(); await settle(page);
  await expectTrapped(page);
  await expect(intro.locator('.btn--primary')).toBeFocused();
  const first = await intro.locator('.intro__name').textContent();
  await key(page, 'Enter'); // Lanjut (bila lebih dari satu)
  const second = await intro.locator('.intro__name').textContent().catch(() => null);
  if (second && second !== first) { await intro.getByRole('button', { name: 'Kembali' }).focus(); await key(page, 'Enter'); expect(await intro.locator('.intro__name').textContent()).toBe(first); }
  await key(page, 'Escape'); // Esc membatalkan: kembali ke pilih kartu, tanpa memulai
  await expect(intro).toBeHidden();
  await expect(page.getByRole('heading', { name: /Pilih Kartu/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mulai', exact: true })).toBeFocused();
  await key(page, 'Enter'); await settle(page);
  await intro.getByRole('button', { name: 'Lewati' }).focus(); await key(page, 'Enter'); // Lewati → langsung main
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 });
});
