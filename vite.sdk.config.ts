import { defineConfig } from 'vite';

/**
 * Configuration dédiée à la compilation autonome du SDK NÉO
 * (formats ESM + IIFE autonome sans dépendance à React).
 */
export default defineConfig({
  build: {
    outDir: 'dist-sdk',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: 'src/sdk/index.ts',
      name: 'NeoCompanionBundle',
      formats: ['es', 'iife'],
      fileName: (format) => (format === 'es' ? 'neo-sdk.es.js' : 'neo-sdk.iife.js'),
    },
    rollupOptions: {
      output: {
        exports: 'named',
      },
    },
  },
});
