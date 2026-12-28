import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { beside, EDGE, fromSpot, GAP, SAFE, SIZE, still, toSpot, trail } from '../src/dock'
import { recall, remember } from '../src/memory'
import { createRoot, type Root } from '../src/root'
import { createStore, initialState, toggled, type Store } from '../src/state'
import { createToggle, keyName } from '../src/toggle'

const vp = { w: 1000, h: 800 }
const box = (left: number, top: number, w = 44, h = 44) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h }) as DOMRect
const frames = (ms = 60) => new Promise((r) => setTimeout(r, ms))

describe('where the button goes', () => {
  it('sits above Agentation, lined up with its right end', () => {
    expect(beside(box(936, 736), vp)).toEqual({ x: 936, y: 736 - GAP - SIZE })
    expect(beside(box(683, 736, 297), vp)).toEqual({ x: 936, y: 736 - GAP - SIZE }) // opened into its full bar: no shift
  })
  it('goes below it when there is no room above', () => {
    expect(beside(box(500, 20), vp).y).toBe(20 + 44 + GAP)
  })
  it('keeps a dragged spot at the same distance from the nearest edges when the window changes size', () => {
    const spot = toSpot({ x: 900, y: 60 }, vp)
    expect(spot).toEqual({ right: 56, top: 60 })
    expect(fromSpot(spot, { w: 600, h: 500 })).toEqual({ x: 500, y: 60 })
  })
  it('never ends up off screen, and stays 24px from the edges', () => {
    expect(fromSpot({ left: 900, top: 700 }, { w: 400, h: 300 })).toEqual({ x: 400 - SIZE - SAFE, y: 300 - SIZE - SAFE })
    expect(fromSpot({ left: 0, top: 0 }, { w: 400, h: 300 })).toEqual({ x: SAFE, y: SAFE })
  })
})

describe('the spring that follows Agentation', () => {
  /** Drag Agentation at a steady speed (px/s) for a while, then stop. Offsets from our place next to it, frame by frame. */
  const run = (vx: number, vy: number, fps = 60, above = true) => {
    let t = still()
    const during = [], after = []
    for (let i = 0; i < fps * 0.4; i++) { t = trail(t, { x: vx / fps, y: vy / fps }, 1 / fps, above); during.push(t.offset) }
    for (let i = 0; i < fps; i++) { t = trail(t, { x: 0, y: 0 }, 1 / fps, above); after.push(t.offset) }
    return { during, after }
  }
  it('trails behind, wobbles a little past its place, then stops exactly on it', () => {
    const { during, after } = run(250, 0)
    expect(Math.min(...during.map((o) => o.x))).toBeLessThan(-12)
    const past = Math.max(...after.map((o) => o.x))
    expect(past).toBeGreaterThan(0.5)
    expect(past).toBeLessThan(8)
    expect(after[after.length - 1]).toEqual({ x: 0, y: 0 })
  })
  it('never overlaps Agentation or falls far behind, however fast the drag', () => {
    for (const [vx, vy] of [[0, -5000], [0, 5000], [5000, 0], [-3000, -3000]]) for (const above of [true, false]) {
      const { during, after } = run(vx, vy, 60, above)
      for (const o of [...during, ...after]) {
        expect(above ? o.y : -o.y).toBeLessThanOrEqual(GAP - 2)
        expect(Math.max(Math.abs(o.x), Math.abs(o.y))).toBeLessThanOrEqual(36)
      }
    }
  })
  it('feels the same at 60 and 120 frames a second', () => {
    const a = run(250, 0, 60).during, b = run(250, 0, 120).during
    expect(Math.abs(a[a.length - 1].x - b[b.length - 1].x)).toBeLessThan(2.5)
  })
})

