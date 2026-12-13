/** Penyimpanan aman: localStorage bisa tidak ada (mode privat, diblokir) atau melempar galat (kuota). Semua operasi menelan galat. */
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export type StorageState = 'ok' | 'full' | 'blocked';
/** Peristiwa dokumen saat penulisan gagal di tengah permainan. */
export const STORAGE_ERROR = 'lve:storage-error';
const isQuota = (e: unknown): boolean => (e as { name?: string } | null)?.name === 'QuotaExceededError';

export function probeStorage(): { state: StorageState; kv: KV | null } {
  let s: Storage | undefined;
  try {
    s = globalThis.localStorage;
    if (!s) return { state: 'blocked', kv: null };
    const probe = '__lve_probe__';
    s.setItem(probe, '1'); s.removeItem(probe);
    return { state: 'ok', kv: s };
  } catch (e) {
    // Penuh: data lama masih bisa dibaca, jadi penyimpanan tetap dipakai.
    return s && isQuota(e) ? { state: 'full', kv: s } : { state: 'blocked', kv: null };
  }
}
export const safeStorage = (): KV | null => probeStorage().kv;

export function readJson(kv: KV | null, key: string): unknown {
  if (!kv) return undefined;
  try { const raw = kv.getItem(key); return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; }
}
export function writeJson(kv: KV | null, key: string, value: unknown): boolean {
  if (!kv) return false;
  try { kv.setItem(key, JSON.stringify(value)); return true; }
  catch { globalThis.document?.dispatchEvent(new CustomEvent(STORAGE_ERROR)); return false; }
}

export const SETTINGS_KEY = 'lve.settings.v1';
