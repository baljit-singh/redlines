import { defineConfig } from 'vitest/config'

// jsdom gives tests a fake browser page (document, window) to run against.
export default defineConfig({ define: { __VERSION__: '"0.0.0-test"' }, test: { environment: 'jsdom', include: ['test/**/*.test.ts'] } })
