import { measure, referenceContainer, type Line, type Rect } from './geometry'
import type { State } from './state'

/**
 * Decides WHAT to measure, then hands it to the maths (geometry.ts):
 *   - Something pinned          → pinned element ↔ hovered element (no Option needed)
 *   - Option + Shift            → hovered element ↔ its nearest neighbour on each side
 *   - Nothing pinned, no Option → nothing
 *   - Option alone              → hovered element ↔ its nearest bigger container,
 *                                 one line per side, zeros hidden
 *
 * boxOf: an element's box. Text is measured from its box, like a Figma text box.
 */
export function measurementFor(s: State, boxOf: (e: Element) => Rect | null): { ref: Rect | null; target: Rect; lines: Line[]; neighbours: Rect[] } | null {
  if (!s.active || !s.hovered || !(s.altHeld || isPinned(s))) return null
  const target = boxOf(s.hovered)
  if (!target) return null

  const pinned = s.pinned && s.pinned.isConnected && s.pinned !== s.hovered ? s.pinned : null
  if (pinned) {
    const ref = boxOf(pinned)
    if (ref) {
      // If one is inside the other, measure to the inside of the outer one's border
      // (same rule as Option alone). Separate boxes still measure edge to edge.
      const within = (o: Rect, i: Rect) => o.left <= i.left && o.top <= i.top && o.right >= i.right && o.bottom >= i.bottom
      const a = within(ref, target) ? insideBorder(pinned, ref) : ref
      const b = within(target, ref) ? insideBorder(s.hovered, target) : target
      return { ref, target, lines: measure(a, b), neighbours: [] }
    }
  }

  if (s.shiftHeld && s.altHeld) {
    const { lines, neighbours } = nearestNeighbours(s.hovered, target, boxOf)
    return { ref: null, target, lines, neighbours }
  }

  // An open modal dialog or popover sits on its own layer, above the page: its parent is the
  // screen, not the page element it happens to live in. Elements inside it measure as usual.
  const layer = topLayerOf(s.hovered)
  let container = referenceContainer(s.hovered, boxOf)
  if (layer && (!container || !layer.contains(container))) container = null
  const ref = container ? boxOf(container) : layer ? screenBox() : null
  if (!ref) return null

  // Lines end at the INSIDE of the container's border, like Figma (strokes don't
  // count as space by default). So 24 padding + 1px border reads 24, matching the
  // Padding row. The outline is still drawn on the outer edge.
  const inner = container ? insideBorder(container, ref) : ref

  // One line per side through the element's middle; sides that round to 0 are hidden.
  const T = target
  const cx = (T.left + T.right) / 2
  const cy = (T.top + T.bottom) / 2
  const lines = [line(T.right, cy, inner.right, cy), line(inner.left, cy, T.left, cy), line(cx, inner.top, cx, T.top), line(cx, T.bottom, cx, inner.bottom)].filter((l) => l.label > 0)
  return { ref, target, lines, neighbours: [] }
}

const line = (x1: number, y1: number, x2: number, y2: number): Line => ({
  x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2),
  label: Math.round(Math.abs(x2 - x1) + Math.abs(y2 - y1)),
})

/** The open modal dialog or popover (top layer) the element is in, or is, if any. */
export function topLayerOf(el: Element): Element | null {
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
    try { if (cur.matches(':modal, :popover-open')) return cur } catch { return null } // older browsers: no top layer support
  }
  return null
}

/** The visible screen, without scrollbars. */
const screenBox = (): Rect => ({ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight })

/** Is something pinned that's still on the page? Then we're measuring, no Option needed. */
export const isPinned = (s: State) => !!s.pinned && s.pinned.isConnected

/**
 * Option + Shift: the gap to the closest neighbour on each side.
 * Neighbours = the other elements in the same parent (siblings), after stepping up
 * through any same-size wrappers. Rules:
 *   - in line: left/right neighbours must share some of the element's height;
 *     up/down neighbours must share some of its width (so nothing diagonal)
 *   - only neighbours fully on that side count (overlapping ones are skipped)
 *   - the closest one wins; gaps of 0 are hidden; no neighbour = nothing on that side
 * Lines run through the middle of the part both boxes share.
 */
/** A box shrunk by the element's border widths: the inside edge of its stroke. */
function insideBorder(el: Element, r: Rect): Rect {
  const cs = getComputedStyle(el)
  const bw = (side: string) => parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0
  return { left: r.left + bw('left'), right: r.right - bw('right'), top: r.top + bw('top'), bottom: r.bottom - bw('bottom') }
}

export function nearestNeighbours(el: Element, T: Rect, boxOf: (e: Element) => Rect | null): { lines: Line[]; neighbours: Rect[] } {
  // Invisible wrappers exactly the same size as the element don't count: step up through them,
  // so the wrapper's siblings become the neighbours (same rule as finding the container).
  // A top-layer dialog or popover has no neighbours: the page under it is on another layer.
  const layer = topLayerOf(el)
  let self: Element = el
  while (self !== layer && self.parentElement && self.parentElement !== document.body && same(boxOf(self.parentElement), T)) self = self.parentElement
  const others = self !== layer && self.parentElement ? Array.from(self.parentElement.children).filter((c) => c !== self) : []
  type Best = { gap: number; r: Rect } | null
  let left: Best = null, right: Best = null, up: Best = null, down: Best = null
  for (const c of others) {
    const r = boxOf(c)
    if (!r) continue
    const sharesHeight = r.top < T.bottom && r.bottom > T.top
    const sharesWidth = r.left < T.right && r.right > T.left
    if (sharesHeight && r.left >= T.right && (!right || r.left - T.right < right.gap)) right = { gap: r.left - T.right, r }
    if (sharesHeight && r.right <= T.left && (!left || T.left - r.right < left.gap)) left = { gap: T.left - r.right, r }
    if (sharesWidth && r.top >= T.bottom && (!down || r.top - T.bottom < down.gap)) down = { gap: r.top - T.bottom, r }
    if (sharesWidth && r.bottom <= T.top && (!up || T.top - r.bottom < up.gap)) up = { gap: T.top - r.bottom, r }
  }
  const lines: Line[] = []
  const neighbours: Rect[] = []
  const midY = (r: Rect) => (Math.max(r.top, T.top) + Math.min(r.bottom, T.bottom)) / 2
  const midX = (r: Rect) => (Math.max(r.left, T.left) + Math.min(r.right, T.right)) / 2
  const add = (b: Best, draw: (r: Rect) => Line) => {
    if (!b || Math.round(b.gap) <= 0) return
    lines.push(draw(b.r))
    neighbours.push(b.r)
  }
  add(right, (r) => line(T.right, midY(r), r.left, midY(r)))
  add(left, (r) => line(r.right, midY(r), T.left, midY(r)))
  add(down, (r) => line(midX(r), T.bottom, midX(r), r.top))
  add(up, (r) => line(midX(r), r.bottom, midX(r), T.top))
  return { lines, neighbours }
}

const same = (r: Rect | null, T: Rect) =>
  !!r && Math.abs(r.left - T.left) < 0.5 && Math.abs(r.top - T.top) < 0.5 && Math.abs(r.right - T.right) < 0.5 && Math.abs(r.bottom - T.bottom) < 0.5
