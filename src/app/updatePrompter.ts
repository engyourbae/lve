/** Logika murni pembaruan PWA (tanpa modul virtual agar bisa diuji di Vitest). Dipakai oleh `pwa.ts`. */
export interface UpdateUi {
  /** Tanyakan pemain. `apply` memuat ulang ke versi baru; `later` menunda. */
  ask(apply: () => void, later: () => void): void;
  /** Pesan singkat (mis. "Siap dimainkan tanpa internet"). */
  info(message: string): void;
}

export interface UpdatePrompter { needRefresh(apply: () => void): void; offlineReady(): void }

/** Logika pembaruan yang bisa diuji tanpa browser: menunda saat `canInterrupt()` salah, tidak menanyakan dua kali. */
export function createUpdatePrompter(ui: UpdateUi, canInterrupt: () => boolean, schedule: (fn: () => void, ms: number) => unknown = (fn, ms) => setTimeout(fn, ms), retryMs = 4000): UpdatePrompter {
  let pending: (() => void) | null = null, asking = false, waiting = false;
  const tryAsk = (): void => {
    waiting = false;
    if (!pending || asking) return;
    if (!canInterrupt()) { waiting = true; schedule(tryAsk, retryMs); return; }
    asking = true;
    const apply = pending;
    ui.ask(() => { asking = false; pending = null; apply(); }, () => { asking = false; pending = null; });
  };
  return {
    needRefresh(apply) { pending = apply; if (!asking && !waiting) tryAsk(); },
    offlineReady() { ui.info('Siap dimainkan tanpa internet.'); }
  };
}
