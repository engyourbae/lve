// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasAvailable, showFatalError } from '../src/app/fallback';
import { probeStorage, writeJson, STORAGE_ERROR } from '../src/app/storage';
import { openInfo } from '../src/app/ui/info';
import { warnStorage } from '../src/app/ui/storageWarning';

afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });
const fail = (name: string) => () => { throw Object.assign(new Error(name), { name }); };

describe('Stage 10 R3', () => {
  it('membedakan penyimpanan diblokir dan penuh', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail('SecurityError'));
    expect(probeStorage()).toEqual({ state: 'blocked', kv: null });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail('QuotaExceededError'));
    expect(probeStorage().state).toBe('full');
    expect(probeStorage().kv).not.toBeNull();
  });
  it('gagal tulis mengirim peristiwa', () => {
    const seen = vi.fn(); document.addEventListener(STORAGE_ERROR, seen, { once: true });
    expect(writeJson({ getItem: () => null, setItem: fail('x'), removeItem: () => undefined }, 'k', 1)).toBe(false);
    expect(seen).toHaveBeenCalled();
  });
  it('peringatan penyimpanan punya Coba lagi', () => {
    const retry = vi.fn(); warnStorage('full', retry);
    [...document.querySelectorAll('button')].find((b) => b.textContent === 'Coba lagi')!.click();
    expect(retry).toHaveBeenCalled();
  });
  it('canvas tidak ada terdeteksi dan layar galat tidak kosong', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(canvasAvailable()).toBe(false);
    const host = document.createElement('div'); host.setAttribute('inert', '');
    showFatalError(host, new Error('x'), 'Canvas tidak tersedia');
    expect(host.textContent).toContain('Canvas tidak tersedia');
    expect(host.querySelector('button')!.textContent).toBe('Coba lagi');
    expect(host.hasAttribute('inert')).toBe(false);
  });
  it('Tentang, Privasi, Kredit memuat hak cipta', () => {
    for (const k of ['about', 'privacy', 'credits'] as const) {
      openInfo(k);
      expect(document.body.textContent).toContain('© 2026 engyourbae');
      document.body.innerHTML = '';
    }
  });
});
