import { recall, remember, type Spot } from './memory'
import { later as after, nextFrame } from './timers'

/**
 * Where the button sits.
 *   - Normal place: bottom-right corner, above any small floating button already there.
 *   - Agentation on the page: just above its button, and it follows when Agentation is dragged,
 *     trailing a little behind on a soft spring.
 *   - Dragged by the user: stays exactly there (and no longer follows).
 *     Dropping it near its normal place puts it back.
 */
export const SIZE = 44 // same as Agentation's button
export const EDGE = 24
export const GAP = 8
export const SAFE = 24 // a dragged button always stays at least this far from the screen edges
const SNAP = 60 // drop this close to the normal place to go back to it
const SETTLE = 500 // keep following this long after the last change, so we also track Agentation's animations

// The spring between us and Agentation: about 60ms behind while it moves, a small wobble when it stops.
const STIFFNESS = 220
const DAMPING = 13
const STRETCH = 36 // never further than this from our place next to Agentation
const SQUEEZE = GAP - 2 // never closer to Agentation than 2px, so the buttons don't overlap

type Point = { x: number; y: number }
type Box = { left: number; top: number; right: number; bottom: number }
type Size = { w: number; h: number }

const clamp = (p: Point, vp: Size, m = 0): Point => ({
  x: Math.min(Math.max(m, p.x), Math.max(m, vp.w - SIZE - m)),
  y: Math.min(Math.max(m, p.y), Math.max(m, vp.h - SIZE - m)),
})

/** Above Agentation, lined up with its right end. No room above: below it. */
export function beside(b: Box, vp: Size): Point {
  const above = b.top - GAP - SIZE
  return clamp({ x: b.right - SIZE, y: above >= GAP ? above : b.bottom + GAP }, vp)
}

export function toSpot(p: Point, vp: Size): Spot {
  const right = vp.w - p.x - SIZE
  const bottom = vp.h - p.y - SIZE
  return { ...(p.x <= right ? { left: p.x } : { right }), ...(p.y <= bottom ? { top: p.y } : { bottom }) }
}

export function fromSpot(s: Spot, vp: Size): Point {
  return clamp({ x: s.left ?? vp.w - SIZE - (s.right ?? EDGE), y: s.top ?? vp.h - SIZE - (s.bottom ?? EDGE) }, vp, SAFE)
}

export type Trail = { offset: Point; speed: Point }
export const still = (): Trail => ({ offset: { x: 0, y: 0 }, speed: { x: 0, y: 0 } })

/**
 * One frame of the spring. `offset` is how far we are from our place next to Agentation; `moved` is how far
 * that place moved since the last frame. `above`: are we above Agentation (or below it)?
 */
export function trail(t: Trail, moved: Point, seconds: number, above: boolean): Trail {
  const axis = (from: number, v: number, min: number, max: number): [number, number] => {
    let o = Math.max(min, Math.min(max, from))
    const steps = Math.max(1, Math.ceil(seconds / 0.004)) // small steps: the same feel at 60 and 120 frames a second
    const dt = seconds / steps
    for (let i = 0; i < steps; i++) {
      v += (-STIFFNESS * o - DAMPING * v) * dt
      o += v * dt
      if (o < min || o > max) { o = Math.max(min, Math.min(max, o)); v = 0 }
    }
    return Math.abs(o) < 0.2 && Math.abs(v) < 5 ? [0, 0] : [o, v]
  }
  const [x, vx] = axis(t.offset.x - moved.x, t.speed.x, -STRETCH, STRETCH)
  const [y, vy] = axis(t.offset.y - moved.y, t.speed.y, above ? -STRETCH : -SQUEEZE, above ? SQUEEZE : STRETCH)
  return { offset: { x, y }, speed: { x: vx, y: vy } }
}

/** Agentation's toolbar. Newer versions keep it in a shadow root, older ones put it straight on the page. */
function findAgentation(): Element | null {
  const sel = '[data-agentation-toolbar], [data-feedback-toolbar]:not(redlines-root)' // we carry that mark too (root.ts)
  return document.querySelector('agentation-toolbar')?.shadowRoot?.querySelector(sel) ?? document.querySelector(sel)
}

/** A small floating element (chat button, dev tool…) covering this point, ignoring us. */
function floatingAt(x: number, y: number, host: Element): Box | null {
  for (let el of document.elementsFromPoint?.(x, y) ?? []) {
    if (el === host) continue
    // Tools often draw inside a shadow root: look at what's really under the point.
    for (let inner = el.shadowRoot?.elementFromPoint(x, y); inner && inner !== el; inner = el.shadowRoot?.elementFromPoint(x, y)) el = inner
    for (let cur: Element | null = el; cur; cur = cur.parentElement ?? ((cur.getRootNode() as ShadowRoot).host || null)) {
      if (getComputedStyle(cur).position !== 'fixed') continue
      const r = cur.getBoundingClientRect()
      if (r.width && r.width <= 360 && r.height <= 160) return r // bigger = a page layer or banner, not a button
      break
    }
  }
  return null
}

