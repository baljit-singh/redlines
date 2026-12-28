import { commentBoxOpen, deepActiveElement, isTypingTarget } from './keys'
import { createLoop } from './loop'
import { createOverlay } from './overlay'
import { createPanel } from './panel'
import { isPinned } from './measurement'
import { ancestorAt, backdropAt, depthToBody, pickElement } from './picker'
import type { Root } from './root'
import type { Store } from './state'
import { later } from './timers'

/**
 * Is the page being pulled past its top or bottom? Safari reports that bounce as scrolling, other browsers
 * don't. What we've drawn moves along by itself, so leave it alone: looking under the mouse again would pick
 * whatever happens to pass by. Safari sends one more scroll event when the page is back in place.
 */
function bouncing(): boolean {
  const page = document.documentElement
  return scrollY < 0 || scrollY > page.scrollHeight - page.clientHeight + 1 // + 1: scrollY can have decimals
}

/**
 * Hover: tracks the mouse, works out the hovered element once per frame,
 * and redraws the overlay. Also redraws on scroll, resize and size changes.
 */
export function createHover(root: Root, store: Store, ignore: string[]) {
  const overlay = createOverlay(root.shadow, () => loop.schedule())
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
      const backdrop = !picked && x >= 0 && !s.buttonHover ? backdropAt(x, y, root.host, ignore) : null
      if (hovered !== s.hovered || depth !== s.depth || backdrop !== s.backdrop) store.set({ hovered, depth, backdrop })
    }
    // Redraw when the hovered or pinned element changes size.
    const { hovered, pinned } = store.get()
    root.layerFor(hovered)
    if (hovered !== watched || pinned !== watchedPin) {
      resizes.disconnect()
      if (hovered) resizes.observe(hovered)
      if (pinned) resizes.observe(pinned)
      if (hovered || pinned) resizes.observe(document.body) // the page got longer or shorter: things may have moved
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
    // On a dialog's dark backdrop: no outline (it covers the whole screen), only its colour in the panel.
    if (!now.hovered && now.backdrop) {
      panel.backdrop(now.backdrop, now.showPanel && !now.altHeld && !isPinned(now))
      return
    }
    const el = now.hovered
    const r = el?.isConnected ? el.getBoundingClientRect() : null
    // The panel also hides while measuring (Option held, or something pinned), so it never covers the red lines.
    panel.update(el, r && { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, now.active && now.showPanel && !now.altHeld && !isPinned(now))
  }
  const loop = createLoop(frame)

  const onMove = (e: PointerEvent) => {
    x = e.clientX
    y = e.clientY
    // "Mouse is on our button/panel" is cleared by a leave event, which never fires if our UI
    // moves out from under the mouse (e.g. a dialog it sat in closes). Any move outside us clears it.
    const s = store.get()
    if ((s.buttonHover || s.panelHover) && !e.composedPath().includes(root.host)) store.set({ buttonHover: false, panelHover: false })
    loop.schedule()
  }
  const onLeave = () => {
    x = y = -1
    loop.schedule()
  }
  const schedule = () => loop.schedule()
  // Some pages move things a moment AFTER a scroll (parallax). Redraw once more when scrolling settles,
  // so the outline and pin catch up instead of staying where the element was.
  let settle: ReturnType<typeof setTimeout> | undefined
  const onScroll = (e: Event) => {
    clearTimeout(settle)
    if (e.target === document && bouncing()) return
    loop.schedule()
    settle = later(schedule, 100)
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('scroll', onScroll, { capture: true, passive: true }) // capture: catches scrolling inside any box
  window.addEventListener('resize', schedule)
  window.addEventListener('focusin', schedule, true) // typing starts/stops → show/hide the panel (capture: before other tools can stop it)
  window.addEventListener('focusout', schedule, true)
  // An element that moves when you hover it (a card that lifts) has only just started moving when we draw. Redraw where it ends up.
  window.addEventListener('transitionend', schedule, true)
  window.addEventListener('animationend', schedule, true)
  const unsubscribe = store.subscribe(schedule)

  return {
    destroy() {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onScroll, true)
      clearTimeout(settle)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('focusin', schedule, true)
      window.removeEventListener('focusout', schedule, true)
      window.removeEventListener('transitionend', schedule, true)
      window.removeEventListener('animationend', schedule, true)
      unsubscribe()
      resizes.disconnect()
      loop.destroy()
      overlay.destroy()
      panel.destroy()
    },
  }
}
