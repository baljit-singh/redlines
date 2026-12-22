import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// Library mode: builds two files the example sites import —
// dist/index.js (the tool) and dist/react.js (the React wrapper).
export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) }, // shown in the shortcuts panel
  build: {
    lib: {
      entry: { index: 'src/index.ts', react: 'src/react.tsx' },
      formats: ['es'],
    },
    rollupOptions: { external: ['react', 'react/jsx-runtime'] },
    emptyOutDir: false,
  },
})