describe('the button', () => {
  let root: Root, store: Store, ui: HTMLElement, fab: HTMLElement, toggle: { destroy(): void }
  let agentation: HTMLElement | null = null
  const start = () => {
    root = createRoot()
    store = createStore(initialState())
    toggle = createToggle(root.shadow, store)
    ui = root.shadow.querySelector('.ui')!
    fab = root.shadow.querySelector('.inspect')!
  }
  const pos = () => ({ x: parseFloat(ui.style.left), y: parseFloat(ui.style.top) })
  const corner = { x: 1024 - EDGE - SIZE, y: 768 - EDGE - SIZE } // jsdom's window is 1024 × 768
  const part = (sel: string) => root.shadow.querySelector<HTMLElement>(sel)!
  const mouse = (type: string, x: number, y: number, on: Element = fab) => on.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true, composed: true }))
  const drag = (dx: number, dy: number) => {
    mouse('pointerdown', 0, 0); mouse('pointermove', dx, dy, document.body); mouse('pointerup', dx, dy, document.body); fab.click()
  }
  /** A stand-in built like the real one: a toolbar inside a shadow root. */
  const addAgentation = (r: DOMRect) => {
    agentation = document.createElement('agentation-toolbar')
    const bar = document.createElement('div')
    bar.setAttribute('data-agentation-toolbar', '')
    bar.getBoundingClientRect = () => r
    agentation.attachShadow({ mode: 'open' }).append(bar)
    document.body.append(agentation)
    return { bar, moveTo(x: number, y: number) { r = box(x, y); bar.style.left = `${x}px` } }
  }

  beforeEach(() => localStorage.clear())
  afterEach(() => { toggle.destroy(); root.destroy(); agentation?.remove(); agentation = null })

  it('a click turns it on and opens the bar; × turns it off again', () => {
    start(); fab.click()
    expect(store.get().active).toBe(true)
    expect(ui.classList.contains('on')).toBe(true)
    expect(ui.classList.contains('open')).toBe(false) // settings stay closed until asked for
    fab.click()
    expect(store.get().active).toBe(true) // the inspect icon only shows that it's on
    part('.close').click()
    expect(store.get().active).toBe(false)
    expect(ui.classList.contains('on')).toBe(false)
  })
  it('the gear opens and closes the settings; turning off closes them too', () => {
    start(); fab.click(); part('.shortcuts').click()
    expect(ui.classList.contains('open')).toBe(true)
    part('.shortcuts').click()
    expect(ui.classList.contains('open')).toBe(false)
    part('.shortcuts').click(); store.set(toggled(store.get()))
    expect(ui.classList.contains('open')).toBe(false)
  })
  it('closes the settings on a click elsewhere, and on Esc without losing the pin', () => {
    start(); fab.click(); part('.shortcuts').click()
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true }))
    expect(ui.classList.contains('open')).toBe(false)
    part('.shortcuts').click()
    const later: string[] = []
    const spy = (e: KeyboardEvent) => later.push(e.code)
    window.addEventListener('keydown', spy, true)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })) // settings closed: not ours any more
    window.removeEventListener('keydown', spy, true)
    expect(ui.classList.contains('open')).toBe(false)
    expect(later).toEqual(['Escape'])
  })
  it('remembers the properties panel choice, also when turned off and on', () => {
    start(); fab.click()
    expect(part('.styles').getAttribute('aria-pressed')).toBe('true') // on the very first time
    part('.styles').click()
    expect(store.get().showPanel).toBe(false)
    expect(recall().panel).toBe(false)
    store.set(toggled(store.get())); store.set(toggled(store.get()))
    expect(store.get()).toMatchObject({ active: true, showPanel: false })
  })
  it('the open bar stays fully on screen when dragged to the other side, and keeps its direction', () => {
    start(); fab.click(); drag(-2000, 0)
    expect(ui.classList.contains('right')).toBe(true)
    expect(pos().x).toBe(136 - SIZE)
    part('.close').click(); drag(-2000, 0); fab.click()
    expect(pos().x).toBe(SAFE)
    expect(ui.classList.contains('left')).toBe(true) // now opens to the right
  })

  it('without Agentation: bottom-right corner, and a drag is remembered', () => {
    start()
    expect(pos()).toEqual(corner)
    drag(-500, -300)
    expect(store.get().active).toBe(false) // a drag isn't a click
    const there = pos()
    expect(there).toEqual({ x: corner.x - 500, y: corner.y - 300 })
    toggle.destroy(); root.destroy(); start()
    expect(pos()).toEqual(there)
  })
  it('follows Agentation when it arrives, moves and goes away', async () => {
    start()
    const a = addAgentation(box(960, 704)); await frames()
    expect(pos()).toEqual({ x: 960, y: 704 - GAP - SIZE })
    a.moveTo(300, 400); await frames(900) // it arrives on a spring
    expect(pos()).toEqual({ x: 300, y: 400 - GAP - SIZE })
    agentation!.remove(); await frames()
    expect(pos()).toEqual(corner)
  })
  it('dragged away: stays put when Agentation moves; dropped back near it: follows again', async () => {
    const a = addAgentation(box(960, 704)); start()
    drag(-900, 0)
    const there = pos()
    a.moveTo(300, 400); await frames()
    expect(pos()).toEqual(there)
    const home = { x: 300, y: 400 - GAP - SIZE }
    drag(home.x - there.x + 30, home.y - there.y + 20); await frames()
    expect(pos()).toEqual(home)
    expect(recall().spot).toBe(null)
    a.moveTo(500, 500); await frames(900)
    expect(pos().x).toBe(500)
  })
  it('shows the version at the bottom of the shortcuts', () => {
    start()
    expect(part('.version').textContent).toBe('Versionv0.0.0-test')
  })
  it('lists the keys that are really set', () => {
    expect(['KeyI', 'BracketLeft', 'Escape', 'Digit1'].map(keyName)).toEqual(['I', '[', 'Esc', '1'])
  })
  it('ignores broken saved data', () => {
    localStorage.setItem('redlines', '{oops'); start()
    expect(pos()).toEqual(corner)
    remember({ panel: false }); expect(recall().panel).toBe(false)
  })
})
