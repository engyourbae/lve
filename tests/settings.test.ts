import { describe, it, expect, beforeEach } from 'vitest';
import { SettingsStore, clampVolume, DEFAULT_SETTINGS } from '../src/app/settings';
import { SettingsPanel } from '../src/app/SettingsPanel';

describe('SettingsStore', () => {
  it('memakai default dan meng-clamp volume', () => {
    const s = new SettingsStore();
    expect(s.get()).toEqual(DEFAULT_SETTINGS);
    s.set('masterVolume', 250);
    expect(s.get().masterVolume).toBe(100);
    s.set('sfxVolume', -5);
    expect(s.get().sfxVolume).toBe(0);
    expect(clampVolume(Number.NaN)).toBe(0);
  });
  it('memberi notifikasi hanya saat nilai berubah dan bisa unsubscribe', () => {
    const s = new SettingsStore();
    let n = 0;
    const off = s.subscribe(() => n++);
    s.set('reducedMotion', true);
    s.set('reducedMotion', true);
    expect(n).toBe(1);
    off();
    s.set('reducedMotion', false);
    expect(n).toBe(1);
  });
});

describe('SettingsPanel', () => {
  let store: SettingsStore;
  let panel: SettingsPanel;
  const trigger = () => document.getElementById('settings-trigger') as HTMLButtonElement;
  const dialog = () => document.getElementById('settings-panel') as HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '<div id="outside"></div>';
    store = new SettingsStore();
    panel = new SettingsPanel(store, document);
    document.body.append(panel.root);
  });

  it('terbuka/tertutup lewat tombol dengan aria-expanded', () => {
    expect(dialog().hidden).toBe(true);
    trigger().click();
    expect(dialog().hidden).toBe(false);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    trigger().click();
    expect(dialog().hidden).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape menutup dan mengembalikan fokus ke tombol', () => {
    trigger().click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(panel.expanded).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('klik di luar menutup, klik di dalam tidak', () => {
    trigger().click();
    dialog().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(panel.expanded).toBe(true);
    document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(panel.expanded).toBe(false);
  });

  it('kontrol benar-benar mengubah store', () => {
    trigger().click();
    const sliders = dialog().querySelectorAll<HTMLInputElement>('input[type=range]');
    sliders[0]!.value = '35';
    sliders[0]!.dispatchEvent(new Event('input'));
    expect(store.get().masterVolume).toBe(35);
    const cb = dialog().querySelector<HTMLInputElement>('input[type=checkbox]')!;
    cb.checked = true;
    cb.dispatchEvent(new Event('change'));
    expect(store.get().reducedMotion).toBe(true);
    const sel = dialog().querySelector<HTMLSelectElement>('select')!;
    sel.value = 'en';
    sel.dispatchEvent(new Event('change'));
    expect(store.get().language).toBe('en');
  });

  it('destroy melepas listener dokumen', () => {
    trigger().click();
    panel.destroy();
    expect(document.getElementById('settings-panel')).toBeNull();
  });
});
