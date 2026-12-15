import type { Store } from './state'

/**
 * The on/off button, bottom-left. It sits 72px up so it clears the
 * Next.js dev "N" button that lives in the corner.
 */
const CSS = `
  .toggle {
    position: fixed; left: 20px; bottom: 72px;
    width: 40px; height: 40px; border-radius: 50%;
    display: grid; place-items: center;
    border: 1px solid #2a2d35; background: #111214; color: #9ca3af;
    box-shadow: 0 2px 8px rgba(0,0,0,.25);
    cursor: pointer; pointer-events: auto; touch-action: none;
    transition: background .15s, color .15s, border-color .15s;
  }
  .toggle:hover { color: #e5e7eb; }
  .toggle.dragging { cursor: grabbing; }
  .toggle[aria-pressed="true"] { background: #2563eb; border-color: #2563eb; color: #fff; }
  .toggle:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
`

// A small "ruler square" icon.
const ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h3M4 14h3M9 4v3M14 4v3"/></svg>`

export function createToggle(shadow: ShadowRoot, store: { get: Store['get']; set: Store['set']; subscribe: Store['subscribe'] }) {
  const style = document.createElement('style')
  style.textContent = CSS
  const button = document.createElement('button')
  button.className = 'toggle'
  button.innerHTML = ICON
  button.title = 'Inspector (Option + I)'
  button.setAttribute('aria-label', 'Toggle inspector')

  const render = () => button.setAttribute('aria-pressed', String(store.get().active))
  // Drag to move. A press that moves less than 4px is a normal click;
  // anything more is a drag, and the click that follows is ignored.
  let start: { x: number; y: number; left: number; top: number } | null = null
  let dragged = false
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const r = button.getBoundingClientRect()
    start = { x: e.clientX, y: e.clientY, left: r.left, top: r.top }
    dragged = false
    button.setPointerCapture?.(e.pointerId)
  })
  button.addEventListener('pointermove', (e) => {
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (!dragged && Math.hypot(dx, dy) < 4) return
    dragged = true
    button.classList.add('dragging')
    const size = button.offsetWidth || 40
    const left = Math.min(Math.max(0, start.left + dx), window.innerWidth - size)
    const top = Math.min(Math.max(0, start.top + dy), window.innerHeight - size)
    button.style.left = `${left}px`
    button.style.top = `${top}px`
    button.style.bottom = 'auto'
  })
  const end = () => {
    start = null
    button.classList.remove('dragging')
  }
  button.addEventListener('pointerup', end)
  button.addEventListener('pointercancel', end)
  button.addEventListener('click', () => {
    if (dragged) { dragged = false; return }
    store.set({ active: !store.get().active })
  })
  const unsubscribe = store.subscribe(render)
  render()

  shadow.append(style, button)
  return {
    destroy() {
      unsubscribe()
      button.remove()
      style.remove()
    },
  }
}
