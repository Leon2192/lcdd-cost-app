import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

function addLinkPreview(publicUrl) {
  const page = new URL(publicUrl)
  if (page.protocol !== 'https:' || page.username || page.password || page.search || page.hash) {
    throw new Error('PUBLIC_APP_URL debe ser la URL pública HTTPS de la app, sin credenciales, parámetros ni fragmentos.')
  }
  if (!page.pathname.endsWith('/')) page.pathname += '/'
  const image = new URL('icons/lcdd-512.png', page)

  return {
    name: 'lcdd-link-preview',
    transformIndexHtml() {
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: page.href }, injectTo: 'head' },
        ...[
          ['og:url', page.href],
          ['og:image', image.href],
          ['og:image:type', 'image/png'],
          ['og:image:width', '512'],
          ['og:image:height', '512'],
          ['og:image:alt', 'Logo de La Casa del Detalle'],
        ].map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })),
      ]
    },
  }
}

export default defineConfig(({ mode }) => {
  const { PUBLIC_APP_URL: publicUrl } = loadEnv(mode, process.cwd(), 'PUBLIC_APP_URL')

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      addLinkPreview(publicUrl || 'https://lcdd-cost-app.vercel.app/'),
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
  }
})
