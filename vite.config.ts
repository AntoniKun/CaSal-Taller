import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'logo-casal.png'],
      manifest: {
        name: 'CaSal · Taller',
        short_name: 'CaSal',
        description: 'Registro de lotes, cobros y gastos del taller.',
        lang: 'es-PE',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7EDDF',
        theme_color: '#F7EDDF',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // La app abre sin conexión, pero los datos siempre vienen de Supabase (no se guardan en caché).
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png}'],
      },
    }),
  ],
  build: {
    // supabase-js y React forman un solo archivo de ~500 kB (≈150 kB comprimido). Es aceptable para la v1.
    chunkSizeWarningLimit: 700,
  },
})
