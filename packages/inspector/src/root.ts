/**
 * The sealed box. One invisible, full-screen layer that holds all of the
 * tool's visuals inside a shadow root, so site CSS can't reach in and our
 * CSS can't leak out.
 *
 * It's also a "popover": that puts it in the browser's top layer, so it can
 * sit above native dialogs and popovers (which ignore z-index).
 */
export type Root = {
  host: HTMLElement
  shadow: ShadowRoot
  raise(): void
  destroy(): void
}

// Resets everything a popover or the site might give our host element.
const HOST_STYLE = [
  'all: initial',
  'position: fixed',
  'inset: 0',
  'width: 100vw',
  'height: 100vh',
  'max-width: none',
  'max-height: none',
  'margin: 0',
  'padding: 0',
  'border: 0',
  'background: transparent',
  'overflow: visible',
  'pointer-events: none', // the layer itself never catches the mouse
  'z-index: 2147483647', // fallback for browsers without popover support
].join(';')

// Inside the box: undo anything inherited from the page (font, colour, etc.).
const BASE_CSS = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  .rl { font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: #e5e7eb; }
`

export function createRoot(): Root {
  const host = document.createElement('redlines-root')
  host.setAttribute('style', HOST_STYLE)
  const canPopover = typeof host.showPopover === 'function'
  if (canPopover) host.setAttribute('popover', 'manual')

  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = BASE_CSS
  shadow.appendChild(style)

  // Attached to <html>, not <body>: site rules like "body > *:last-child"
  // or a grid on <body> must never see us.
  document.documentElement.appendChild(host)

  const show = () => {
    if (canPopover && host.isConnected && !host.matches(':popover-open')) host.showPopover()
  }
  // Hiding and showing again moves us back to the top of the top layer.
  const raise = () => {
    if (!canPopover || !host.isConnected) return
    if (host.matches(':popover-open')) host.hidePopover()
    host.showPopover()
  }
  show()

  // When another dialog or popover opens, it lands above us; climb back on top.
  const onToggle = (e: Event) => {
    if (e.target !== host && (e as ToggleEvent).newState === 'open') raise()
  }
  document.addEventListener('toggle', onToggle, true)
  // Older browsers don't fire "toggle" for <dialog>; watch for the "open" attribute instead.
  const observer = new MutationObserver((records) => {
    if (records.some((r) => r.target !== host && (r.target as Element).hasAttribute?.('open'))) raise()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['open'], subtree: true })

  return {
    host,
    shadow,
    raise,
    destroy() {
      document.removeEventListener('toggle', onToggle, true)
      observer.disconnect()
      host.remove()
    },
  }
}
