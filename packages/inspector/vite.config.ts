import { defineConfig } from 'vite'

// Library mode: builds two files the example sites import —
// dist/index.js (the tool) and dist/react.js (the React wrapper).
export default defineConfig({
  build: {
    lib: {
      entry: { index: 'src/index.ts', react: 'src/react.tsx' },
      formats: ['es'],
    },
    rollupOptions: { external: ['react', 'react/jsx-runtime'] },
    emptyOutDir: false,
  },
})
