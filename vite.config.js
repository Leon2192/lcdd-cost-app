import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['brand/*', 'icons/*', 'licenses/*'],
      manifest: {
        id: './',
        start_url: './',
        scope: './',
        name: 'LCDD — Calculadora de costos y precios',
        short_name: 'LCDD Precios',
        lang: 'es-AR',
        description: 'Calculá costos, precios y presupuestos para La Casa del Detalle.',
        display: 'standalone',
        theme_color: '#315C5D',
        background_color: '#FAF8F5',
        icons: [
          { src: 'icons/lcdd-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/lcdd-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/lcdd-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
