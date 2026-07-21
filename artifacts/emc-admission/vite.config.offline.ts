/**
 * Vite config for building the standalone offline HTML file.
 *
 * Output: dist/offline/index.html  →  copied to public/emc-admission-app.html
 *
 * Uses vite-plugin-singlefile to inline all JS, CSS, fonts, and images
 * into one self-contained HTML so the app works fully offline (file:// protocol).
 */
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  // Relative base so assets resolve correctly from file:// URLs
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile({ removeViteModuleLoader: true }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  define: {
    // Prevent runtime error from BASE_PATH env var not being set
    'import.meta.env.BASE_URL': JSON.stringify('./'),
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/offline'),
    emptyOutDir: true,
    // Inline everything — no chunk splitting for single-file output
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
