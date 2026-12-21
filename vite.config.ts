import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'og-image.png', 'robots.txt'],
      manifest: {
        id: '/',
        name: 'Pantauan Bogor — Kamera CCTV publik Kota & Kabupaten Bogor',
        short_name: 'Pantauan Bogor',
        description:
          'Pantau kamera CCTV publik Kota Bogor dan Kabupaten Bogor secara langsung: cari lokasi, buka feed, dan lihat peta sebaran kamera.',
        lang: 'id',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#0b0d11',
        background_color: '#0b0d11',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico}'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    // hls.js is a deliberately lazy ~574 KB chunk; the entry chunk stays small.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Vite 8 bundles with Rolldown. The mapping stack is split so it only
        // downloads when the lazy map section is approached.
        codeSplitting: {
          groups: [
            { name: 'vendor-map', test: /node_modules[\\/](leaflet|supercluster)[\\/]/ },
          ],
        },
      },
    },
  },
})
