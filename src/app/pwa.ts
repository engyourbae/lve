/**
 * PWA (Stage 09 Bagian B).
 * Mode 'prompt': versi baru TIDAK mengambil alih sendiri. Pemain diberi pilihan "Muat ulang" atau "Nanti",
 * dan dialog tidak pernah muncul di tengah permainan. Progres ada di localStorage (bukan Cache Storage),
 * jadi pembaruan/pembersihan cache service worker tidak menyentuhnya.
 */
import { createUpdatePrompter, type UpdateUi } from './updatePrompter';
export type { UpdateUi, UpdatePrompter } from './updatePrompter';

export function registerServiceWorker(ui: UpdateUi, canInterrupt: () => boolean = () => true): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  void import('virtual:pwa-register').then(({ registerSW }) => {
    const prompter = createUpdatePrompter(ui, canInterrupt);
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh: () => prompter.needRefresh(() => { void updateSW(true); }),
      onOfflineReady: () => prompter.offlineReady(),
      // Cek pembaruan tiap jam selama aplikasi terbuka dan sedang online (PWA yang dipasang jarang dimuat ulang).
      onRegisteredSW: (_url, reg) => { if (reg) setInterval(() => { if (navigator.onLine) void reg.update().catch(() => undefined); }, 60 * 60 * 1000); },
      onRegisterError: (e: unknown) => console.warn('[LvE] SW register error', e)
    });
  });
}
