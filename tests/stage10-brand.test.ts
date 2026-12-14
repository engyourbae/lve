// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));
import { creditsScreen } from '../src/app/screens/credits';
import { LICENSES } from '../src/app/ui/info';
import { LEVELS } from '../src/game/data/levels';
import { PLANTS } from '../src/game/data/plants';
import { ZOMBIES } from '../src/game/data/zombies';
import { STAGES } from '../src/game/data/stages';
import type { AppCtx } from '../src/app/router';

const ctx = { go: () => undefined } as unknown as AppCtx;

describe('Kredit baru', () => {
  const el = creditsScreen(ctx).el;
  it('berisi: hero, angka dari data, pengembang, penghuni, teknologi, lisensi, hak cipta', () => {
    const t = el.textContent!;
    for (const s of ['engyourbae', 'Wak We', "Luti'o", 'Nia', 'Belang', 'Phaser', 'Sumber dan lisensi', '© 2026 engyourbae', 'Terima kasih']) expect(t, s).toContain(s);
    const nums = [...el.querySelectorAll('.cr-stats b')].map((b) => Number(b.textContent));
    expect(nums).toEqual([LEVELS.length, PLANTS.length, ZOMBIES.length, STAGES.length, 2]);
  });
  it('semua bagian punya judul berlabel; gambar dekoratif tanpa alt, ilustrasi sampul beralt', () => {
    for (const s of el.querySelectorAll('section.cr-card')) { const id = s.getAttribute('aria-labelledby')!; expect(el.querySelector(`#${id}`), id).not.toBeNull(); }
    expect(el.querySelector('.cr-hero__art')!.getAttribute('alt')!.length).toBeGreaterThan(10);
    for (const i of el.querySelectorAll('.cr-who img')) expect(i.getAttribute('alt')).toBe('');
  });
  it('lisensi menyebut ilustrasi sampul pemilik, dan tidak mengaku seni orisinal untuk gambar itu', () => {
    const row = LICENSES.find(([k]) => k.includes('ilustrasi sampul'));
    expect(row).toBeDefined(); expect(row![1]).toContain('pemilik');
    expect(LICENSES.find(([k]) => k.startsWith('Gambar pratinjau'))![1]).toContain('ilustrasi sampul');
  });
});
