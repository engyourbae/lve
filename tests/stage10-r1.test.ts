import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { confirmDialog, openDialog } from '../src/app/ui/dialog';
import { SettingsPanel } from '../src/app/SettingsPanel';
import { SettingsStore } from '../src/app/settings';

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

describe('R1 — dialog: Esc/klik luar vs tombol', () => {
  it('konfirmasi: Esc memanggil onCancel (kembali ke menu sebelumnya); Konfirmasi tidak', () => {
    const cancel = vi.fn(), ok = vi.fn();
    confirmDialog({ title: 'T', message: 'm', confirmLabel: 'Ya', onConfirm: ok, onCancel: cancel });
    esc();
    expect(cancel).toHaveBeenCalledTimes(1); expect(ok).not.toHaveBeenCalled();
    expect(document.querySelector('.overlay')).toBeNull();
    confirmDialog({ title: 'T', message: 'm', confirmLabel: 'Ya', onConfirm: ok, onCancel: cancel });
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Ya') as HTMLElement).click();
    expect(ok).toHaveBeenCalledTimes(1); expect(cancel).toHaveBeenCalledTimes(1);
  });
  it('konfirmasi: tombol Batal memanggil onCancel tepat sekali (bukan dua kali)', () => {
    const cancel = vi.fn();
    confirmDialog({ title: 'T', message: 'm', confirmLabel: 'Ya', onConfirm: () => undefined, onCancel: cancel });
    (Array.from(document.querySelectorAll('.dialog__actions button')).find((b) => b.textContent === 'Batal') as HTMLElement).click();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
  it('onDismiss hanya dipanggil oleh Esc/klik luar, tidak oleh tombol aksi; dialog tak-dapat-ditutup mengabaikan Esc', () => {
    const dismiss = vi.fn();
    openDialog({ title: 'A', body: 'x', onDismiss: dismiss, actions: [{ label: 'OK', autofocus: true }] });
    (document.querySelector('.dialog__actions button') as HTMLElement).click();
    expect(dismiss).not.toHaveBeenCalled();
    openDialog({ title: 'B', body: 'x', onDismiss: dismiss, actions: [{ label: 'OK' }] });
    document.querySelector('.overlay')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(dismiss).toHaveBeenCalledTimes(1);
    openDialog({ title: 'C', body: 'x', dismissible: false, onDismiss: dismiss, actions: [{ label: 'OK' }] });
    esc(); expect(dismiss).toHaveBeenCalledTimes(1); expect(document.querySelector('.overlay')).not.toBeNull();
  });
});

describe('R1 — Pengaturan', () => {
  it('opsi English tidak bisa dipilih (belum ada terjemahan) dan tombol Tutup memakai gaya tombol ≥ 44px', () => {
    const panel = new SettingsPanel(new SettingsStore());
    const en = panel.root.querySelector<HTMLOptionElement>('option[value="en"]')!;
    expect(en.disabled).toBe(true); expect(en.textContent).toMatch(/belum tersedia/);
    expect(panel.root.querySelector('.settings__close')!.classList.contains('btn')).toBe(true);
  });
  it('dokumen selalu berbahasa id selama teks hanya Bahasa Indonesia', () => {
    expect(readFileSync('src/main.ts', 'utf8')).toMatch(/documentElement\.lang = 'id'/);
  });
});

describe('R1 — kontras: token dan pasangan yang diperbaiki', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const tok = (n: string) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))![1]!;
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  it('peran kartu Kenalan Dulu: emas-kertas di atas kertas ≥ 4.5:1', () => {
    expect(ratio(tok('c-paper-gold'), tok('c-paper'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(tok('c-paper-gold'), tok('c-paper-2'))).toBeGreaterThanOrEqual(4.5);
    expect(readFileSync('src/styles/stage08.css', 'utf8')).toMatch(/\.intro__role\{[^}]*var\(--c-paper-gold\)/);
  });
  it('papan kayu HUD: teks krem di atas awal gradasi kayu ≥ 4.5:1; teks Cabut di atas dasar sekop ≥ 4.5:1', () => {
    const play = readFileSync('src/styles/play.css', 'utf8');
    const wood1 = play.match(/--wood-1:(#[0-9a-f]{6})/i)![1]!;
    expect(ratio('#fff7e0', wood1)).toBeGreaterThanOrEqual(4.5);
    const shovel = play.match(/\.play \.shovel\{[^}]*linear-gradient\(180deg,(#[0-9a-f]{6}),(#[0-9a-f]{6})\)/i)!;
    for (const stop of [shovel[1]!, shovel[2]!]) expect(ratio('#3a210e', stop), stop).toBeGreaterThanOrEqual(4.5);
  });
});

describe('R1 — cincin fokus dua-nada', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const tok = (n: string) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))![1]!;
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  it('di atas latar APA PUN salah satu nada cincin kontras ≥ 3:1 (pemeriksaan seluruh rentang luminans)', () => {
    const outer = tok('c-focus-outer'), inner = tok('c-focus-inner');
    for (let v = 0; v <= 255; v += 5) { const g = v.toString(16).padStart(2, '0'); const bg = `#${g}${g}${g}`; expect(Math.max(ratio(outer, bg), ratio(inner, bg)), bg).toBeGreaterThanOrEqual(3); }
  });
  it('aturan :focus-visible global memakai kedua nada dan tidak bisa ditimpa gaya tahap lama', () => {
    const ui = readFileSync('src/styles/ui.css', 'utf8');
    expect(ui).toMatch(/:focus-visible\{[^}]*var\(--c-focus-outer\)!important[^}]*var\(--c-focus-inner\)!important/);
  });
});
