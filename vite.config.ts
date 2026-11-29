import { defineConfig } from 'vite';

// Relative asset URLs make the build safe for GitHub Pages repository paths.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: true
  }
});
