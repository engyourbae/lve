// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { captureDocumentListeners } from '../src/game/systems/docListeners';
import { BURST_POOL, FX_SHAPE_SLOTS, MAX_ACTIVE_PARTICLES, PARTICLE_BUDGET, totalParticleBudget } from '../src/game/systems/motion';

describe('Stage 10 R5 — tangkap & lepas pendengar document (kebocoran Phaser VisibilityHandler)', () => {
  it('menangkap hanya jenis yang diminta, selama jendela tangkap', () => {
    const cap = captureDocumentListeners(['visibilitychange']);
    const a = vi.fn(), b = vi.fn(), c = vi.fn();
    document.addEventListener('visibilitychange', a, false);
    document.addEventListener('keydown', b);
    cap.stop();
    document.addEventListener('visibilitychange', c); // setelah stop: bukan milik Phaser, tidak ditangkap
    expect(cap.size).toBe(1);
    cap.release();
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('keydown'));
    expect(a).not.toHaveBeenCalled();   // dilepas
    expect(c).toHaveBeenCalledTimes(1); // pendengar aplikasi tetap hidup
    expect(b).toHaveBeenCalledTimes(1); // jenis lain tak tersentuh
    document.removeEventListener('visibilitychange', c); document.removeEventListener('keydown', b);
  });

  it('stop mengembalikan addEventListener asli; release dua kali aman', () => {
    const before = document.addEventListener;
    const cap = captureDocumentListeners(['visibilitychange']);
    expect(document.addEventListener).not.toBe(before);
    cap.stop(); cap.stop();
    expect(document.addEventListener).toBe(before);
    expect(Object.prototype.hasOwnProperty.call(document, 'addEventListener')).toBe(false);
    cap.release(); cap.release();
    expect(cap.size).toBe(0);
  });

  it('release sebelum stop (game dihancurkan sebelum langkah pertama) tetap memulihkan metode asli', () => {
    const before = document.addEventListener;
    const cap = captureDocumentListeners(['visibilitychange']);
    const f = vi.fn();
    document.addEventListener('visibilitychange', f, true);
    cap.release();
    expect(document.addEventListener).toBe(before);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(f).not.toHaveBeenCalled();
  });

  it('opsi capture dihormati saat melepas', () => {
    const cap = captureDocumentListeners(['visibilitychange']);
    const f = vi.fn();
    document.addEventListener('visibilitychange', f, { capture: true });
    cap.release();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(f).not.toHaveBeenCalled();
  });
});

describe('Stage 10 R5 — anggaran partikel tidak berubah', () => {
  it('batas total tetap ≤ 120 dan pembagian kolam tetap', () => {
    expect(MAX_ACTIVE_PARTICLES).toBe(120);
    expect(PARTICLE_BUDGET).toEqual({ burst: 56, weather: 56, ripples: 8 });
    expect(totalParticleBudget()).toBe(120);
    expect(BURST_POOL + FX_SHAPE_SLOTS).toBe(PARTICLE_BUDGET.burst);
  });
});
