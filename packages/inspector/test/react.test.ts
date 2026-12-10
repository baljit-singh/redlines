import { describe, expect, it } from 'vitest'
import { isDevelopment } from '../src/react'

describe('isDevelopment — the React wrapper switches off in production builds', () => {
  it('off when NODE_ENV is "production"', () => {
    expect(isDevelopment('production')).toBe(false)
  })
  it('on in development', () => {
    expect(isDevelopment('development')).toBe(true)
  })
  it('on when NODE_ENV is missing (e.g. Vite with a linked package) — the localhost check still protects visitors', () => {
    expect(isDevelopment(undefined)).toBe(true)
  })
})
