import { readProperties } from './format'
import type { Rect } from './geometry'
import { placePanel } from './placement'
import type { Store } from './state'

/**
 * The properties panel. Sits under the hovered element. While the mouse is
 * on the panel, hover is
 * frozen so the panel stays put (and can be scrolled). The panel is read-only.
 */
// Grows to fit its longest value so every value stays on one line (up to the screen width).
// Dark mono table. Colours: values #E4E4E7, labels #8B8B94, quiet text (band titles,
// plain name, footer, side marks) #66666E. Sizes: 12px everywhere, keys 10px.
const CSS = `
  .panel {
    position: fixed; pointer-events: auto; width: max-content; min-width: 280px; max-width: calc(100vw - 40px); max-height: 70vh; overflow: auto;
    background: #121214; color: #E4E4E7; border-radius: 12px;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 24px 48px -16px rgba(0,0,0,.7);
    font: 400 12px/1 ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums;
  }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 14px; }
  .name { color: #66666E; }
  .band { height: 32px; display: flex; align-items: center; padding: 0 14px; background: #1A1A1D; border-top: 1px solid #222226;
          color: #66666E; font-weight: 500; letter-spacing: .06em; text-transform: uppercase; }
  .row { display: grid; grid-template-columns: 104px auto; border-top: 1px solid #222226; }
  .row > * { padding: 8px 14px; min-width: 0; }
  .label { color: #8B8B94; border-right: 1px solid #222226; }
  .value { white-space: nowrap; line-height: 1.3; margin: -2px 0; }
  .shadow-line { display: block; }
  .shadow-line + .shadow-line { margin-top: 4px; }
  .swatch { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .sides { display: inline-flex; gap: 14px; white-space: nowrap; }
  .side { position: relative; display: inline-block; padding: 4px 5px; line-height: 12px; margin: -4px 0; }
  .side::after { content: ""; position: absolute; background: #66666E; }
  .side.t::after, .side.b::after { width: 10px; height: 1.5px; left: 50%; translate: -50% 0; }
  .side.l::after, .side.r::after { width: 1.5px; height: 10px; top: 50%; translate: 0 -50%; }
  .side.t::after { top: 0; } .side.b::after { bottom: 0; } .side.l::after { left: 0; } .side.r::after { right: 0; }
  .foot { display: flex; justify-content: flex-end; align-items: center; padding: 9px 14px; border-top: 1px solid #222226; color: #66666E; font-weight: 300; }
  .foot .keyname { margin-right: 8px; }
  kbd { font-family: inherit; font-weight: 500; font-size: 10px; line-height: 1; min-width: 20px; height: 20px; padding: 0 5px; margin-left: 4px; border-radius: 4px;
        display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.07); color: #A1A1AA; }
  kbd.opt { font-size: 14px; }
`

const isColor = (v: string) => /^#[0-9A-F]{6,8}$/.test(v)
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const SIDES = ['t', 'r', 'b', 'l'] as const // CSS order: top, right, bottom, left

export function createPanel(shadow: ShadowRoot, store: Store) {
  const style = document.createElement('style')
  style.textContent = CSS
  const panel = document.createElement('div')
  panel.className = 'panel'
  panel.hidden = true
  shadow.append(style, panel)

  let shownFor: Element | null = null

  panel.addEventListener('pointerenter', () => store.set({ panelHover: true }))
  panel.addEventListener('pointerleave', () => store.set({ panelHover: false }))
  // Clicks inside the panel are ours: don't let the website or Agentation see them.
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click'] as const) panel.addEventListener(type, (e) => e.stopPropagation())

  function fill(el: Element, box: Rect) {
    const [head, ...groups] = readProperties(el, getComputedStyle(el), box)
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
    const value = (v: string, inner?: string) =>
      `<span class="value">${inner ?? `${isColor(v) ? `<span class="swatch" style="background:${v}"></span>` : ''}${esc(v)}`}</span>`
    const el0 = head.rows[0]
    const pinKey = isMac() ? '<kbd class="opt">⌥</kbd>' : '<kbd>Alt</kbd>'
    panel.innerHTML =
      `<div class="head"><span class="tag">${esc(el0.value)}</span>${el0.note ? `<span class="name">${esc(el0.note)}</span>` : ''}</div>` +
      groups
        .map(
          (g) =>
            `<div class="band">${g.title}</div>` +
            g.rows
              .map((r) => {
                // Margin/padding: a short line beside each number shows its side.
                // Shadow: one line per layer (a new line after each comma).
                const layers = r.label === 'Shadow' ? r.value.split(/,\s*(?=#)/) : []
                const shown = r.sides
                  ? value(r.value, `<span class="sides">${r.sides.map((n, i) => `<span class="side ${SIDES[i]}">${n}</span>`).join('')}</span>`)
                  : layers.length > 1
                    ? value(r.value, layers.map((l, i) => `<span class="shadow-line">${esc(l)}${i < layers.length - 1 ? ',' : ''}</span>`).join(''))
                    : value(r.value)
                return `<div class="row"><span class="label">${r.label}</span>${shown}</div>`
              })
              .join(''),
        )
        .join('') +
      `<div class="foot"><span class="keyname">Pin</span>${pinKey}<kbd>P</kbd></div>`
  }

  return {
    /** Called once per frame with the hovered element and its box (or null). */
    update(el: Element | null, box: Rect | null, active: boolean) {
      if (!active || !el || !box) {
        panel.hidden = true
        shownFor = null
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
      const { x, y } = placePanel(box, { w: panel.offsetWidth, h: panel.offsetHeight }, { w: innerWidth, h: innerHeight }, 30)
      panel.style.left = `${x}px`
      panel.style.top = `${y}px`
    },
    destroy() {
      panel.remove()
      style.remove()
    },
  }
}
