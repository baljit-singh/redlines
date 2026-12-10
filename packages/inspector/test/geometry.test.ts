import { describe, expect, it } from 'vitest'
import { measure, referenceContainer, type Rect } from '../src/geometry'
import { figmaTextBox, hasOwnText, unionRects } from '../src/textbox'

const R = (left: number, top: number, right: number, bottom: number): Rect => ({ left, top, right, bottom })
const labels = (lines: { label: number; dashed?: boolean }[]) => lines.filter((l) => !l.dashed).map((l) => l.label).sort((a, b) => a - b)

describe('measure — the four kinds of distance', () => {
  it('one box inside another: four insets', () => {
    expect(labels(measure(R(0, 0, 200, 100), R(32, 24, 168, 76)))).toEqual([24, 24, 32, 32])
  })

  it('pinned box inside the hovered one: still four insets', () => {
    expect(labels(measure(R(32, 24, 168, 76), R(0, 0, 200, 100)))).toEqual([24, 24, 32, 32])
  })

  it('one box above the other: a single gap', () => {
    expect(labels(measure(R(0, 0, 100, 50), R(0, 66, 100, 90)))).toEqual([16])
  })

  it('side by side: a single gap', () => {
    expect(labels(measure(R(0, 0, 100, 50), R(116, 10, 200, 40)))).toEqual([16])
  })

  it('diagonal: horizontal and vertical gaps, with dashed guide lines', () => {
    const lines = measure(R(0, 0, 50, 50), R(70, 80, 120, 130))
    expect(labels(lines)).toEqual([20, 30])
    expect(lines.some((l) => l.dashed)).toBe(true)
  })

  it('overlapping: offsets between matching edges', () => {
    expect(labels(measure(R(0, 0, 100, 100), R(50, 50, 150, 150)))).toEqual([50, 50, 50, 50])
  })

  it('edges that line up exactly are not labelled (no "0" lines)', () => {
    expect(labels(measure(R(0, 0, 200, 100), R(0, 24, 200, 76)))).toEqual([24, 24])
  })

  it('rounds to the nearest whole pixel', () => {
    expect(labels(measure(R(0, 0, 100, 50), R(0, 81.5, 100, 90)))).toEqual([32])
  })

  it('draws the gap line between the two boxes', () => {
    const [line] = measure(R(0, 0, 100, 50), R(0, 66, 100, 90))
    expect(line).toMatchObject({ x1: 50, y1: 50, x2: 50, y2: 66 })
  })
})

describe('referenceContainer — what Option measures to', () => {
  const rects = new Map<Element, Rect | null>()
  const rectOf = (e: Element) => rects.get(e) ?? null
  const make = (parent?: Element) => { const e = document.createElement('div'); parent?.appendChild(e); return e }

  it('skips a wrapper exactly the same size, and one with no box (display: contents)', () => {
    const grand = make(); const contents = make(grand); const wrapper = make(contents); const child = make(wrapper)
    rects.set(grand, R(0, 0, 400, 300))
    rects.set(contents, null)
    rects.set(wrapper, R(40, 40, 200, 100))
    rects.set(child, R(40, 40, 200, 100))
    expect(referenceContainer(child, rectOf)).toBe(grand)
  })

  it('uses the direct parent when it is bigger', () => {
    const parent = make(); const child = make(parent)
    rects.set(parent, R(0, 0, 400, 300)); rects.set(child, R(10, 10, 100, 100))
    expect(referenceContainer(child, rectOf)).toBe(parent)
  })

  it('returns null when nothing above is bigger', () => {
    const lone = make(); rects.set(lone, R(0, 0, 10, 10))
    expect(referenceContainer(lone, rectOf)).toBe(null)
  })
})

describe('text boxes', () => {
  it('knows when an element holds its own text', () => {
    const p = document.createElement('p'); p.textContent = 'Hello'
    const card = document.createElement('div'); card.append('\n  ', p, '\n')
    expect(hasOwnText(p)).toBe(true)
    expect(hasOwnText(card)).toBe(false)
  })

  it('combines the rectangles of each line of text into one box', () => {
    // two lines of text: the second is shorter
    expect(unionRects([R(10, 0, 300, 20), R(10, 20, 180, 40)])).toEqual(R(10, 0, 300, 40))
    expect(unionRects([])).toBe(null)
    expect(unionRects([R(5, 5, 5, 25), R(10, 0, 50, 20)])).toEqual(R(10, 0, 50, 20)) // ignores zero-width rects
  })
  it('text box: width from the words, height from the line boxes (like a Figma text layer)', () => {
    // words: 18px font glyphs (taller font box trimmed); content box: 28px line height
    const words = R(32, 26.5, 210, 46.5)
    const content = R(32, 24, 288, 52)
    expect(figmaTextBox(words, content, 'block')).toEqual(R(32, 24, 210, 52))
    // inline text (a <span> inside a line) keeps the words' own box
    expect(figmaTextBox(words, content, 'inline')).toEqual(words)
  })
})
