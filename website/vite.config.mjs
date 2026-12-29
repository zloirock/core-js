import { defineConfig } from 'vite';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig({
  root: 'src',
  publicDir: 'public',
  base: '',
  build: {
    rollupOptions: {
      input: {
        main: 'src/index.html',
      },
    },
    outDir: '../templates',
    emptyOutDir: true,
    // otherwise the legacy script inserts a second copy of the styles
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    // oxc minifies the legacy chunks with an es2015 target (template literals, arrows) - terser keeps them ES5
    minify: 'terser',
  },
  plugins: [
    legacy({
      targets: 'IE 11, Chrome>=38, Safari>=7.1, FF>=15',
      polyfills: false,
    }),
  ],
});
