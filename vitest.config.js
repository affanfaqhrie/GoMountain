import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Tes unit berjalan di Node tanpa DOM/WebGL; interaksi 3D diverifikasi di peramban.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/components/mountain-3d/**/*.test.ts', 'src/components/auth/**/*.test.jsx'],
  },
});
