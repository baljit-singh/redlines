import { describe, expect, it } from 'vitest'
import { shouldRun } from '../src/guard'

describe('shouldRun', () => {
  it('runs on your own computer', () => {
    expect(shouldRun('localhost', {})).toBe(true)
    expect(shouldRun('127.0.0.1', {})).toBe(true)
    expect(shouldRun('mysite.local', {})).toBe(true)
  })

  it('does not run on a real website', () => {
    expect(shouldRun('example.com', {})).toBe(false)
    expect(shouldRun('localhost.example.com', {})).toBe(false)
  })

  it('runs anywhere when forced', () => {
    expect(shouldRun('example.com', { force: true })).toBe(true)
  })
})
