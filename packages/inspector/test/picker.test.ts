import { afterEach, describe, expect, it, vi } from 'vitest'
import { ancestorAt, backdropAt, depthToBody, pickElement } from '../src/picker'
import { tintRects } from '../src/overlay'
import { createLoop } from '../src/loop'

afterEach(() => { document.body.innerHTML = '' })

describe('pickElement — what is under the mouse', () => {
  const stub = (els: Element[]) => { (document as any).elementsFromPoint = () => els }

  it('skips our own tool', () => {
    const host = document.createElement('redlines-root'); const card = document.createElement('div')
    document.body.append(card, host)
    stub([host, card, document.body])
    expect(pickElement(10, 10, host, [])).toBe(card)
  })

  it('skips Agentation (or anything in the ignore list)', () => {
    const host = document.createElement('redlines-root')
    const portal = document.createElement('div'); portal.setAttribute('data-agentation-portal', '')
    const agButton = document.createElement('button'); portal.append(agButton)
    const card = document.createElement('div')
    document.body.append(card, portal, host)
    stub([agButton, card])
    expect(pickElement(10, 10, host, ['[data-agentation-portal]'])).toBe(card)
  })

  it("treats a dialog's dark backdrop as empty space, but picks the dialog itself", () => {
    const host = document.createElement('redlines-root'); const dialog = document.createElement('dialog')
    document.body.append(dialog, host)
    dialog.getBoundingClientRect = () => ({ left: 100, top: 100, right: 300, bottom: 300, width: 200, height: 200, x: 100, y: 100, toJSON() {} }) as DOMRect
    stub([dialog, document.body])
    expect(pickElement(10, 10, host, [])).toBe(null) // on the backdrop
    expect(pickElement(150, 150, host, [])).toBe(dialog) // on the dialog
  })

  it('backdropAt finds the dialog only when the mouse is on its dark backdrop', () => {
    const host = document.createElement('redlines-root'); const dialog = document.createElement('dialog')
    document.body.append(dialog, host)
    dialog.getBoundingClientRect = () => ({ left: 100, top: 100, right: 300, bottom: 300, width: 200, height: 200, x: 100, y: 100, toJSON() {} }) as DOMRect
    stub([dialog, document.body])
    expect(backdropAt(10, 10, host, [])).toBe(dialog)
    expect(backdropAt(150, 150, host, [])).toBe(null)
    stub([document.body])
    expect(backdropAt(10, 10, host, [])).toBe(null)
  })

  it('returns null when there is nothing', () => {
    stub([])
    expect(pickElement(10, 10, document.createElement('div'), [])).toBe(null)
  })
})

describe('ancestorAt — stepping out with [ and ]', () => {
  it('steps up one parent per level, and stops at <body>', () => {
    const card = document.createElement('div'); const title = document.createElement('h3'); const word = document.createElement('span')
    card.append(title); title.append(word); document.body.append(card)
    expect(ancestorAt(word, 0)).toBe(word)
    expect(ancestorAt(word, 1)).toBe(title)
    expect(ancestorAt(word, 2)).toBe(card)
    expect(ancestorAt(word, 99)).toBe(document.body)
    expect(depthToBody(word)).toBe(3)
  })
})

describe('tintRects — padding and margin areas', () => {
  it('scales the strips for transformed elements (scale 1.1)', () => {
    const border = { left: 0, top: 0, right: 352, bottom: 110 }
    const t = tintRects(border, { top: 24, right: 32, bottom: 24, left: 32 }, { top: 0, right: 0, bottom: 0, left: 0 }, { top: 0, right: 0, bottom: 0, left: 0 }, 1.1, 1.1)
    const top = t.padding.find((r) => r.top === 0)!
    expect(top.bottom).toBeCloseTo(26.4)
    const left = t.padding.find((r) => r.left === 0 && r.right < 100)!
    expect(left.right).toBeCloseTo(35.2)
  })

  it('works out the padding (inside) and margin (outside) strips', () => {
    const border = { left: 100, top: 100, right: 300, bottom: 200 }
    const t = tintRects(border, { top: 24, right: 32, bottom: 24, left: 32 }, { top: 8, right: 0, bottom: 16, left: 0 }, { top: 1, right: 1, bottom: 1, left: 1 })
    // padding sits inside the 1px border
    expect(t.padding).toContainEqual({ left: 101, top: 101, right: 299, bottom: 125 }) // top strip, 24px
    expect(t.padding).toContainEqual({ left: 101, top: 125, right: 133, bottom: 175 }) // left strip, 32px
    // margin sits outside the box
    expect(t.margin).toContainEqual({ left: 100, top: 92, right: 300, bottom: 100 }) // top, 8px
    expect(t.margin).toContainEqual({ left: 100, top: 200, right: 300, bottom: 216 }) // bottom, 16px
    // zero-size strips are skipped
    expect(t.margin).toHaveLength(2)
  })
})

describe('createLoop — at most one update per frame', () => {
  it('many requests in one frame → one update', () => {
    const frames: (() => void)[] = []
    const fn = vi.fn()
    const loop = createLoop(fn, (cb) => { frames.push(cb); return frames.length }, () => {})
    loop.schedule(); loop.schedule(); loop.schedule()
    expect(frames).toHaveLength(1)
    frames[0]()
    expect(fn).toHaveBeenCalledTimes(1)
    loop.schedule()
    expect(frames).toHaveLength(2)
  })
})
