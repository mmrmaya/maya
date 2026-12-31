import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const isSingleFile = mode === 'singlefile';

  return {
    base: './',
    plugins: [
      react(),
      ...(isSingleFile ? [viteSingleFile()] : []),
    ],
    build: {
      outDir: isSingleFile ? 'dist-html' : 'dist',
      emptyOutDir: true,
      target: 'es2020',
      assetsInlineLimit: isSingleFile ? 1024 * 1024 : 4096,
    },
    server: {
      port: 5173,
      strictPort: true,
    },
  };
});
