import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy /api ke server SQLite (npm start) supaya login admin & data DB jalan di mode dev.
    proxy: {
      '/api': 'http://localhost:3000',
    },
    headers: {
      'Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;"
    }
  }
})
