import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHover } from '../src/hover'
import { createRoot } from '../src/root'
import { createStore, initialState } from '../src/state'

// jsdom has no layout: say which element is under the mouse, and how long the page is.
let under: Element
const page = document.documentElement
const scrollTo = (y: number) => {
  vi.stubGlobal('scrollY', y)
  document.dispatchEvent(new Event('scroll'))
}
const settled = () => new Promise((r) => setTimeout(r, 200))

describe('scrolling', () => {
  const link = document.createElement('a'), header = document.createElement('nav')
  let root: ReturnType<typeof createRoot>, hover: ReturnType<typeof createHover>, store: ReturnType<typeof createStore>
  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    document.elementsFromPoint = () => [under]
    Object.defineProperty(page, 'scrollHeight', { value: 2000, configurable: true })
    Object.defineProperty(page, 'clientHeight', { value: 800, configurable: true })
    header.append(link); document.body.append(header)
    root = createRoot(); store = createStore({ ...initialState(), active: true }); hover = createHover(root, store, [])
    under = link
    const move = new Event('pointermove', { bubbles: true })
    window.dispatchEvent(Object.assign(move, { clientX: 10, clientY: 10 }))
    await settled()
    expect(store.get().hovered).toBe(link)
    under = header // from here on, something else is under the mouse
  })
  afterEach(() => { hover.destroy(); root.destroy(); header.remove(); vi.unstubAllGlobals() })

  it('picks what is under the mouse now', async () => {
    scrollTo(100); await settled()
    expect(store.get().hovered).toBe(header)
  })
  it('keeps the element while Safari bounces the page past its top or bottom', async () => {
    scrollTo(0); scrollTo(-20); await settled() // the bounce also calls off the late redraw of the scroll before it
    scrollTo(1230); await settled()
    under = link; scrollTo(1200); await settled()
    expect(store.get().hovered).toBe(link)
  })
})
