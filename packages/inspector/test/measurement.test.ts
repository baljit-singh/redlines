import { describe, expect, it } from 'vitest'
import type { Rect } from '../src/geometry'
import { listenToKeys } from '../src/listen'
import { measurementFor } from '../src/measurement'
import { createStore, initialState } from '../src/state'

const R = (left: number, top: number, right: number, bottom: number): Rect => ({ left, top, right, bottom })
const make = (parent?: Element) => { const e = document.createElement('div'); (parent ?? document.body).appendChild(e); return e }
const labels = (m: ReturnType<typeof measurementFor>) => m!.lines.filter((l) => !l.dashed).map((l) => l.label).sort((a, b) => a - b)

describe('pin and clear with the keyboard', () => {
  it('S pins the hovered element, Esc clears it', () => {
    const card = make()
    const store = createStore({ ...initialState(), active: true, hovered: card })
    const stop = listenToKeys(store)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(card)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }))
    expect(store.get().pinned).toBe(null)
    stop()
  })
})

describe('measurementFor — what the red lines measure', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null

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
