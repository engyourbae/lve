/**
 * Sistem aset opsional: jika ada PNG di `public/art/` (nama baku di docs/ASSET-REGISTER.md) maka PNG dipakai;
 * jika tidak, gambar dibuat dari kode. Daftar file ditemukan saat build (plugin Vite `virtual:art-list`),
 * sehingga tidak ada permintaan jaringan untuk file yang tidak ada.
 */
const loaded = new Map<string, HTMLImageElement>();

export function overrideImage(name: string): HTMLImageElement | undefined {
  return loaded.get(name);
}
export function overrideCount(): number { return loaded.size; }
/** Untuk uji: daftarkan gambar buatan. */
export function setOverride(name: string, img: HTMLImageElement | undefined): void {
  if (img) loaded.set(name, img); else loaded.delete(name);
}

/** Muat semua PNG yang terdaftar. Kegagalan satu file tidak menggagalkan yang lain (jatuh kembali ke gambar kode). */
export async function loadArtOverrides(files: readonly string[], baseUrl: string): Promise<number> {
  const jobs = files.filter((f) => f.endsWith('.png')).map((f) => new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (!(img.naturalWidth > 0 && img.naturalHeight > 0)) { console.warn(`[LvE] aset kosong, memakai gambar dari kode: art/${f}`); resolve(); return; }
      loaded.set(f.replace(/\.png$/, ''), img); resolve();
    };
    img.onerror = () => { console.warn(`[LvE] aset gagal dimuat, memakai gambar dari kode: art/${f}`); resolve(); };
    img.src = `${baseUrl}art/${f}`;
  }));
  await Promise.all(jobs);
  return loaded.size;
}
