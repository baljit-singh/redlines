import { LAYER } from './root'
import { boxRect, type Line, type Rect } from './geometry'
import { measurementFor } from './measurement'
import type { State } from './state'
import { textRect } from './textbox'

/**
 * Draws on the sealed box: outline, text outline, size label, and
 * padding/margin tints for the hovered element.
 */
export type Sides = { top: number; right: number; bottom: number; left: number }

export const COLORS = {
  outline: '#0D99FF', // element outline + size label (Figma's selection blue)
  text: '#7DD3FC', // thin outline around the words of text
  padding: 'rgba(16, 185, 129, 0.22)', // green, like DevTools
  margin: 'rgba(249, 115, 22, 0.20)', // orange, like DevTools
  pinned: '#9747FF', // pinned element (purple, so it never looks like hover or a measurement)
  red: '#F24822', // distance lines and labels (Figma's redline colour)
}

/** The padding strips (inside the border) and margin strips (outside the box). Pure maths. */
export function tintRects(b: Rect, pad0: Sides, mar0: Sides, border0: Sides, sx = 1, sy = 1): { padding: Rect[]; margin: Rect[] } {
  // sx/sy: how much a CSS transform has scaled the element (1 = not scaled).
  const scale = (s: Sides): Sides => ({ top: s.top * sy, bottom: s.bottom * sy, left: s.left * sx, right: s.right * sx })
  const pad = scale(pad0)
  const mar = scale(mar0)
  const border = scale(border0)
  const inner = { left: b.left + border.left, top: b.top + border.top, right: b.right - border.right, bottom: b.bottom - border.bottom }
  const padding = [
    { left: inner.left, top: inner.top, right: inner.right, bottom: inner.top + pad.top },
    { left: inner.left, top: inner.bottom - pad.bottom, right: inner.right, bottom: inner.bottom },
    { left: inner.left, top: inner.top + pad.top, right: inner.left + pad.left, bottom: inner.bottom - pad.bottom },
    { left: inner.right - pad.right, top: inner.top + pad.top, right: inner.right, bottom: inner.bottom - pad.bottom },
  ]
  const margin = [
    { left: b.left, top: b.top - mar.top, right: b.right, bottom: b.top },
    { left: b.left, top: b.bottom, right: b.right, bottom: b.bottom + mar.bottom },
    { left: b.left - mar.left, top: b.top - mar.top, right: b.left, bottom: b.bottom + mar.bottom },
    { left: b.right, top: b.top - mar.top, right: b.right + mar.right, bottom: b.bottom + mar.bottom },
  ]
  const real = (r: Rect) => r.right - r.left > 0 && r.bottom - r.top > 0
  return { padding: padding.filter(real), margin: margin.filter(real) }
}

const CSS = `
  .layer, .layer * { position: fixed; pointer-events: none; box-sizing: border-box; }
  .layer { z-index: ${LAYER.outlines}; }
  .outline { border: 1px solid ${COLORS.outline}; }
  .text { border: 1px dashed ${COLORS.text}; }
  .pad { background: ${COLORS.padding}; }
  .mar { background: ${COLORS.margin}; }
  .size {
    padding: 2px 6px; border-radius: 4px; white-space: nowrap;
    background: ${COLORS.outline}; color: #fff;
    font: 600 11px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .pinned { border: 2px solid ${COLORS.pinned}; }
  .pinned > i { position: absolute; width: 6px; height: 6px; background: #fff; border: 1px solid ${COLORS.pinned}; } /* corner squares, centred on the border */
  .pinned > i:nth-child(1) { left: -4px; top: -4px; } .pinned > i:nth-child(2) { right: -4px; top: -4px; }
  .pinned > i:nth-child(3) { left: -4px; bottom: -4px; } .pinned > i:nth-child(4) { right: -4px; bottom: -4px; }
  .ref { border: 1px solid ${COLORS.red}; }
  .line { background: ${COLORS.red}; }
  .line.dashed { background: none; border: 0 dashed ${COLORS.red}; }
  .line.dashed.h { border-top-width: 1px; }
  .line.dashed.v { border-left-width: 1px; }
  .pill {
    padding: 1px 5px; border-radius: 4px; white-space: nowrap;
    background: ${COLORS.red}; color: #fff;
    font: 600 11px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  [hidden] { display: none !important; }
`

const sides = (cs: CSSStyleDeclaration, prop: 'padding' | 'margin' | 'border'): Sides => {
  const get = (side: string) => parseFloat(cs.getPropertyValue(prop === 'border' ? `border-${side}-width` : `${prop}-${side}`)) || 0
  return { top: get('top'), right: get('right'), bottom: get('bottom'), left: get('left') }
}

const place = (el: HTMLElement, r: Rect) => {
  el.style.left = `${r.left}px`
  el.style.top = `${r.top}px`
  el.style.width = `${r.right - r.left}px`
  el.style.height = `${r.bottom - r.top}px`
}

