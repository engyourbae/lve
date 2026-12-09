import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { openDialog, confirmDialog } from '../src/app/ui/dialog';
import { PlantCard } from '../src/app/ui/PlantCard';
import { PLANTS } from '../src/game/data/plants';
import { titleScreen } from '../src/app/screens/title';
import { creditsScreen } from '../src/app/screens/credits';
import { stagesScreen } from '../src/app/screens/stages';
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
  const ctx: AppCtx = { shell, go: (n) => calls.push(n), play: (s) => calls.push(`play:${s.id}`) };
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
    expect(disabled).toHaveLength(3);
    expect(disabled.every((b) => b.getAttribute('aria-disabled') === 'true' && b.querySelector('.badge'))).toBe(true);
    expect(el.textContent).toContain('© 2026 engyourbae');
    expect(el.querySelector('img[alt="engyourbae"]')).not.toBeNull();
    (el.querySelector('.menu button') as HTMLElement).click();
    expect(calls).toEqual(['stages']);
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
  it('pilih lingkungan: 7 kartu, klik membuka briefing dengan efek lalu memulai', () => {
    const { ctx, calls } = mkApp();
    const el = stagesScreen(ctx).el; document.body.append(el);
    const cards = el.querySelectorAll<HTMLButtonElement>('.stage-card');
    expect(cards).toHaveLength(7);
    cards[3]!.click();
    expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('Efek lingkungan');
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Mulai pratinjau') as HTMLElement).click();
    expect(calls).toEqual(['play:s4']);
  });
  it('router: berpindah layar, memanggil destroy, mengatur kelas app--play', () => {
    const { shell } = mkApp();
    const destroy = vi.fn();
    const mk = (cls: string) => () => ({ el: Object.assign(document.createElement('div'), { className: cls }), destroy });
    const app = new App(shell, { title: mk('a'), stages: mk('b'), credits: mk('c'), play: mk('d') });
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
