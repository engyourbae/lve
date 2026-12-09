/**
 * Registrasi service worker (fondasi). Mode 'prompt': versi baru menunggu sampai
 * semua tab ditutup, sehingga tidak mengganggu sesi/ save. UI pembaruan = Stage 08.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  void import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      immediate: true,
      onRegisterError: (e: unknown) => console.warn('[LvE] SW register error', e)
    });
  });
}
