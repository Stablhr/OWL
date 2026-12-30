import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  preview: { port: 4173, strictPort: true },
  test: { setupFiles: ['fake-indexeddb/auto'], include: ['tests/**/*.test.js'], env: { TZ: 'Asia/Manila' } },
})
