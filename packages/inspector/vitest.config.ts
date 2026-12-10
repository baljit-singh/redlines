import { defineConfig } from 'vitest/config'

// jsdom gives tests a fake browser page (document, window) to run against.
export default defineConfig({ test: { environment: 'jsdom', include: ['test/**/*.test.ts'] } })
