// Build der App (Vite): fünf Seiten, dazu der Service Worker mit der Liste aller gebauten Dateien.
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './', // die App läuft unter jeder Adresse, auch in einem Unterordner
  build: {
    rolldownOptions: { input: ['index.html', 'skript.html', 'skript.de.html', 'quiz.html', 'hilfe.html'] },
    chunkSizeWarningLimit: 700,
  },
  // symcrys findet sein WebAssembly neben den eigenen Dateien; der Entwicklungsserver darf es nicht bündeln
  optimizeDeps: { exclude: ['symcrys'] },
  plugins: [
    VitePWA({
      strategies: 'injectManifest', // eigener Service Worker (sw.js), der Build setzt nur die Dateiliste ein
      srcDir: '.',
      filename: 'sw.ts',
      injectRegister: false, // angemeldet wird er von der App selbst
      manifest: false, // public/manifest.webmanifest
      injectManifest: {
        rollupFormat: 'iife',
        globPatterns: ['**/*.{js,css,html,png,ico,svg,webmanifest,woff2,wasm}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // das WebAssembly von symcrys hat rund 3,6 MB
      },
    }),
  ],
});
