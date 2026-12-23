import { describe, expect, it } from 'vitest'
import type { Rect } from '../src/geometry'
import { listenToKeys } from '../src/listen'
import { measurementFor } from '../src/measurement'
import { createStore, initialState } from '../src/state'

const R = (left: number, top: number, right: number, bottom: number): Rect => ({ left, top, right, bottom })
const make = (parent?: Element) => { const e = document.createElement('div'); (parent ?? document.body).appendChild(e); return e }
const labels = (m: ReturnType<typeof measurementFor>) => m!.lines.filter((l) => !l.dashed).map((l) => l.label).sort((a, b) => a - b)

describe('pin with the keyboard', () => {
  it('Option + P pins the hovered element; Esc does not unpin', () => {
    const card = make()
    const store = createStore({ ...initialState(), active: true, hovered: card })
    const stop = listenToKeys(store)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', altKey: true, bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(card)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(card) // Esc is left to the site
    stop()
  })
})

describe('Option + P toggles the pin', () => {
  const optionP = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', altKey: true, bubbles: true, cancelable: true }))

  it('on the pinned element it unpins; on another element it also unpins (the pin never moves)', () => {
    const a = make(); const b = make()
    const store = createStore({ ...initialState(), active: true, hovered: a })
    const stop = listenToKeys(store)
    optionP()
    expect(store.get().pinned).toBe(a) // pin
    optionP()
    expect(store.get().pinned).toBe(null) // same element again → unpin
    optionP() // pin a again
    store.set({ hovered: b })
    optionP()
    expect(store.get().pinned).toBe(null) // different element → still just unpins
    stop()
  })
})

describe('measurementFor — what the red lines measure', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null

  it('by default, text is measured from its box (like a Figma text box), not from where the words end', () => {
    const card = make(); const p = make(card); p.textContent = 'Padding 24 / 32, gap 16.'
    rects.set(card, R(0, 0, 320, 108)); rects.set(p, R(32, 60, 288, 84))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: p }, rectOf)
    expect(m!.target).toEqual(R(32, 60, 288, 84))
    expect(labels(m)).toEqual([24, 32, 32, 60])
  })

  it('nothing while Option is not held', () => {
    const parent = make(); const child = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    expect(measurementFor({ ...initialState(), active: true, hovered: child }, rectOf, rectOf)).toBe(null)
  })

  it('pinned: measures without holding Option', () => {
    const a = make(); const b = make()
    rects.set(a, R(0, 0, 320, 108)); rects.set(b, R(336, 0, 656, 108))
    expect(labels(measurementFor({ ...initialState(), active: true, hovered: b, pinned: a }, rectOf, rectOf))).toEqual([16])
  })

  it('pinned, hovering the pin itself, no Option: measures it to its container', () => {
    const parent = make(); const a = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(a, R(10, 10, 390, 290))
    expect(labels(measurementFor({ ...initialState(), active: true, hovered: a, pinned: a }, rectOf, rectOf))).toEqual([10, 10, 10, 10])
  })

  it('a pin that was removed from the page does not count: needs Option again', () => {
    const parent = make(); const child = make(parent); const gone = document.createElement('div')
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    expect(measurementFor({ ...initialState(), active: true, hovered: child, pinned: gone }, rectOf, rectOf)).toBe(null)
  })

  it('Option alone: hovered element to its container', () => {
    const parent = make(); const child = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: child }, rectOf, rectOf)
    expect(m!.ref).toEqual(R(0, 0, 400, 300))
    expect(labels(m)).toEqual([24, 24, 32, 32])
  })

  it('Option alone: lines stop inside the container border (24 padding + 1px border reads 24, like Figma)', () => {
    const parent = make(); const child = make(parent)
    ;(parent as HTMLElement).style.border = '1px dashed #D4D4D4'
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(25, 25, 375, 275))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: child }, rectOf, rectOf)
    expect(m!.ref).toEqual(R(0, 0, 400, 300)) // outline stays on the outer edge
    expect(labels(m)).toEqual([24, 24, 24, 24])
  })

  it('pinned title inside a bordered card: lines stop inside the border too', () => {
    const card = make(); const title = make(card)
    ;(card as HTMLElement).style.border = '1px dashed #D4D4D4'
    rects.set(card, R(0, 0, 400, 300)); rects.set(title, R(25, 25, 375, 45))
    const both = (pinned: Element, hovered: Element) => labels(measurementFor({ ...initialState(), active: true, pinned, hovered }, rectOf, rectOf)).sort((x, y) => x - y)
    expect(both(title, card)).toEqual([24, 24, 24, 254])
    expect(both(card, title)).toEqual([24, 24, 24, 254])
  })

  it('Option alone: skips a same-size wrapper and measures to the bigger grandparent', () => {
    const grand = make(); const wrapper = make(grand); const child = make(wrapper)
    rects.set(grand, R(0, 0, 400, 300)); rects.set(wrapper, R(40, 40, 200, 100)); rects.set(child, R(40, 40, 200, 100))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: child }, rectOf, rectOf)
    expect(m!.ref).toEqual(R(0, 0, 400, 300))
    expect(labels(m)).toEqual([40, 40, 200, 200])
  })

  it('Option + pinned: distance between the pinned and hovered elements', () => {
    const a = make(); const b = make()
    rects.set(a, R(0, 0, 320, 108)); rects.set(b, R(336, 0, 656, 108))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: b, pinned: a }, rectOf, rectOf)
    expect(labels(m)).toEqual([16])
  })

  it('hovering the pinned element itself falls back to its container', () => {
    const parent = make(); const a = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(a, R(10, 10, 390, 290))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: a, pinned: a }, rectOf, rectOf)
    expect(labels(m)).toEqual([10, 10, 10, 10])
  })

  it('a pinned element that was removed from the page is ignored', () => {
    const parent = make(); const child = make(parent); const gone = document.createElement('div')
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: child, pinned: gone }, rectOf, rectOf)
    expect(m!.ref).toEqual(R(0, 0, 400, 300))
  })
})

