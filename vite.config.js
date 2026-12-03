import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// GitHub Pages ではリポジトリ名のパスで公開されるので、相対パスで出力する
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        compare: resolve(import.meta.dirname, 'compare.html'),
      },
    },
  },
});
