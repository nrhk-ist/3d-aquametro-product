import { defineConfig } from 'vite';

// GitHub Pages ではリポジトリ名のパスで公開されるので、相対パスで出力する
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1000 },
});
