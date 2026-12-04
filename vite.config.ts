import { defineConfig } from 'vite';

export default defineConfig({
  // 'base' relativo: permite empaquetar el build luego en Android/iOS (Capacitor).
  // En desarrollo se sirve en 127.0.0.1 para que la vista previa local lo vea.
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
