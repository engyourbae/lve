import { APP_INFO } from '../game/data/config';

/** Layar cadangan jika game gagal dimulai (error boundary). */
export function showFatalError(host: HTMLElement, error: unknown, hint?: string): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error('[LvE] fatal error:', error);
  const doc = host.ownerDocument;
  const box = doc.createElement('main');
  box.className = 'fatal';
  box.setAttribute('role', 'alert');
  const h = doc.createElement('h1');
  h.textContent = 'Game gagal dimuat';
  const p = doc.createElement('p');
  p.textContent = hint ?? `Terjadi kesalahan: ${message}`;
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Coba lagi';
  btn.className = 'btn btn--primary';
  btn.addEventListener('click', () => location.reload());
  const c = doc.createElement('p');
  c.className = 'copyright';
  c.textContent = APP_INFO.copyright;
  box.append(h, p, btn, c);
  // Dialog yang masih terbuka tidak boleh menutupi layar galat atau membuatnya inert.
  doc.querySelectorAll('.overlay').forEach((o) => o.remove());
  host.removeAttribute('inert');
  host.replaceChildren(box);
}

/** Semua gambar dibuat dengan Canvas 2D; tanpa itu game tidak bisa tampil (WebGL boleh tidak ada). */
export function canvasAvailable(doc: Document = document): boolean {
  try { return !!doc.createElement('canvas').getContext('2d'); } catch { return false; }
}

/** Pasang penangkap error global; mengembalikan fungsi pelepas. */
export function installGlobalErrorHandlers(host: HTMLElement): () => void {
  const onError = (e: ErrorEvent) => showFatalError(host, e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => showFatalError(host, e.reason);
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
