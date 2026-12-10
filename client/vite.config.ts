import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const rootDirectory = fileURLToPath(new URL('../', import.meta.url));
  const { PORT = '4000' } = loadEnv(mode, rootDirectory, 'PORT');
  const proxy = {
    '/api': `http://127.0.0.1:${PORT}`,
    '/assets': `http://127.0.0.1:${PORT}`,
  };

  return {
    plugins: [react()],
    build: { assetsDir: 'bundles' },
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', proxy },
    test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
  };
});