export function createDock(box: HTMLElement, handle: HTMLElement, host: Element, opts: { onPlace(p: Point): void; reach(): { left: number; right: number } }) {
  const vp = (): Size => ({ w: innerWidth, h: innerHeight })
  let spot = recall().spot ?? null
  let at: Point = { x: 0, y: 0 }
  let drag: { x: number; y: number; from: Point } | null = null
  let dragged = false
  let raf = 0
  let until = 0
  let last: { place: Point; time: number } | null = null // our place next to Agentation in the last frame; null: go straight there
  let swing = still()

  function corner(): Point {
    const v = vp()
    const p = { x: v.w - EDGE - SIZE, y: v.h - EDGE - SIZE }
    // Step up over whatever is there. A few tries is plenty for stacked buttons.
    for (let i = 0; i < 4; i++) {
      const hit = floatingAt(p.x + SIZE / 2, p.y + SIZE / 2, host) ?? floatingAt(p.x + SIZE / 2, p.y + SIZE - 2, host) ?? floatingAt(p.x + SIZE / 2, p.y + 2, host)
      if (!hit || hit.top - GAP - SIZE < 0) break
      p.y = hit.top - GAP - SIZE
    }
    return clamp(p, v)
  }

  /** Agentation's button or bar, if it's there and showing. */
  function agentation(): Box | null {
    const r = findAgentation()?.getBoundingClientRect()
    return r?.height ? r : null
  }

  /** The normal place right now. Agentation's settings, when open, simply sit above us. */
  function home(): Point {
    const r = agentation()
    return r ? beside(r, vp()) : corner()
  }

  /** `layout`: the place to lay the bar out for, so a wobble doesn't flip which way it opens. */
  function move(p: Point, layout = p) {
    at = p
    box.style.left = `${p.x}px`
    box.style.top = `${p.y}px`
    opts.onPlace(layout)
  }

  function place() {
    if (drag) return
    const r = spot ? null : agentation()
    if (!r) {
      last = null
      return move(spot ? fromSpot(spot, vp()) : corner())
    }
    const p = beside(r, vp())
    const time = performance.now()
    if (last && !calm()) swing = trail(swing, { x: p.x - last.place.x, y: p.y - last.place.y }, Math.min(0.05, (time - last.time) / 1000), p.y < r.top)
    else swing = still()
    last = { place: p, time }
    move({ x: p.x + swing.offset.x, y: p.y + swing.offset.y }, p)
  }
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const swinging = () => !!(swing.offset.x || swing.offset.y || swing.speed.x || swing.speed.y)

  const frame = () => {
    watch()
    place()
    raf = performance.now() < until || (last && swinging()) ? nextFrame(frame) : 0
  }
  /** Something may have moved: follow it until things are quiet again. */
  const follow = () => {
    until = performance.now() + SETTLE
    if (raf) return
    if (last) last.time = performance.now() // we were resting: don't count that time
    raf = nextFrame(frame)
  }
  /** The window changed size: go straight to the new place, no spring. */
  const resized = () => {
    last = null
    follow()
  }

  // Watch for Agentation (or anything else) being added, removed, moved or opened.
  const pageWatcher = new MutationObserver(follow)
  const toolWatcher = new MutationObserver(follow)
  let body: Element | null = null
  let tool: Node | null = null
  function watch() {
    if (document.body !== body) {
      // Some sites swap the whole <body> when changing page.
      pageWatcher.disconnect()
      pageWatcher.observe(document.documentElement, { childList: true })
      body = document.body
      if (body) pageWatcher.observe(body, { childList: true })
    }
    const now = document.querySelector('agentation-toolbar')?.shadowRoot ?? findAgentation()
    if (now !== tool) {
      toolWatcher.disconnect()
      tool = now
      if (tool) toolWatcher.observe(tool, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'aria-hidden'] })
    }
  }

  // Drag to move. Less than 4px is a normal click; more is a drag, and the click that follows is ignored.
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, from: at }
    last = null
    dragged = false
  }
  const onMove = (e: PointerEvent) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!dragged && Math.hypot(dx, dy) < 4) return
    if (!dragged) handle.setPointerCapture?.(e.pointerId) // not earlier: it would steal clicks from the buttons inside
    dragged = true
    box.classList.add('dragging')
    const v = vp()
    const p = clamp({ x: drag.from.x + dx, y: drag.from.y + dy }, v, SAFE)
    const r = opts.reach() // how far the open bar sticks out on each side: keep that on screen too
    move({ x: Math.max(r.left, Math.min(p.x, v.w - SIZE - r.right)), y: p.y })
  }
  const up = () => {
    if (!drag) return
    drag = null
    box.classList.remove('dragging')
    if (dragged) {
      const h = home()
      spot = Math.hypot(at.x - h.x, at.y - h.y) <= SNAP ? null : toSpot(at, vp())
      remember({ spot })
    }
    follow()
  }
  handle.addEventListener('pointerdown', down)
  // On window: a quick drag leaves the button before we've recognised it as one.
  window.addEventListener('pointermove', onMove, true)
  window.addEventListener('pointerup', up, true)
  window.addEventListener('pointercancel', up, true)
  window.addEventListener('resize', resized)
  window.addEventListener('load', follow)
  // Tools drawn deep inside the page don't show up in the watchers above: look again once things have loaded.
  const later = [1000, 3000].map((ms) => after(follow, ms))
  watch()
  place()

  return {
    /** Was the last press a drag? Asking clears it. */
    wasDragged() {
      const d = dragged
      dragged = false
      return d
    },
    destroy() {
      cancelAnimationFrame(raf)
      later.forEach(clearTimeout)
      pageWatcher.disconnect()
      toolWatcher.disconnect()
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
      window.removeEventListener('resize', resized)
      window.removeEventListener('load', follow)
    },
  }
}
