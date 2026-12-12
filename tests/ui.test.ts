import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { openDialog, confirmDialog } from '../src/app/ui/dialog';
import { PlantCard } from '../src/app/ui/PlantCard';
import { PLANTS } from '../src/game/data/plants';
import { titleScreen } from '../src/app/screens/title';
import { creditsScreen } from '../src/app/screens/credits';
import { stagesScreen } from '../src/app/screens/stages';
import { cardsScreen } from '../src/app/screens/cards';
import { survivalScreen } from '../src/app/screens/survival';
import { survivalLevel } from '../src/game/data/survival';
import { LEVELS } from '../src/game/data/levels';
import { App, type AppCtx } from '../src/app/router';
import { buildShell } from '../src/app/shell';
import { TypedEmitter } from '../src/game/events';
import { SettingsStore } from '../src/app/settings';

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

describe('dialog', () => {
  it('modal: fokus masuk, latar inert, Escape menutup dan fokus kembali', () => {
    const opener = document.createElement('button'); document.body.append(opener); opener.focus();
    const h = openDialog({ title: 'Tes', body: 'isi', actions: [{ label: 'OK', kind: 'primary', autofocus: true }] });
    const dlg = document.querySelector('[role=dialog]')!;
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById('app')!.hasAttribute('inert')).toBe(true);
    expect(document.activeElement?.textContent).toBe('OK');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(document.getElementById('app')!.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(opener);
    h.close(); // idempoten
  });
  it('Tab berputar di dalam dialog', () => {
    openDialog({ title: 'T', body: 'x', actions: [{ label: 'A' }, { label: 'B' }] });
    const [a, b] = Array.from(document.querySelectorAll<HTMLButtonElement>('.dialog__actions button'));
    b!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(a);
  });
  it('confirm: konfirmasi memanggil callback, batal tidak', () => {
    const fn = vi.fn();
    confirmDialog({ title: 'Yakin?', message: 'm', confirmLabel: 'Ya', onConfirm: fn });
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Batal') as HTMLElement).click();
    expect(fn).not.toHaveBeenCalled();
    confirmDialog({ title: 'Yakin?', message: 'm', confirmLabel: 'Ya', onConfirm: fn });
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Ya') as HTMLElement).click();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('PlantCard', () => {
  it('status: ready → disabled (Sun kurang) → selected, dan aria sesuai', () => {
    const act = vi.fn();
    const lutio = PLANTS.find((p) => p.id === 'lutio')!;
    const c = new PlantCard(lutio, 9, act);
    c.setSun(200);
    expect(c.state).toBe('disabled'); expect(c.el.getAttribute('aria-disabled')).toBe('true'); expect(c.available).toBe(false);
    c.setSun(500);
    expect(c.state).toBe('ready'); expect(c.available).toBe(true);
    c.setSelected(true);
    expect(c.state).toBe('selected'); expect(c.el.getAttribute('aria-pressed')).toBe('true');
    c.el.click(); expect(act).toHaveBeenCalledWith(c);
    expect(c.el.textContent).toContain("Luti'o");
    expect(c.el.textContent).toContain(String(lutio.provisionalCost));
  });
  it('indikator cooldown dibatasi 0..1', () => {
    const c = new PlantCard(PLANTS[0]!, 0, () => undefined);
    c.setCooldownFraction(5); expect(c.el.querySelector<HTMLElement>('.card__cd')!.style.getPropertyValue('--cd')).toBe('1');
    c.setCooldownFraction(-3); expect(c.el.querySelector<HTMLElement>('.card__cd')!.style.getPropertyValue('--cd')).toBe('0');
  });
});

function mkApp() {
  const root = document.getElementById('app')!;
  const shell = buildShell(root);
  const calls: string[] = [];
  const ctx: AppCtx = { shell, go: (n) => calls.push(n), pick: (l) => calls.push(`pick:${l.id}`), play: (r) => calls.push(`play:${r.level.id}:${r.map.loadout.join(',')}`) };
  return { shell, ctx, calls };
}

describe('layar', () => {
  it('judul: menu lengkap; fitur belum ada dinonaktifkan jujur; copyright & logo tampil', () => {
    const { ctx, calls } = mkApp();
    const el = titleScreen(ctx).el;
    document.body.append(el);
    const labels = Array.from(el.querySelectorAll('.menu button')).map((b) => b.firstChild?.textContent);
    expect(labels).toEqual(['Main · Adventure', 'Survival', 'Challenge', 'Ensiklopedia', 'Pemain Lokal', 'Pengaturan', 'Kredit']);
    const disabled = Array.from(el.querySelectorAll<HTMLButtonElement>('.menu button[disabled]'));
    expect(disabled).toHaveLength(1); // hanya Challenge; Survival (Stage 08) dan Ensiklopedia sudah aktif
    expect(disabled[0]!.textContent).toContain('Challenge');
    expect(disabled.every((b) => b.getAttribute('aria-disabled') === 'true' && b.querySelector('.badge'))).toBe(true);
    expect(el.textContent).toContain('© 2026 engyourbae');
    expect(el.querySelector('img[alt="engyourbae"]')).not.toBeNull();
    (el.querySelector('.menu button') as HTMLElement).click();
    expect(calls).toEqual(['stages']);
    (Array.from(el.querySelectorAll<HTMLButtonElement>('.menu button')).find((b) => b.textContent?.startsWith('Survival'))!).click();
    expect(calls).toEqual(['stages', 'survival']);
  });
  it('menu Pengaturan membuka dropdown pengaturan', () => {
    const { ctx, shell } = mkApp();
    const el = titleScreen(ctx).el; document.body.append(el);
    (Array.from(el.querySelectorAll<HTMLButtonElement>('.menu button')).find((b) => b.textContent?.startsWith('Pengaturan'))!).click();
    expect(shell.settings.expanded).toBe(true);
  });
  it('kredit memuat developer, pemilik rumah, copyright', () => {
    const { ctx } = mkApp();
    const t = creditsScreen(ctx).el.textContent!;
    expect(t).toContain('engyourbae'); expect(t).toContain('Wak We'); expect(t).toContain('© 2026 engyourbae');
  });
  it('peta level: 14 kartu (2 bab × 7); hanya 1-1 terbuka di progres baru; klik membuka briefing lalu layar pilih kartu', () => {
    const { ctx, calls } = mkApp();
    const el = stagesScreen(ctx).el; document.body.append(el);
    const cards = el.querySelectorAll<HTMLButtonElement>('.stage-card');
    expect(cards).toHaveLength(14);
    expect(Array.from(cards).map((c) => c.dataset.status)).toEqual(['open', ...Array<string>(13).fill('locked')]);
    expect(cards[1]!.disabled).toBe(true);
    cards[0]!.click();
    expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('Efek lingkungan');
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Pilih kartu') as HTMLElement).click();
    expect(calls).toEqual(['pick:1-1']);
  });
  it('peta level: level yang selesai membuka berikutnya dan menampilkan bintang', () => {
    const { ctx, shell } = mkApp();
    shell.progress.win('1-1', 0, 0, 100);
    const el = stagesScreen(ctx).el; document.body.append(el);
    const cards = el.querySelectorAll<HTMLButtonElement>('.stage-card');
    expect(cards[0]!.dataset.status).toBe('done'); expect(cards[1]!.dataset.status).toBe('open'); expect(cards[2]!.dataset.status).toBe('locked');
    expect(cards[0]!.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 dari 3 bintang');
  });
  it('peta level: dua bab dengan pemisah, bintang per bab, bab 2 terkunci sampai 1-7 selesai', () => {
    const { ctx, shell } = mkApp();
    for (let i = 1; i <= 6; i++) shell.progress.win(`1-${i}`, 0, 0, 100);
    let el = stagesScreen(ctx).el; document.body.append(el);
    expect(el.querySelectorAll('.chapter')).toHaveLength(2);
    expect(el.querySelectorAll('.stage-card')).toHaveLength(14);
    expect(el.querySelector<HTMLElement>('[data-level="2-1"]')!.dataset.status).toBe('locked');
    expect(el.querySelector('[data-level="2-1"]')!.textContent).toContain('1-7');
    const heads = Array.from(el.querySelectorAll('.chapter__head h3')).map((n) => n.textContent);
    expect(heads[0]).toContain('Bab 1'); expect(heads[1]).toContain('Bab 2');
    expect(el.querySelector('.chapter--1 .chapter__stars')!.textContent).toBe('★ 18 / 21');
    expect(el.querySelector('.chapter--2 .chapter__stars')!.textContent).toBe('★ 0 / 21');
    document.body.innerHTML = '<div id="app"></div>';
    shell.progress.win('1-7', 0, 0, 100); shell.progress.win('2-1', 0, 0, 200);
    el = stagesScreen(ctx).el; document.body.append(el);
    expect(el.querySelector<HTMLElement>('[data-level="2-1"]')!.dataset.status).toBe('done');
    expect(el.querySelector<HTMLElement>('[data-level="2-2"]')!.dataset.status).toBe('open');
    expect(el.querySelector('.chapter--2 .chapter__stars')!.textContent).toBe('★ 3 / 21');
    expect(el.querySelector('.page__head .badge')!.textContent).toBe('★ 24 / 42');
  });
  it('pilih kartu: pilihan awal terisi, ketuk melepas/memilih, batas maxCards, Mulai membawa kartu terpilih', () => {
    const { ctx, calls } = mkApp();
    const lv = LEVELS[1]!; // 1-2: 3 tanaman terbuka, maksimal 3 kartu
    const el = cardsScreen(ctx, lv).el; document.body.append(el);
    const picks = el.querySelectorAll<HTMLButtonElement>('.pick');
    expect(picks).toHaveLength(3);
    expect(Array.from(picks).every((b) => b.getAttribute('aria-pressed') === 'true')).toBe(true);
    picks[2]!.click(); expect(picks[2]!.getAttribute('aria-pressed')).toBe('false');
    expect(el.querySelector('[role=status].badge')!.textContent).toBe('Kartu 2 / 3');
    const start = el.querySelector<HTMLButtonElement>('.cards__start')!;
    start.click(); expect(calls).toEqual([]);   // pengenalan PakuPerisai/Udin muncul dulu (lihat polish.test.ts)
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Lewati') as HTMLElement).click();
    expect(calls).toEqual(['play:1-2:suryasprout,barabiji']);
    for (const b of Array.from(picks)) if (b.getAttribute('aria-pressed') === 'true') b.click();
    expect(start.disabled).toBe(true);
  });
  it('Survival: hanya lingkungan yang sudah dibuka bisa dipilih; rekor tampil; klik membawa ke pilih kartu level semu', () => {
    const { ctx, calls, shell } = mkApp();
    let el = survivalScreen(ctx).el; document.body.append(el);
    let cards = el.querySelectorAll<HTMLButtonElement>('.stage-card');
    expect(cards).toHaveLength(7);
    expect(Array.from(cards).map((c) => c.dataset.status)).toEqual(['open', ...Array<string>(6).fill('locked')]);
    expect(cards[1]!.disabled).toBe(true); expect(cards[1]!.textContent).toContain('1-1');
    expect(cards[0]!.textContent).toContain('Belum ada rekor');
    cards[0]!.click(); expect(calls).toEqual(['pick:S-s1']);
    document.body.innerHTML = '<div id="app"></div>';
    shell.progress.win('1-1', 0, 0, 100); shell.progress.survival('s1', { waves: 12, kills: 87 });
    el = survivalScreen(ctx).el; document.body.append(el);
    cards = el.querySelectorAll<HTMLButtonElement>('.stage-card');
    expect(Array.from(cards).map((c) => c.dataset.status)).toEqual(['open', 'open', ...Array<string>(5).fill('locked')]);
    expect(cards[0]!.textContent).toContain('Rekor: gelombang 12 · 87 zombie');
    expect(cards[0]!.getAttribute('aria-label')).toContain('gelombang 12');
    expect(el.querySelector('.page__head .btn, .page__head button')!.textContent).toContain('Menu');
  });
  it('pilih kartu Survival: judul tanpa id level, tombol kembali ke Survival, peta endless dengan kartu terpilih', () => {
    const { ctx, calls } = mkApp();
    const lv = survivalLevel('s1', (id) => id !== '1-1');
    const el = cardsScreen(ctx, lv).el; document.body.append(el);
    expect(el.querySelector('h2')!.textContent).toContain('Survival');
    const back = el.querySelector<HTMLButtonElement>('.page__head button')!;
    expect(back.textContent).toContain('Survival'); back.click(); expect(calls).toEqual(['survival']);
    el.querySelector<HTMLButtonElement>('.cards__start')!.click();
    expect(calls[1]).toBe('play:S-s1:suryasprout,barabiji');
  });
  it('router: berpindah layar, memanggil destroy, mengatur kelas app--play', () => {
    const { shell } = mkApp();
    const destroy = vi.fn();
    const mk = (cls: string) => () => ({ el: Object.assign(document.createElement('div'), { className: cls }), destroy });
    const app = new App(shell, { title: mk('a'), stages: mk('b'), survival: mk('f'), cards: mk('e'), credits: mk('c'), play: mk('d') });
    app.show('title'); expect(shell.screenHost.querySelector('.a')).not.toBeNull();
    app.show('play'); expect(destroy).toHaveBeenCalledTimes(1);
    expect(shell.root.classList.contains('app--play')).toBe(true);
    app.show('credits'); expect(shell.root.classList.contains('app--play')).toBe(false);
    expect(shell.screenHost.children).toHaveLength(1);
  });
});

describe('util', () => {
  it('TypedEmitter: on/emit/unsubscribe', () => {
    const e = new TypedEmitter<{ a: number }>(); const got: number[] = [];
    const off = e.on('a', (n) => got.push(n)); e.emit('a', 1); off(); e.emit('a', 2);
    expect(got).toEqual([1]);
  });
  it('pengaturan: screenShake default aktif dan dapat diubah', () => {
    const s = new SettingsStore(); expect(s.get().screenShake).toBe(true);
    s.set('screenShake', false); expect(s.get().screenShake).toBe(false);
  });
});
