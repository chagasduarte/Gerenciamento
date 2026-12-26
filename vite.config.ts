import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // O service worker se atualiza sozinho: ao publicar uma versão nova, o app troca na próxima abertura.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'fidelis.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'FIDELIS — Contabilidade',
        short_name: 'FIDELIS',
        description: 'Controle financeiro pessoal: lançamentos, cartões, planejamento e assistente de IA.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#171d23',
        background_color: '#171d23',
        icons: [
          { src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Só o "casco" do app é guardado (HTML, JS, CSS, imagens). Dados financeiros e login nunca ficam em cache:
        // /api/* sempre vai à rede, inclusive o redirecionamento do OAuth.
        // Da fonte, só o subconjunto latin (cobre o português); os demais são baixados sob demanda.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}', '**/*-latin-wght-normal-*.woff2'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  server: {
    port: 5173,
    // Mesma origem para o cookie de sessão e o redirect do OAuth.
    proxy: { '/api': 'http://localhost:5121' },
  },
})
