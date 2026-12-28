/**
 * The sealed box. One invisible, sizeless element that holds all of the
 * tool's visuals inside a shadow root, so site CSS can't reach in and our
 * CSS can't leak out.
 *
 * It's also a "popover": that puts it in the browser's top layer, so it can
 * sit above native dialogs and popovers (which ignore z-index).
 *
 * With Agentation on the page we stay out of the top layer, and our parts slot in
 * between Agentation's own (see LAYER). We only climb up while you inspect
 * something that's in the top layer itself.
 */
export type Root = {
  host: HTMLElement
  shadow: ShadowRoot
  /** Pick the right layer for the element being inspected. */
  layerFor(el: Element | null): void
  destroy(): void
}

/** From back to front. Agentation: highlights 99994+, numbered markers 99998, toolbar 100000, comment box 100001. */
export const LAYER = {
  outlines: 99990, // behind everything Agentation draws
  panels: 99999, // our panel and button: in front of the markers, behind the toolbar
}
const AGENTATION = 'agentation-toolbar, [data-agentation-toolbar]'

// Resets everything a popover or the site might give our host element.
const HOST_STYLE = [
  'all: initial',
  'position: absolute', // not fixed: the outlines inside must be able to scroll with the page
  'inset: 0 auto auto 0',
  'width: 0',
  'height: 0',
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
`

export function createRoot(): Root {
  const host = document.createElement('redlines-root')
  host.setAttribute('style', HOST_STYLE)
  // Agentation's own mark for "this is a tool, not the page": it won't comment on us or freeze us.
  host.setAttribute('data-feedback-toolbar', '')
  const canPopover = typeof host.showPopover === 'function'
  if (canPopover) host.setAttribute('popover', 'manual')

  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = BASE_CSS
  shadow.appendChild(style)

  // Attached to <html>, not <body>: site rules like "body > *:last-child"
  // or a grid on <body> must never see us.
  document.documentElement.appendChild(host)

  // A modal dialog blocks clicks on everything outside it, so while one is open we live inside it.
  const topModal = (): Element | null => {
    const all = document.querySelectorAll('dialog')
    for (let i = all.length - 1; i >= 0; i--) if (all[i].matches(':modal')) return all[i]
    return null
  }
  const moveHome = () => {
    const home = topModal() ?? document.documentElement
    if (host.parentNode === home) return
    home.appendChild(host) // moving drops us out of the top layer
    if (!below) show()
    removal.disconnect()
    if (home !== document.documentElement) removal.observe(document.documentElement, { childList: true, subtree: true })
  }
  // A site can delete an open dialog without closing it: no event fires, and we'd be gone with it.
  // Only watched while we live inside a dialog.
  const removal = new MutationObserver(() => {
    if (!host.isConnected) moveHome()
  })

  let below = false // sharing the page's layers with Agentation, outside the top layer
  const layerFor = (el: Element | null) => {
    const inTopLayer = canPopover && (!!el?.closest(':popover-open, dialog:modal') || !!topModal())
    const want = !inTopLayer && !!document.querySelector(AGENTATION)
    if (want === below) return
    below = want
    // "contents": the box itself disappears, so each part takes its own place among the page's layers.
    host.style.display = below ? 'contents' : 'block'
    if (!below) show()
    else if (canPopover && host.matches(':popover-open')) host.hidePopover()
  }

  const show = () => {
    if (canPopover && host.isConnected && !host.matches(':popover-open')) host.showPopover()
  }
  // Hiding and showing again moves us back to the top of the top layer.
  const raise = () => {
    if (!canPopover || !host.isConnected || below) return
    if (host.matches(':popover-open')) host.hidePopover()
    host.showPopover()
  }
  show()

  // When another dialog or popover opens, it lands above us; climb back on top.
  const onToggle = (e: Event) => {
    if (e.target === host) return
    moveHome()
    if ((e as ToggleEvent).newState === 'open') raise()
  }
  document.addEventListener('toggle', onToggle, true)
  // Older browsers don't fire "toggle" for <dialog>; watch for the "open" attribute instead.
  const observer = new MutationObserver((records) => {
    if (!records.some((r) => r.target !== host)) return
    moveHome()
    if (records.some((r) => r.target !== host && (r.target as Element).hasAttribute?.('open'))) raise()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['open'], subtree: true })

  return {
    host,
    shadow,
    layerFor,
    destroy() {
      document.removeEventListener('toggle', onToggle, true)
      observer.disconnect()
      removal.disconnect()
      host.remove()
    },
  }
}
