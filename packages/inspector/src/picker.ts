/**
 * Finding what's under the mouse.
 *
 * document.elementsFromPoint(x, y) returns every element stacked at that
 * point, top first. We take the first one that isn't part of our own tool
 * or another dev tool (like Agentation).
 */
export const DEFAULT_IGNORE = ['[data-agentation-portal]', 'agentation-toolbar']

export function pickElement(x: number, y: number, host: Element, ignore: string[]): Element | null {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el === host || host.contains(el)) continue
    if (ignore.some((sel) => el.closest(sel))) continue
    // The dark backdrop around a dialog counts as the dialog itself: treat it as empty space.
    if (el.tagName === 'DIALOG') {
      const r = el.getBoundingClientRect()
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null
    }
    return el
  }
  return null
}

/** The dialog whose dark backdrop is under the mouse (outside the dialog's own box), or null. */
export function backdropAt(x: number, y: number, host: Element, ignore: string[]): Element | null {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el === host || host.contains(el)) continue
    if (ignore.some((sel) => el.closest(sel))) continue
    if (el.tagName !== 'DIALOG') return null
    const r = el.getBoundingClientRect()
    return x < r.left || x > r.right || y < r.top || y > r.bottom ? el : null
  }
  return null
}

/** Step `depth` levels up from an element ([ key), stopping at <body>. */
export function ancestorAt(el: Element, depth: number): Element {
  let cur = el
  for (let i = 0; i < depth && cur !== document.body && cur.parentElement; i++) cur = cur.parentElement
  return cur
}

/** How many [ presses it takes to reach <body>. */
export function depthToBody(el: Element): number {
  let n = 0
  for (let cur = el; cur !== document.body && cur.parentElement; cur = cur.parentElement) n++
  return n
}
