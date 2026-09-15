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
      manifest: {
        name: 'Pantauan Bogor — CCTV publik Kota Bogor',
        short_name: 'Pantauan Bogor',
        description:
          'Pantau kamera CCTV publik Kota Bogor secara langsung: 85 titik kamera, peta interaktif, dan status tiap feed.',
        theme_color: '#0A0C10',
        background_color: '#0A0C10',
        icons: [
          {
            src: 'cctv.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Vite 8 bundles with Rolldown, which uses advancedChunks rather than
        // the Rollup manualChunks object form. Grouping the mapping stack lets
        // it download independently of the entry chunk.
        advancedChunks: {
          groups: [
            { name: 'vendor-map', test: /node_modules[\\/](leaflet|supercluster)[\\/]/ },
            // Only Lenis lives here now. GSAP was grouped alongside it purely to
            // supply the rAF loop that useSmoothScroll provides for itself.
            { name: 'vendor-scroll', test: /node_modules[\\/]lenis[\\/]/ },
          ],
        },
      },
    },
  },
})
