import { afterEach, describe, expect, it } from 'vitest'
import { holdOf, steps } from '../src/follow'
import { createOverlay } from '../src/overlay'
import { initialState } from '../src/state'

describe('the outline moves with what it surrounds', () => {
  afterEach(() => { document.body.innerHTML = '' })
  const page = (html: string) => { document.body.innerHTML = html; return document.querySelector('#t')! }

  it('knows how an element is held', () => {
    expect(holdOf(page('<main><h2 id="t">Hi</h2></main>'))).toEqual({ fixed: false, sticky: null, slides: [] })
    expect(holdOf(page('<nav style="position:sticky"><a id="t">Hi</a></nav>')).sticky?.tagName).toBe('NAV')
    expect(holdOf(page('<div style="position:fixed"><p><b id="t">Hi</b></p></div>')).fixed).toBe(true)
    // Sticky inside a box that cuts off its content sticks to that box, not to the screen.
    expect(holdOf(page('<div style="overflow-y:hidden"><nav style="position:sticky"><a id="t">Hi</a></nav></div>')).sticky).toBe(null)
  })
  it('a fixed element in a blurred or transformed box moves with that box', () => {
    expect(holdOf(page('<div style="transform:scale(1)"><b id="t" style="position:fixed">Hi</b></div>')).fixed).toBe(false)
    expect(holdOf(page('<nav style="position:sticky;transform:scale(1)"><b id="t" style="position:fixed">Hi</b></nav>')).sticky?.tagName).toBe('NAV')
  })
  it('pauses along the scroll while something sticky in the box is stuck', () => {
    const y = (rest: [number, number]) => steps({ axis: 'y', max: 1000, way: -1, rest }).map((k) => [k.offset, k.transform])
    expect(y([0, 0])).toEqual([[0, 'translateY(0px)'], [1, 'translateY(-1000px)']])
    expect(y([200, 700])).toEqual([[0, 'translateY(0px)'], [0.2, 'translateY(-200px)'], [0.7, 'translateY(-200px)'], [1, 'translateY(-500px)']])
  })
  it('knows which scrolling boxes it is in, and skips the ones an absolute element escapes', () => {
    const inBox = (style: string) => {
      const el = page(`<div id="box" style="overflow-y:auto"><p id="t" style="${style}">Hi</p></div>`)
      const box = document.querySelector('#box')!
      Object.defineProperties(box, { scrollHeight: { value: 500 }, clientHeight: { value: 200 } })
      return holdOf(el).slides.map((s) => [s.box.id, s.axis, s.max])
    }
    expect(inBox('')).toEqual([['box', 'y', 300]])
    expect(inBox('position:absolute')).toEqual([])
  })
  it('is part of the page for page content, and tied to the screen for a fixed one', () => {
    Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList // jsdom doesn't have it
    const host = document.createElement('div')
    const shadow = host.attachShadow({ mode: 'open' })
    const overlay = createOverlay(shadow)
    const layer = shadow.querySelector<HTMLElement>('.layer')!
    const hover = (html: string) => {
      const el = page(html)
      el.getBoundingClientRect = () => ({ left: 100, top: 200, right: 300, bottom: 240, width: 200, height: 40 }) as DOMRect
      overlay.render({ ...initialState(), active: true, hovered: el })
    }
    hover('<h2 id="t">Hi</h2>')
    expect(layer.style.position).toBe('absolute')
    hover('<nav style="position:fixed"><a id="t">Hi</a></nav>')
    expect(layer.style.position).toBe('fixed')
    overlay.destroy()
  })
})
