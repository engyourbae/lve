import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export const BASE_PATH = '/lve/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'branding/engyourbae-logo-original.png', 'audio/manifest.json'],
      manifest: {
        name: "LvE — Luti'o vs Everybody",
        short_name: 'LvE',
        description: 'Original lane-defense strategy game by engyourbae.',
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
      workbox: { maximumFileSizeToCacheInBytes: 4 * 1024 * 1024 }
    })
  ],
  build: { chunkSizeWarningLimit: 1500 }, // bundle Phaser besar by design; dipecah lebih lanjut jika perlu
  server: { host: true }
});
