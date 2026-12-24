import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Stand in for React: run the effect straight away and keep its clean-up.
let unmount: (() => void) | undefined
vi.mock('react', () => ({ useEffect: (fn: () => (() => void) | undefined) => { unmount = fn() } }))
const destroy = vi.fn()
const initInspector = vi.fn(() => ({ destroy }))
vi.mock('../src/index', () => ({ initInspector }))
import { Inspector } from '../src/react'

const loaded = () => new Promise((r) => setTimeout(r, 20))
beforeEach(() => { unmount = undefined; vi.clearAllMocks() })
afterEach(() => vi.unstubAllEnvs())

describe('<Inspector />: loads redlines in development only', () => {
  it('development: starts with the given options, removed on unmount', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    Inspector({ ignore: ['.x'] }); await loaded()
    expect(initInspector).toHaveBeenCalledWith({ ignore: ['.x'] })
    unmount!()
    expect(destroy).toHaveBeenCalledOnce()
  })
  it('unmounted before it finished loading: never starts', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    Inspector({}); unmount!(); await loaded()
    expect(initInspector).not.toHaveBeenCalled()
  })
  it('production: does nothing', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    Inspector({ force: true }); await loaded()
    expect(initInspector).not.toHaveBeenCalled()
  })
})
