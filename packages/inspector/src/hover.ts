import { commentBoxOpen, deepActiveElement, isTypingTarget } from './keys'
import { createLoop } from './loop'
import { createOverlay } from './overlay'
import { createPanel } from './panel'
import { isPinned } from './measurement'
import { ancestorAt, depthToBody, pickElement } from './picker'
import type { Root } from './root'
import type { Store } from './state'

/**
 * Hover: tracks the mouse, works out the hovered element once per frame,
 * and redraws the overlay. Also redraws on scroll, resize and size changes.
 */
export function createHover(root: Root, store: Store, ignore: string[]) {
  const overlay = createOverlay(root.shadow)
  const panel = createPanel(root.shadow, store)
  let x = -1
  let y = -1
  let base: Element | null = null // deepest element under the mouse ([ ] step from here)
  let watched: Element | null = null
  let watchedPin: Element | null = null
  const resizes = new ResizeObserver(() => loop.schedule())

  const frame = () => {
    const s = store.get()
    if (!s.active) {
      base = null
      root.layerFor(null) // the button must stay behind Agentation when we're off, too
      panel.update(null, null, false)
      return overlay.clear()
    }
    // While the mouse is on our panel, hover stays frozen (so a long panel can be scrolled).
    if (!s.panelHover) {
      const picked = x < 0 || s.buttonHover ? null : pickElement(x, y, root.host, ignore)
      let depth = s.depth
      if (picked !== base) {
        base = picked
        depth = 0 // new element: start again from the deepest one
      }
      if (base) depth = Math.min(depth, depthToBody(base))
      const hovered = base ? ancestorAt(base, depth) : null
      if (hovered !== s.hovered || depth !== s.depth) store.set({ hovered, depth })
    }
    // Redraw when the hovered or pinned element changes size.
    const { hovered, pinned } = store.get()
    root.layerFor(hovered)
    if (hovered !== watched || pinned !== watchedPin) {
      resizes.disconnect()
      if (hovered) resizes.observe(hovered)
      if (pinned) resizes.observe(pinned)
      watched = hovered
      watchedPin = pinned
    }
    const now = store.get()
    // While you type anywhere — e.g. in Agentation's comment box, which opens when you click
    // an element — hide everything we draw, so nothing covers the box you're typing in.
    // Agentation's box also counts while it's open, even if a click moved the cursor out of it.
    if (isTypingTarget(deepActiveElement()) || commentBoxOpen()) {
      panel.update(null, null, false)
      return overlay.clear()
    }
    overlay.render(now)
    const el = now.hovered
    const r = el?.isConnected ? el.getBoundingClientRect() : null
    // The panel also hides while measuring (Option held, or something pinned), so it never covers the red lines.
    panel.update(el, r && { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, now.active && now.showPanel && !now.altHeld && !isPinned(now))
  }
  const loop = createLoop(frame)

  const onMove = (e: PointerEvent) => {
    x = e.clientX
    y = e.clientY
    loop.schedule()
  }
  const onLeave = () => {
    x = y = -1
    loop.schedule()
  }
  const schedule = () => loop.schedule()

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('scroll', schedule, { capture: true, passive: true }) // capture: catches scrolling inside any box
  window.addEventListener('resize', schedule)
  window.addEventListener('focusin', schedule, true) // typing starts/stops → show/hide the panel (capture: before other tools can stop it)
  window.addEventListener('focusout', schedule, true)
  const unsubscribe = store.subscribe(schedule)

  return {
    destroy() {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('focusin', schedule, true)
      window.removeEventListener('focusout', schedule, true)
      unsubscribe()
      resizes.disconnect()
      loop.destroy()
      overlay.destroy()
      panel.destroy()
    },
  }
}
