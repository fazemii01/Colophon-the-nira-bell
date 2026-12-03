import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 7001,
    strictPort: true,
    allowedHosts: ['thenira.fazemii01.dev'],
  },
  preview: {
    host: true,
    port: 7001,
    strictPort: true,
    allowedHosts: ['thenira.fazemii01.dev'],
  },
  build: {
    target: 'esnext',
  },
});
