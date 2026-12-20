/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { adminDiskSavePlugin } from './admin-disk-plugin.mjs';

export default defineConfig({
  plugins: [react(), adminDiskSavePlugin()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        admin: 'admin.html',
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