describe('Option alone — container edges, zeros hidden', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null
  const grid = make()
  const c1 = make(grid); make(grid); make(grid)
  rects.set(grid, R(0, 0, 992, 108)); rects.set(c1, R(0, 0, 320, 108))

  it('hides sides that round to 0 (Card one touches the grid on three sides)', () => {
    expect(labels(measurementFor({ ...initialState(), active: true, altHeld: true, hovered: c1 }, rectOf))).toEqual([672])
  })
})

describe('Pin + hover', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null
  const grid = make()
  const c1 = make(grid); const c2 = make(grid); const title = make(c1)
  rects.set(grid, R(0, 0, 992, 108)); rects.set(c1, R(0, 0, 320, 108)); rects.set(c2, R(336, 0, 656, 108)); rects.set(title, R(32, 24, 288, 52))
  const st = (pinned: Element, hovered: Element) => ({ ...initialState(), active: true, altHeld: true, pinned, hovered })

  it('separate boxes: only the gap between them', () => {
    expect(labels(measurementFor(st(c1, c2), rectOf))).toEqual([16])
  })

  it('pinned title, hovering its card: title to the card’s four edges', () => {
    expect(labels(measurementFor(st(title, c1), rectOf))).toEqual([24, 32, 32, 56])
  })

  it('pinned card, hovering its title: title to the card’s four edges', () => {
    expect(labels(measurementFor(st(c1, title), rectOf))).toEqual([24, 32, 32, 56])
  })

  it('hovering the pinned element itself: its container, zeros hidden', () => {
    expect(labels(measurementFor(st(c1, c1), rectOf))).toEqual([672])
  })

  it('zero sides are hidden (title flush with the card’s top and left)', () => {
    rects.set(title, R(0, 0, 288, 52))
    expect(labels(measurementFor(st(c1, title), rectOf))).toEqual([32, 56])
    rects.set(title, R(32, 24, 288, 52))
  })
})

