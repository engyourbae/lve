import type { StorageState } from '../storage';
import { openDialog } from './dialog';

const MESSAGE = {
  full: 'Penyimpanan browser penuh, jadi progres baru tidak bisa disimpan. Kosongkan ruang (hapus data situs lain), lalu tekan Coba lagi.',
  blocked: 'Browser memblokir penyimpanan (misalnya mode privat), jadi progres hilang saat halaman ditutup. Izinkan penyimpanan situs, lalu tekan Coba lagi.'
} as const;

export function warnStorage(state: Exclude<StorageState, 'ok'>, retry: () => void = () => location.reload()): void {
  openDialog({
    title: 'Progres tidak bisa disimpan', body: MESSAGE[state],
    actions: [{ label: 'Lanjut tanpa menyimpan', kind: 'ghost' }, { label: 'Coba lagi', kind: 'primary', autofocus: true, onClick: retry }]
  });
}
