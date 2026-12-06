import { defineConfig } from 'vite';

// Клиент на 5173, боевой сервер на 8787; /api проксируется на сервер.
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
  build: {
    outDir: 'dist',
  },
});
