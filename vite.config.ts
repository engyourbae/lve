import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

export const BASE_PATH = '/lve/';

/** Modul virtual: daftar PNG di public/art/ saat build/dev. Kosong = semua gambar dibuat dari kode. */
function artList() {
  const id = 'virtual:art-list', rid = `\0${id}`;
  return {
    name: 'lve-art-list',
    resolveId: (s: string) => (s === id ? rid : undefined),
    load: (s: string) => {
      if (s !== rid) return undefined;
      const dir = resolve(process.cwd(), 'public/art');
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png')).sort() : [];
      return `export default ${JSON.stringify(files)};`;
    }
  };
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    artList(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'branding/engyourbae-logo-original.png', 'branding/lve-art.webp', 'audio/manifest.json'],
      manifest: {
        id: BASE_PATH,
        name: "LvE — Luti'o vs Everybody",
        short_name: 'LvE',
        description: "LvE — Luti'o vs Everybody: gim strategi pertahanan kebun orisinal karya engyourbae. Bisa dimainkan tanpa internet setelah dimuat sekali.",
        dir: 'ltr',
        lang: 'id',
        categories: ['games'],
        theme_color: '#101b35',
        background_color: '#101b35',
        display: 'standalone',
        orientation: 'landscape',
        start_url: BASE_PATH,
        scope: BASE_PATH,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      // Tanpa skipWaiting/clientsClaim: versi baru menunggu pilihan pemain (lihat src/app/pwa.ts). Cache lama dibersihkan otomatis.
      workbox: { maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, cleanupOutdatedCaches: true, navigateFallback: `${BASE_PATH}index.html` }
    })
  ],
  build: {
    // R5: Phaser (±1,4 MB) dipisah ke chunk `phaser-*.js` sendiri. Kode gim (yang sering berubah antar rilis) tidak lagi ikut berubah hash-nya
    // bersama Phaser, sehingga pembaruan PWA hanya mengunduh chunk kecil yang berubah, bukan ulang ±375 KB gzip. Phaser tetap dimuat malas (hanya saat level dimulai).
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ }] } } },
    chunkSizeWarningLimit: 1500 // Phaser besar by design (tidak ada build Phaser yang dipangkas)
  },
  server: { host: true }
});
