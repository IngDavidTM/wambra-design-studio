import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'esnext',
    rollupOptions: isSsrBuild
      ? {}
      : {
          output: {
            manualChunks: {
              three: ['three'],
              motion: ['gsap', 'lenis'],
            },
          },
        },
  },
  ssr: {
    noExternal: ['lucide-react', 'gsap', 'lenis'],
  },
}));
