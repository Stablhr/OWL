import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // src/pwa/UpdatePrompt.jsx registers it
      includeAssets: ['*.png', '*.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        id: '/',
        name: 'Owllet',
        short_name: 'Owllet',
        description: 'A friendly savings and budgeting companion that works offline.',
        lang: 'en',
        start_url: '/',
        display: 'standalone',
        theme_color: '#244E35',
        background_color: '#F7F0D9',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  preview: { port: 4173, strictPort: true },
  test: { setupFiles: ['fake-indexeddb/auto'], include: ['tests/**/*.test.js'], env: { TZ: 'Asia/Manila' } },
})
