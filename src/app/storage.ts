/** Penyimpanan aman: localStorage bisa tidak ada (mode privat, diblokir) atau melempar galat (kuota). Semua operasi menelan galat. */
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export function safeStorage(): KV | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__lve_probe__';
    s.setItem(probe, '1'); s.removeItem(probe);
    return s;
  } catch { return null; }
}

export function readJson(kv: KV | null, key: string): unknown {
  if (!kv) return undefined;
  try { const raw = kv.getItem(key); return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; }
}
export function writeJson(kv: KV | null, key: string, value: unknown): boolean {
  if (!kv) return false;
  try { kv.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export const SETTINGS_KEY = 'lve.settings.v1';
