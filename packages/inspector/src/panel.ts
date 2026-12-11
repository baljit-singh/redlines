import { readProperties } from './format'
import type { Rect } from './geometry'
import { placePanel } from './placement'
import type { Store } from './state'

/**
 * The properties panel. Sits under the hovered element. While the mouse is
 * on the panel — or crossing the gap between element and panel — hover is
 * frozen so the panel stays put and values can be clicked to copy.
 */
const CSS = `
  .panel {
    position: fixed; pointer-events: auto; width: 248px; max-height: 70vh; overflow: auto;
    background: #121316; border: 1px solid #4B5594; border-radius: 6px;
    padding: 14px 16px; box-shadow: 0 8px 24px rgba(0,0,0,.35);
    font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; color: #F3F4F6;
  }
  .head .label { display: block; margin-top: 10px; }
  .head .label:first-child { margin-top: 0; }
  .head .value { display: block; margin: 2px 0 0 -3px; text-align: left; width: fit-content; }
  .label { color: #7C86C7; text-transform: uppercase; letter-spacing: .06em; font-size: 11px; }
  .group { margin-top: 14px; padding-top: 12px; border-top: 1px solid #23252D; }
  .title { color: #7C86C7; text-transform: uppercase; letter-spacing: .06em; font-size: 11px; margin-bottom: 6px; }
  .row { display: flex; justify-content: space-between; gap: 12px; padding: 1px 0; }
  .row .label { text-transform: none; letter-spacing: 0; font-size: 12px; color: #9CA3AF; }
  .value { cursor: copy; border-radius: 3px; padding: 0 3px; margin: 0 -3px; text-align: right; overflow-wrap: anywhere; }
  .value:hover { background: #23252D; }
  .value.copied { background: #1E3A8A; }
  .sides { display: flex; gap: 12px; }
  .icon { color: #7C86C7; margin-right: 5px; vertical-align: -1px; }
  .swatch { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
`

const isColor = (v: string) => /^#[0-9A-F]{6,8}$/.test(v)

// Figma-style icons. Padding = lines INSIDE the box; margin = lines OUTSIDE the box.
// Lines on the left & right = horizontal; lines on top & bottom = vertical.
const svg = (label: string, body: string) =>
  `<svg class="icon" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-label="${label}">${body}</svg>`
const ICONS = {
  Padding: {
    h: svg('Inside left, right', '<rect x="0.5" y="0.5" width="11" height="11" rx="2"/><path d="M3.5 3v6M8.5 3v6"/>'),
    v: svg('Inside top, bottom', '<rect x="0.5" y="0.5" width="11" height="11" rx="2"/><path d="M3 3.5h6M3 8.5h6"/>'),
  },
  Margin: {
    h: svg('Outside left, right', '<rect x="3.5" y="2.5" width="5" height="7" rx="1"/><path d="M0.75 1.5v9M11.25 1.5v9"/>'),
    v: svg('Outside top, bottom', '<rect x="2.5" y="3.5" width="7" height="5" rx="1"/><path d="M1.5 0.75h9M1.5 11.25h9"/>'),
  },
}

export function createPanel(shadow: ShadowRoot, store: Store) {
  const style = document.createElement('style')
  style.textContent = CSS
  const panel = document.createElement('div')
  panel.className = 'panel'
  panel.hidden = true
  shadow.append(style, panel)

  let shownFor: Element | null = null
  let bridge: Rect | null = null // the gap between element and panel

  panel.addEventListener('pointerenter', () => store.set({ panelHover: true }))
  panel.addEventListener('pointerleave', () => store.set({ panelHover: false }))
  // Clicks inside the panel are ours: don't let the website or Agentation see them.
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click'] as const) panel.addEventListener(type, (e) => e.stopPropagation())
  panel.addEventListener('click', (e) => {
    const target = (e.target as Element).closest<HTMLElement>('.value')
    if (!target) return
    navigator.clipboard?.writeText(target.dataset.copy ?? target.textContent ?? '').catch(() => {})
    target.classList.add('copied')
    const before = target.innerHTML
    target.textContent = 'Copied'
    setTimeout(() => {
      target.innerHTML = before
      target.classList.remove('copied')
    }, 700)
  })

  function fill(el: Element, box: Rect) {
    const groups = readProperties(el, getComputedStyle(el), box)
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
    const value = (v: string) => `<span class="value" data-copy="${esc(v)}">${isColor(v) ? `<span class="swatch" style="background:${v}"></span>` : ''}${esc(v)}</span>`
    panel.innerHTML = groups
      .map((g, i) =>
        i === 0
          ? `<div class="head">${g.rows.map((r) => `<span class="label">${r.label}</span>${value(r.value)}`).join('')}</div>`
          : `<div class="group"><div class="title">${g.title}</div>${g.rows
              .map((r) => {
                const icon = ICONS[r.label as keyof typeof ICONS] ?? ICONS.Padding
                const shown = r.sides
                  ? `<span class="sides"><span class="value" data-copy="${esc(r.sides.h)}">${icon.h}${esc(r.sides.h)}</span><span class="value" data-copy="${esc(r.sides.v)}">${icon.v}${esc(r.sides.v)}</span></span>`
                  : value(r.value)
                return `<div class="row"><span class="label">${r.label}</span>${shown}</div>`
              })
              .join('')}</div>`,
      )
      .join('')
  }

  return {
    /** Called once per frame with the hovered element and its box (or null). */
    update(el: Element | null, box: Rect | null, active: boolean) {
      if (!active || !el || !box) {
        panel.hidden = true
        shownFor = null
        bridge = null
        // A hidden panel never reports "mouse left", so release the hover freeze ourselves.
        if (store.get().panelHover) store.set({ panelHover: false })
        return
      }
      if (el !== shownFor) {
        fill(el, box) // only rebuild the contents when the element changes
        shownFor = el
      }
      panel.hidden = false
      // The size label sits under the box, so leave room for it (≈ 30px).
      const { x, y, docked } = placePanel(box, { w: panel.offsetWidth, h: panel.offsetHeight }, { w: innerWidth, h: innerHeight }, 30)
      panel.style.left = `${x}px`
      panel.style.top = `${y}px`
      const right = x + panel.offsetWidth
      bridge = docked
        ? null
        : y >= box.bottom
          ? { left: x, right, top: box.bottom - 2, bottom: y + 2 }
          : { left: x, right, top: y + panel.offsetHeight - 2, bottom: box.top + 2 }
    },
    /** Is the mouse crossing the gap between element and panel? Then don't change hover. */
    inBridge(px: number, py: number) {
      return !!bridge && px >= bridge.left && px <= bridge.right && py >= bridge.top && py <= bridge.bottom
    },
    destroy() {
      panel.remove()
      style.remove()
    },
  }
}
