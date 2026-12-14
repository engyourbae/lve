/**
 * Stage 10 R5 — penambal kebocoran pendengar milik Phaser.
 * Phaser 4.2.1 (`core/VisibilityHandler`) memasang pendengar `visibilitychange` anonim di `document` saat game mulai dan
 * TIDAK melepasnya saat `game.destroy()`. Penutupnya menahan seluruh objek Game (kanvas + konteks WebGL) → tiap keluar-masuk
 * level menambah satu pendengar dan satu konteks WebGL yang tidak bebas (terukur +1 pendengar/putaran; Chrome membatasi ±16 konteks).
 * Modul ini menangkap pendengar yang dipasang selama jendela waktu singkat (konstruksi → langkah pertama) lalu melepasnya saat dihancurkan.
 * Murni DOM, tanpa Phaser, supaya bisa diuji di jsdom.
 */
export interface ListenerCapture {
  /** Berhenti menangkap (pendengar yang sudah tertangkap tetap dicatat). Aman dipanggil berulang. */
  stop(): void;
  /** Berhenti menangkap lalu lepaskan semua pendengar yang tertangkap dari `document`. Aman dipanggil berulang. */
  release(): void;
  /** Jumlah pendengar tertangkap yang belum dilepas (untuk uji). */
  readonly size: number;
}

interface Captured { type: string; fn: EventListenerOrEventListenerObject; capture: boolean }

export function captureDocumentListeners(types: readonly string[], doc: Document = document): ListenerCapture {
  const caught: Captured[] = [];
  const original = doc.addEventListener;
  let active = true;
  doc.addEventListener = function (this: Document, type: string, fn: EventListenerOrEventListenerObject | null, opt?: boolean | AddEventListenerOptions) {
    if (fn && types.includes(type)) caught.push({ type, fn, capture: typeof opt === 'boolean' ? opt : !!opt?.capture });
    return original.call(this, type, fn as EventListenerOrEventListenerObject, opt);
  } as typeof doc.addEventListener;
  const stop = (): void => {
    if (!active) return;
    active = false;
    // kembalikan metode asli (hapus properti milik instance bila sebelumnya hanya diwarisi dari prototipe)
    if (Object.prototype.hasOwnProperty.call(doc, 'addEventListener') && doc.addEventListener !== original) delete (doc as unknown as Record<string, unknown>).addEventListener;
    if (doc.addEventListener !== original) doc.addEventListener = original;
  };
  return {
    stop,
    release: () => { stop(); for (const c of caught.splice(0)) doc.removeEventListener(c.type, c.fn, c.capture); },
    get size() { return caught.length; }
  };
}
