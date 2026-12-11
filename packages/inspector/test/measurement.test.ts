import { describe, expect, it } from 'vitest'
import type { Rect } from '../src/geometry'
import { listenToKeys } from '../src/listen'
import { measurementFor } from '../src/measurement'
import { createStore, initialState } from '../src/state'

const R = (left: number, top: number, right: number, bottom: number): Rect => ({ left, top, right, bottom })
const make = (parent?: Element) => { const e = document.createElement('div'); (parent ?? document.body).appendChild(e); return e }
const labels = (m: ReturnType<typeof measurementFor>) => m!.lines.filter((l) => !l.dashed).map((l) => l.label).sort((a, b) => a - b)

describe('pin and clear with the keyboard', () => {
  it('Option + P pins the hovered element, Esc clears it', () => {
    const card = make()
    const store = createStore({ ...initialState(), active: true, hovered: card })
    const stop = listenToKeys(store)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', altKey: true, bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(card)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(null)
    stop()
  })
})

describe('Option + P toggles the pin', () => {
  const optionP = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', altKey: true, bubbles: true, cancelable: true }))

  it('on the pinned element it unpins; on another element it moves the pin there', () => {
    const a = make(); const b = make()
    const store = createStore({ ...initialState(), active: true, hovered: a })
    const stop = listenToKeys(store)
    optionP()
    expect(store.get().pinned).toBe(a) // pin
    optionP()
    expect(store.get().pinned).toBe(null) // same element again → unpin
    optionP()
    store.set({ hovered: b })
    optionP()
    expect(store.get().pinned).toBe(b) // different element → pin moves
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

  it('hug-text mode measures text from where its words end', () => {
    const card = make(); const p = make(card); p.textContent = 'Padding 24 / 32, gap 16.'
    rects.set(card, R(0, 0, 320, 108)); rects.set(p, R(32, 60, 288, 84))
    const words = (e: Element) => (e === p ? R(32, 60, 207, 84) : rectOf(e))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hugText: true, hovered: p }, rectOf, words)
    expect(labels(m)).toEqual([24, 32, 60, 113])
    const box = measurementFor({ ...initialState(), active: true, altHeld: true, hugText: false, hovered: p }, rectOf, words)
    expect(labels(box)).toEqual([24, 32, 32, 60])
  })

  it('nothing while Option is not held', () => {
    const parent = make(); const child = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    expect(measurementFor({ ...initialState(), active: true, hovered: child }, rectOf, rectOf)).toBe(null)
  })

  it('Option alone: hovered element to its container', () => {
    const parent = make(); const child = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(32, 24, 368, 276))
    const m = measurementFor({ ...initialState(), active: true, altHeld: true, hovered: child }, rectOf, rectOf)
    expect(m!.ref).toEqual(R(0, 0, 400, 300))
    expect(labels(m)).toEqual([24, 24, 32, 32])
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