describe('Option + Shift — distance to the nearest neighbour', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null
  const st = (hovered: Element, extra = {}) => ({ ...initialState(), active: true, altHeld: true, shiftHeld: true, hovered, ...extra })
  // A row of three cards (16px gaps), like the test page.
  const grid = make(); const c1 = make(grid); const c2 = make(grid); const c3 = make(grid)
  rects.set(grid, R(0, 0, 992, 108)); rects.set(c1, R(0, 0, 320, 108)); rects.set(c2, R(336, 0, 656, 108)); rects.set(c3, R(672, 0, 992, 108))

  it('Card one: 16 to Card two (the closest on its right), not to Card three', () => {
    const m = measurementFor(st(c1), rectOf)!
    expect(labels(m)).toEqual([16])
    expect(m.neighbours).toEqual([R(336, 0, 656, 108)])
  })

  it('Card two: 16 on both sides', () => {
    expect(labels(measurementFor(st(c2), rectOf))).toEqual([16, 16])
  })

  it('a title and its subtext stacked in a card: the gap between them', () => {
    const card = make(); const title = make(card); const sub = make(card)
    rects.set(card, R(0, 0, 320, 108)); rects.set(title, R(32, 24, 288, 52)); rects.set(sub, R(32, 60, 288, 84))
    expect(labels(measurementFor(st(title), rectOf))).toEqual([8])
    expect(labels(measurementFor(st(sub), rectOf))).toEqual([8])
  })

  it('ignores neighbours that are not in line (diagonal)', () => {
    const box = make(); const a = make(box); const b = make(box)
    rects.set(box, R(0, 0, 400, 400)); rects.set(a, R(0, 0, 100, 100)); rects.set(b, R(200, 200, 300, 300))
    expect(labels(measurementFor(st(a), rectOf))).toEqual([])
  })

  it('ignores neighbours that overlap it', () => {
    const box = make(); const a = make(box); const b = make(box)
    rects.set(box, R(0, 0, 400, 100)); rects.set(a, R(0, 0, 100, 100)); rects.set(b, R(50, 0, 150, 100))
    expect(labels(measurementFor(st(a), rectOf))).toEqual([])
  })

  it('a neighbour touching it shows nothing on that side (0 is hidden)', () => {
    const box = make(); const a = make(box); const b = make(box)
    rects.set(box, R(0, 0, 400, 100)); rects.set(a, R(0, 0, 100, 100)); rects.set(b, R(100, 0, 200, 100))
    expect(labels(measurementFor(st(a), rectOf))).toEqual([])
  })

  it('skips neighbours with no box', () => {
    const box = make(); const a = make(box); const ghost = make(box); const b = make(box)
    rects.set(box, R(0, 0, 400, 100)); rects.set(a, R(0, 0, 100, 100)); rects.set(ghost, null); rects.set(b, R(120, 0, 200, 100))
    expect(labels(measurementFor(st(a), rectOf))).toEqual([20])
  })

  it('steps up through same-size wrappers to find neighbours (the Case 1 row)', () => {
    const section = make(); const title = make(section); const wrap = make(section); const row = make(wrap); const below = make(section)
    rects.set(section, R(0, 0, 500, 300)); rects.set(title, R(24, 24, 300, 44)); rects.set(wrap, R(24, 60, 454, 124)); rects.set(row, R(24, 60, 454, 124)); rects.set(below, R(24, 140, 400, 160))
    expect(labels(measurementFor(st(row), rectOf))).toEqual([16, 16])
  })

  it('does not step up when the wrapper is bigger (it is a real container)', () => {
    const outer = make(); const side = make(outer); const wrap = make(outer); const a = make(wrap)
    rects.set(outer, R(0, 0, 500, 100)); rects.set(side, R(0, 0, 100, 100)); rects.set(wrap, R(120, 0, 400, 100)); rects.set(a, R(140, 20, 200, 80))
    expect(labels(measurementFor(st(a), rectOf))).toEqual([])
  })

  it('Shift without Option does nothing', () => {
    expect(measurementFor({ ...initialState(), active: true, shiftHeld: true, hovered: c1 }, rectOf)).toBe(null)
  })

  it('a pin wins over Shift: pinned ↔ hovered as usual', () => {
    expect(labels(measurementFor(st(c3, { pinned: c1 }), rectOf))).toEqual([352])
  })
})
