import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildShell, PROGRESS_CHANGED } from '../src/app/shell';
import { PROGRESS_KEY, type Progress } from '../src/app/progress';
import { exportProgress } from '../src/app/saveTransfer';
import type { KV } from '../src/app/storage';

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); }
}
beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

const setup = () => {
  const kv = new MemKV();
  const shell = buildShell(document.getElementById('app')!, undefined, kv);
  const events: string[] = [];
  document.addEventListener(PROGRESS_CHANGED, (e) => events.push((e as CustomEvent<{ kind: string }>).detail.kind), { once: false });
  return { kv, shell, events };
};
const panelBtn = (label: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('#settings-panel button')).find((b) => b.textContent === label)!;
const dlgBtn = (label: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('.overlay .dialog__actions button')).find((b) => b.textContent === label)!;

describe('Pengaturan: data progres (Stage 09 B)', () => {
  it('panel memuat Ekspor, Impor, dan Reset progres yang berlabel jelas', () => {
    setup();
    for (const l of ['Ekspor', 'Impor', 'Reset progres']) expect(panelBtn(l), l).toBeTruthy();
    expect(document.querySelector('#settings-panel section[aria-labelledby="settings-data-h"] h3')!.textContent).toBe('Data progres');
  });
  it('Reset: batal tidak menghapus; konfirmasi menghapus dan memberi tahu aplikasi', () => {
    const { shell, kv, events } = setup();
    shell.progress.win('1-1', 0, 0, 100);
    shell.settings.open(); panelBtn('Reset progres').click();
    expect(shell.settings.expanded).toBe(false); // panel ditutup dulu agar fokus kembali ke pemicu terlihat
    expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('tidak bisa dibatalkan');
    expect(document.activeElement?.textContent).toBe('Batal'); // fokus awal di opsi aman
    dlgBtn('Batal').click();
    expect(Object.keys(shell.progress.get().levels)).toEqual(['1-1']); expect(events).toEqual([]);
    shell.settings.open(); panelBtn('Reset progres').click(); dlgBtn('Ya, hapus progres').click();
    expect(shell.progress.get().levels).toEqual({});
    expect(JSON.parse(kv.getItem(PROGRESS_KEY)!).levels).toEqual({});
    expect(events).toEqual(['reset']);
  });
  it('Reset tidak menyentuh pengaturan suara/tampilan', () => {
    const { shell } = setup();
    shell.store.set('musicVolume', 13);
    shell.settings.open(); panelBtn('Reset progres').click(); dlgBtn('Ya, hapus progres').click();
    expect(shell.store.get().musicVolume).toBe(13);
  });
  it('Ekspor menampilkan teks yang sama dengan exportProgress dan bisa diimpor balik', () => {
    const { shell } = setup();
    shell.progress.win('1-1', 0, 0, 100);
    shell.settings.open(); panelBtn('Ekspor').click();
    const area = document.querySelector<HTMLTextAreaElement>('.overlay textarea')!;
    expect(area.readOnly).toBe(true); expect(area.getAttribute('aria-label')).toBeTruthy();
    expect(area.value).toBe(exportProgress(shell.progress.get()));
  });
  it('Impor: teks tidak sah menampilkan galat (role=alert) dan tidak mengubah progres', () => {
    const { shell, events } = setup();
    shell.progress.win('1-1', 0, 0, 100);
    shell.settings.open(); panelBtn('Impor').click();
    const area = document.querySelector<HTMLTextAreaElement>('.overlay textarea')!;
    area.value = 'bukan progres'; dlgBtn('Impor').click();
    const err = document.getElementById('import-err')!;
    expect(err.getAttribute('role')).toBe('alert'); expect(err.textContent).toMatch(/Format tidak dikenali/);
    expect(area.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.overlay')).not.toBeNull(); // dialog tetap terbuka agar bisa dikoreksi
    expect(Object.keys(shell.progress.get().levels)).toEqual(['1-1']); expect(events).toEqual([]);
  });
  it('Impor: teks sah → konfirmasi → progres diganti dan aplikasi diberi tahu; batal di konfirmasi tidak mengganti', () => {
    const { shell, events } = setup();
    const incoming: Progress = { v: 1, levels: { '1-4': { stars: 2 } } };
    const run = () => { shell.settings.open(); panelBtn('Impor').click(); document.querySelector<HTMLTextAreaElement>('.overlay textarea')!.value = exportProgress(incoming); dlgBtn('Impor').click(); };
    run();
    expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('Ganti progres?');
    dlgBtn('Batal').click();
    expect(shell.progress.get().levels).toEqual({}); expect(events).toEqual([]);
    run(); dlgBtn('Ya, ganti progres').click();
    expect(Object.keys(shell.progress.get().levels)).toEqual(['1-4']); expect(events).toEqual(['import']);
    expect(document.querySelector('.overlay')).toBeNull(); expect(document.getElementById('app')!.hasAttribute('inert')).toBe(false);
  });
  it('Salin teks memakai clipboard bila ada dan mengumumkan hasilnya (role=status)', async () => {
    const { shell } = setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    shell.settings.open(); panelBtn('Ekspor').click(); dlgBtn('Salin teks').click();
    await Promise.resolve(); await Promise.resolve();
    expect(writeText).toHaveBeenCalledOnce();
    expect(document.querySelector('.overlay [role=status]')!.textContent).toMatch(/Tersalin/);
  });
});
