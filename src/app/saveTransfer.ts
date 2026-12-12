import { parseProgress, type Progress } from './progress';

/**
 * Ekspor/impor progres sebagai teks (Stage 09 Bagian B).
 * Format: `LVE1.<base64url(JSON progres)>.<checksum 8 hex>`.
 * - Satu baris tanpa spasi, aman ditempel lewat chat/catatan.
 * - Checksum (FNV-1a) menangkap teks terpotong/berubah; BUKAN pengaman anti-curang (progres memang milik pemain).
 * - Impor selalu lewat `parseProgress`: id/bintang asing dibuang, tidak pernah melempar.
 * Skema progres tetap v1; format teks hanya pembungkus.
 */
export const SAVE_PREFIX = 'LVE1';
export const MAX_SAVE_CHARS = 200_000;

export type ImportResult = { ok: true; progress: Progress; kept: number } | { ok: false; error: string };

const checksum = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};
const toB64Url = (s: string): string => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64Url = (s: string): string => atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));

/** Jumlah entri bermakna (level + Survival + Challenge) untuk ringkasan hasil impor. */
export const countEntries = (p: Progress): number => Object.keys(p.levels).length + Object.keys(p.survival ?? {}).length + Object.keys(p.challenges ?? {}).length;

export function exportProgress(p: Progress): string {
  const body = toB64Url(JSON.stringify(p));
  return `${SAVE_PREFIX}.${body}.${checksum(body)}`;
}

export function importProgress(text: string): ImportResult {
  const t = text.replace(/\s+/g, '');
  if (!t) return { ok: false, error: 'Teks kosong. Tempel teks progres hasil ekspor.' };
  if (t.length > MAX_SAVE_CHARS) return { ok: false, error: 'Teks terlalu panjang untuk berkas progres LvE.' };
  let json: string;
  if (t.startsWith('{')) json = t; // JSON mentah juga diterima (mis. dari simpanan lama)
  else {
    const parts = t.split('.');
    if (parts.length !== 3 || parts[0] !== SAVE_PREFIX) return { ok: false, error: 'Format tidak dikenali. Teks progres LvE diawali "LVE1.".' };
    const [, body, sum] = parts as [string, string, string];
    if (!/^[A-Za-z0-9_-]+$/.test(body) || checksum(body) !== sum) return { ok: false, error: 'Teks rusak atau terpotong (checksum tidak cocok). Salin ulang seluruhnya.' };
    try { json = fromB64Url(body); } catch { return { ok: false, error: 'Teks tidak bisa dibaca.' }; }
  }
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return { ok: false, error: 'Isi bukan data progres yang sah.' }; }
  if (!raw || typeof raw !== 'object' || (raw as { v?: unknown }).v !== 1 || typeof (raw as { levels?: unknown }).levels !== 'object') return { ok: false, error: 'Isi bukan progres LvE versi 1.' };
  const progress = parseProgress(raw);
  return { ok: true, progress, kept: countEntries(progress) };
}
