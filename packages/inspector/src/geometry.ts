/**
 * The measuring maths. Pure functions: rectangles in, lines out.
 * No page access here, so every case can be checked with exact numbers.
 */
export type Rect = { left: number; top: number; right: number; bottom: number }

/** One line to draw. `label` is the rounded pixel distance; dashed lines are guides with no label. */
export type Line = { x1: number; y1: number; x2: number; y2: number; label: number; dashed?: boolean }

const contains = (outer: Rect, inner: Rect) =>
  inner.left >= outer.left && inner.top >= outer.top && inner.right <= outer.right && inner.bottom <= outer.bottom

const mid = (a: number, b: number) => (a + b) / 2

const hLine = (y: number, x1: number, x2: number): Line => ({ x1: Math.min(x1, x2), y1: y, x2: Math.max(x1, x2), y2: y, label: Math.round(Math.abs(x2 - x1)) })
const vLine = (x: number, y1: number, y2: number): Line => ({ x1: x, y1: Math.min(y1, y2), x2: x, y2: Math.max(y1, y2), label: Math.round(Math.abs(y2 - y1)) })
const dashed = (l: Line): Line => ({ ...l, label: 0, dashed: true })

/**
 * Distances between a reference box `a` (the pinned element or the container)
 * and the hovered box `b`. Four cases:
 *   1. one inside the other → four insets
 *   2. apart, but lined up on one axis → one gap
 *   3. apart diagonally → a horizontal and a vertical gap, plus dashed guides
 *   4. overlapping → offsets between matching edges
 * Lines whose distance rounds to 0 are dropped.
 */
export function measure(a: Rect, b: Rect): Line[] {
  const lines: Line[] = []

  // 1. Containment (either way round): insets on all four sides.
  if (contains(a, b) || contains(b, a)) {
    const [outer, inner] = contains(a, b) ? [a, b] : [b, a]
    const cx = mid(inner.left, inner.right)
    const cy = mid(inner.top, inner.bottom)
    lines.push(vLine(cx, outer.top, inner.top), vLine(cx, inner.bottom, outer.bottom))
    lines.push(hLine(cy, outer.left, inner.left), hLine(cy, inner.right, outer.right))
    return lines.filter((l) => l.label > 0)
  }

  const xOverlap = b.left < a.right && b.right > a.left
  const yOverlap = b.top < a.bottom && b.bottom > a.top

  // 4. Overlapping: offsets between matching edges, drawn through the hovered box's centre.
  if (xOverlap && yOverlap) {
    const cx = mid(b.left, b.right)
    const cy = mid(b.top, b.bottom)
    lines.push(hLine(cy, a.left, b.left), hLine(cy, a.right, b.right))
    lines.push(vLine(cx, a.top, b.top), vLine(cx, a.bottom, b.bottom))
    return lines.filter((l) => l.label > 0)
  }

  // Edge of `a` facing `b`, and edge of `b` facing `a`, on each axis.
  const bIsRight = b.left >= a.right
  const bIsBelow = b.top >= a.bottom
  const ax = bIsRight ? a.right : a.left
  const bx = bIsRight ? b.left : b.right
  const ay = bIsBelow ? a.bottom : a.top
  const by = bIsBelow ? b.top : b.bottom

  // 2a. Side by side: one horizontal gap, through the middle of the shared height.
  if (yOverlap) {
    lines.push(hLine(mid(Math.max(a.top, b.top), Math.min(a.bottom, b.bottom)), ax, bx))
    return lines.filter((l) => l.label > 0)
  }

  // 2b. One above the other: one vertical gap, through the middle of the shared width.
  if (xOverlap) {
    lines.push(vLine(mid(Math.max(a.left, b.left), Math.min(a.right, b.right)), ay, by))
    return lines.filter((l) => l.label > 0)
  }

  // 3. Diagonal. Gaps run from the hovered box's centre lines to the
  // reference box's edges; dashed guides extend those edges to meet them.
  const cx = mid(b.left, b.right)
  const cy = mid(b.top, b.bottom)
  lines.push(hLine(cy, ax, bx), vLine(cx, ay, by))
  lines.push(dashed(vLine(ax, ay, cy)), dashed(hLine(ay, ax, cx)))
  return lines.filter((l) => l.dashed || l.label > 0)
}

/**
 * What Option measures to when nothing is pinned: the nearest ancestor whose
 * box is actually bigger than the element on at least one side. Skips
 * same-size wrappers and elements with no box (rectOf returns null).
 */
export function referenceContainer(el: Element, rectOf: (e: Element) => Rect | null): Element | null {
  const r = rectOf(el)
  if (!r) return el.parentElement
  for (let p = el.parentElement; p; p = p.parentElement) {
    const pr = rectOf(p)
    if (pr && (pr.left < r.left || pr.top < r.top || pr.right > r.right || pr.bottom > r.bottom)) return p
  }
  return null
}

/** An element's box on screen, or null if it has no box (display: contents). */
export function boxRect(el: Element): Rect | null {
  if (getComputedStyle(el).display === 'contents') return null
  const { left, top, right, bottom } = el.getBoundingClientRect()
  return { left, top, right, bottom }
}