export function createOverlay(shadow: ShadowRoot) {
  const style = document.createElement('style')
  style.textContent = CSS
  const layer = document.createElement('div')
  layer.className = 'layer'
  const make = (cls: string) => {
    const d = document.createElement('div')
    d.className = cls
    layer.append(d)
    return d
  }
  // Tints first so the outlines are drawn on top of them.
  const pads = [0, 1, 2, 3].map(() => make('pad'))
  const mars = [0, 1, 2, 3].map(() => make('mar'))
  const pinnedBox = make('pinned')
  pinnedBox.append(...[0, 1, 2, 3].map(() => document.createElement('i')))
  const ref = make('ref')
  const outline = make('outline')
  const text = make('text')
  const size = make('size')
  // Lines and their labels are created as needed and reused.
  const lineEls: HTMLElement[] = []
  const pillEls: HTMLElement[] = []
  const lineAt = (i: number) => lineEls[i] ?? (lineEls[i] = make('line'))
  const pillAt = (i: number) => pillEls[i] ?? (pillEls[i] = make('pill'))
  const nbEls: HTMLElement[] = []
  const nbAt = (i: number) => nbEls[i] ?? (nbEls[i] = make('ref'))
  shadow.append(style, layer)

  const clear = () => (layer.hidden = true)

  function render(s: State) {
    const el = s.hovered
    if (!s.active || !el || !el.isConnected) return clear()

    // 1. READ everything first (avoids making the browser recalculate layout repeatedly).
    const r = el.getBoundingClientRect()
    // No size at all (e.g. <astro-dev-toolbar>, which draws its content inside itself): an outline
    // and "0 × 0" label in a far corner would only confuse, so draw nothing (the panel still shows).
    if (r.width === 0 && r.height === 0 && !(s.pinned && s.pinned.isConnected)) return clear()
    const box: Rect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
    const cs = getComputedStyle(el)
    // A transform (e.g. scale(1.1)) changes the on-screen size but not the CSS values: scale the tints to match.
    const he = el as HTMLElement
    const sx = he.offsetWidth ? r.width / he.offsetWidth : 1
    const sy = he.offsetHeight ? r.height / he.offsetHeight : 1
    const tints = tintRects(box, sides(cs, 'padding'), sides(cs, 'margin'), sides(cs, 'border'), sx, sy)
    const words = textRect(el)
    const vw = innerWidth
    const vh = innerHeight
    const pin = s.pinned && s.pinned.isConnected ? s.pinned.getBoundingClientRect() : null
    // Text is measured from its box, like Figma's text box.
    const m = measurementFor(s, boxRect)

    // 2. THEN write.
    layer.hidden = false
    place(outline, box)
    // While measuring, hide the tints so the red lines are easy to read.
    const tintsOn = !m
    pads.forEach((d, i) => (tintsOn && tints.padding[i] ? (place(d, tints.padding[i]), (d.hidden = false)) : (d.hidden = true)))
    mars.forEach((d, i) => (tintsOn && tints.margin[i] ? (place(d, tints.margin[i]), (d.hidden = false)) : (d.hidden = true)))
    if (pin) {
      place(pinnedBox, { left: pin.left - 1, top: pin.top - 1, right: pin.right + 1, bottom: pin.bottom + 1 })
      pinnedBox.hidden = false
    } else pinnedBox.hidden = true
    if (m?.ref && !(s.pinned && s.pinned.isConnected && s.pinned !== el)) {
      place(ref, m.ref) // Option alone: outline the container being measured to
      ref.hidden = false
    } else ref.hidden = true
    // Option + Shift: outline each neighbour being measured to.
    const nbs = m?.neighbours ?? []
    nbs.forEach((r, i) => (place(nbAt(i), r), (nbAt(i).hidden = false)))
    for (let i = nbs.length; i < nbEls.length; i++) nbEls[i].hidden = true
    drawLines(m ? m.lines : [])
    if (words && (words.left > box.left + 0.5 || words.right < box.right - 0.5 || words.top > box.top + 0.5 || words.bottom < box.bottom - 0.5)) {
      place(text, words)
      text.hidden = false
    } else text.hidden = true // words fill the box: no need for a second outline

    size.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`
    size.style.width = ''
    size.style.height = ''
    const lw = size.offsetWidth || 80
    const lh = size.offsetHeight || 18
    // Below the box, centred; above if no room; inside the bottom edge if neither.
    let top = box.bottom + 6
    if (top + lh > vh) top = box.top - lh - 6
    if (top < 0) top = Math.min(box.bottom, vh) - lh - 6
    const left = Math.min(Math.max(4, (box.left + box.right) / 2 - lw / 2), vw - lw - 4)
    size.style.left = `${left}px`
    size.style.top = `${top}px`
  }

  function drawLines(lines: Line[]) {
    let p = 0
    lines.forEach((l, i) => {
      const d = lineAt(i)
      const horizontal = l.y1 === l.y2
      d.className = `line ${horizontal ? 'h' : 'v'}${l.dashed ? ' dashed' : ''}`
      d.hidden = false
      if (horizontal) place(d, { left: l.x1, top: l.y1 - 0.5, right: l.x2, bottom: l.y1 + 0.5 })
      else place(d, { left: l.x1 - 0.5, top: l.y1, right: l.x1 + 0.5, bottom: l.y2 })
      if (l.dashed) return
      const pill = pillAt(p++)
      pill.hidden = false
      pill.textContent = `${l.label}`
      const w = pill.offsetWidth || 24
      const h = pill.offsetHeight || 16
      const cx = (l.x1 + l.x2) / 2
      const cy = (l.y1 + l.y2) / 2
      // Centred on the line; nudged beside it if the line is shorter than the label.
      const short = horizontal ? l.x2 - l.x1 < w + 4 : l.y2 - l.y1 < h + 4
      const left = horizontal ? cx - w / 2 : short ? cx + 4 : cx - w / 2
      const top = horizontal ? (short ? cy - h - 4 : cy - h / 2) : cy - h / 2
      pill.style.left = `${left}px`
      pill.style.top = `${top}px`
    })
    for (let i = lines.length; i < lineEls.length; i++) lineEls[i].hidden = true
    for (let i = p; i < pillEls.length; i++) pillEls[i].hidden = true
  }

  clear()
  return {
    render,
    clear,
    destroy() {
      layer.remove()
      style.remove()
    },
  }
}
