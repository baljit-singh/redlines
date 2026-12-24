import { readProperties, toHex, withOpacity, type Row } from './format'
import { createTokenIndex } from './tokens'
import type { Rect } from './geometry'
import { placePanel } from './placement'
import { LAYER } from './root'
import { PANEL_FONT, loadPanelFont } from './font'
import type { Store } from './state'

/**
 * The properties panel. Sits under the hovered element. While the mouse is
 * on the panel, hover is frozen so the panel stays put (and can be scrolled).
 * The panel is read-only.
 */
// Grows to fit its content: at least 294px, at most 384px.
// Dark mono table (design "1.2" in docs/panel-variations.html): one line per row, the
// design token or class first, its value after it in grey brackets. Colours: values
// #E4E4E7, labels, supporting text (element name, bracketed values) and icons #8B8B94.
// Section strips: warm grey #252322, titles white 500. Text 13px Geist Mono (bundled).
const CSS = `
  .panel {
    position: fixed; z-index: ${LAYER.panels}; pointer-events: auto; width: max-content; min-width: 294px; max-width: min(384px, calc(100vw - 40px)); max-height: 70vh; overflow: auto;
    background: #121214; color: #E4E4E7; border-radius: 12px; padding-bottom: 4px;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 24px 48px -16px rgba(0,0,0,.7);
    /* One shared set of columns: labels are at least 114px and grow to fit the longest label shown. */
    display: grid; grid-template-columns: minmax(114px, max-content) minmax(0, 1fr); align-content: start;
    font: 400 13px/1 ${PANEL_FONT}, ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums;
  }
  .panel.docked { pointer-events: none; }
  .head, .band, .foot { grid-column: 1 / -1; }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 14px; }
  .name { color: #8B8B94; }
  .band { height: 32px; display: flex; align-items: center; padding: 0 14px; background: #252322;
          color: #fff; font-weight: 400; }
  .row { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; border-top: 1px solid #222226; }
  .band + .row { border-top: 0; }
  .row > * { padding: 9.5px 14px; min-width: 0; }
  .label { color: #8B8B94; border-right: 1px solid #222226; white-space: nowrap; }
  /* If a name and its value don't both fit, the value moves under the name (names aren't cut off). */
  .value { display: flex; flex-wrap: wrap; column-gap: 6px; row-gap: 4px; align-items: center; min-width: 0; white-space: nowrap; line-height: 1.3; margin: -2px 0; }
  /* Last resort: a name longer than the whole column shortens with "…". */
  .token { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .bracket { flex: none; color: #8B8B94; }
  /* Padding/margin: one group per direction, 20px apart; groups that are 0 are left out. */
  /* If both groups don't fit on one line, the second one moves to its own line. */
  /* If one group has two lines, the other lines up with its first line. */
  .axes { display: flex; flex-wrap: wrap; align-items: flex-start; column-gap: 20px; row-gap: 8px; min-width: 0; }
  .axis { display: inline-flex; align-items: center; column-gap: 6px; min-width: 0; }
  .axis svg { flex: none; margin: -2px; } /* 16px icon around a 12px box: take up only the box */
  .axis.split { align-items: flex-start; }
  .axis.split svg { margin-top: .5px; } /* line up with the first line */
  .sides { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .side { display: flex; column-gap: 6px; min-width: 0; }
  /* A shadow with several layers: the name, then a small table with one line per layer. */
  .stack { flex-direction: column; align-items: flex-start; gap: 8px; }
  .layers { border-collapse: collapse; font-size: 12px; }
  .layers th { padding: 0 12px 4px 0; color: #8B8B94; font-weight: 400; text-align: left; }
  .layers td { padding: 2px 12px 2px 0; white-space: nowrap; }
  .layers th:last-child, .layers td:last-child { padding-right: 0; }
  .foot { display: none; } /* Pin shortcut hidden for now, as in design 1.2 */
  .foot .keyname { margin-right: 8px; }
  kbd { font-family: inherit; font-weight: 500; font-size: 10px; line-height: 1; min-width: 20px; height: 20px; padding: 0 5px; margin-left: 4px; border-radius: 4px;
        display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.07); color: #A1A1AA; }
  kbd.opt { font-size: 14px; }
`

// Direction icons (from the design files): bars top and bottom = top & bottom, bars left and right = left & right.
// Padding icons (16px, from the design files): 12px box, bars just inside the edges.
const pad = (bars: string) =>
  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2" stroke="#8B8B94"/><path d="${bars}" stroke="#8B8B94" stroke-linecap="round"/></svg>`
const PAD_ICON = {
  y: pad('M4.5 4.5H11.5M4.5 11.5H11.5'), x: pad('M4.5 4.5V11.5M11.5 4.5V11.5'),
  top: pad('M4.5 4.5H11.5'), bottom: pad('M4.5 11.5H11.5'), left: pad('M4.5 4.5V11.5'), right: pad('M11.5 4.5V11.5'),
}
// Margin icons (16px, from the design files): a box with bars outside it. Filled shapes.
const MB = {
  wide: 'M13.5 6C13.5 5.17157 12.8284 4.5 12 4.5H4C3.17157 4.5 2.5 5.17157 2.5 6V10C2.5 10.8284 3.17157 11.5 4 11.5H12C12.8284 11.5 13.5 10.8284 13.5 10V6ZM14.5 10C14.5 11.3807 13.3807 12.5 12 12.5H4C2.61929 12.5 1.5 11.3807 1.5 10V6C1.5 4.61929 2.61929 3.5 4 3.5H12C13.3807 3.5 14.5 4.61929 14.5 6V10Z',
  tall: 'M6 2.5C5.17157 2.5 4.5 3.17157 4.5 4L4.5 12C4.5 12.8284 5.17157 13.5 6 13.5L10 13.5C10.8284 13.5 11.5 12.8284 11.5 12L11.5 4C11.5 3.17157 10.8284 2.5 10 2.5L6 2.5ZM10 1.5C11.3807 1.5 12.5 2.61929 12.5 4L12.5 12C12.5 13.3807 11.3807 14.5 10 14.5L6 14.5C4.61929 14.5 3.5 13.3807 3.5 12L3.5 4C3.5 2.61929 4.61929 1.5 6 1.5L10 1.5Z',
  top: 'M14 1.5C14.2761 1.5 14.5 1.72386 14.5 2C14.5 2.27614 14.2761 2.5 14 2.5H2C1.72386 2.5 1.5 2.27614 1.5 2C1.5 1.72386 1.72386 1.5 2 1.5H14Z',
  bottom: 'M14 13.5C14.2761 13.5 14.5 13.7239 14.5 14C14.5 14.2761 14.2761 14.5 14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14C1.5 13.7239 1.72386 13.5 2 13.5H14Z',
  left: 'M1.5 2C1.5 1.72386 1.72386 1.5 2 1.5C2.27614 1.5 2.5 1.72386 2.5 2L2.5 14C2.5 14.2761 2.27614 14.5 2 14.5C1.72386 14.5 1.5 14.2761 1.5 14L1.5 2Z',
  right: 'M13.5 2C13.5 1.72386 13.7239 1.5 14 1.5C14.2761 1.5 14.5 1.72386 14.5 2L14.5 14C14.5 14.2761 14.2761 14.5 14 14.5C13.7239 14.5 13.5 14.2761 13.5 14L13.5 2Z',
}
const mar = (...d: string[]) =>
  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">${d.map((x) => `<path d="${x}" fill="#8B8B94"/>`).join('')}</svg>`
const MARGIN_ICON = {
  y: mar(MB.wide, MB.top, MB.bottom), x: mar(MB.left, MB.tall, MB.right),
  top: mar(MB.wide, MB.top), bottom: mar(MB.wide, MB.bottom), left: mar(MB.left, MB.tall), right: mar(MB.tall, MB.right),
}

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** One shadow layer "#0000001A 0px 1px 3px 0px" → [x, y, blur, spread, colour]. */
export function shadowParts(layer: string): string[] {
  const words = layer.trim().split(/\s+/)
  const colour = words.find((w) => w.startsWith('#')) ?? ''
  const nums = words.filter((w) => /^-?[\d.]+(px)?$/.test(w)).map((w) => w.replace(/px$/, ''))
  while (nums.length < 4) nums.push('0')
  return [...nums.slice(0, 4), withOpacity(colour) + (words.includes('inset') ? ' inset' : '')]
}

/** A shadow's layers as a small table: one line per layer. */
function shadowTable(layers: string[]): string {
  const head = ['X', 'Y', 'Blur', 'Spread', 'Color'].map((h) => `<th>${h}</th>`).join('')
  const rows = layers.map((l) => `<tr>${shadowParts(l).map((p) => `<td>${esc(p)}</td>`).join('')}</tr>`).join('')
  return `<table class="layers"><tr>${head}</tr>${rows}</table>`
}

/** Two sides as one value: "12" when they match, else "8, 24". */
const pair = (a: number, b: number) => (a === b ? `${a}` : `${a}, ${b}`)
/** The names behind two sides, in the same order: "py-3", "pt-2, pb-6", or just the one that exists. */
const namePair = (a?: string | null, b?: string | null) => (a && b ? (a === b ? a : `${a}, ${b}`) : (a ?? b ?? ''))

/** Padding/margin cell: one group per direction (top & bottom, then left & right); 0 groups are left out. */
export function axesCell(sides: number[], names: (string | null | undefined)[], kind: 'Padding' | 'Margin'): string {
  const [t, r, b, l] = sides
  const I = kind === 'Padding' ? PAD_ICON : MARGIN_ICON
  const tok = (name: string, value: string | number) => `<span class="token">${esc(name)}</span><span class="bracket">(${value})</span>`
  const group = (icon: string, a: number, b: number, na: string | null | undefined, nb: string | null | undefined, iconA: string, iconB: string) => {
    // Only one side has space (e.g. mt-6, bottom 0): that side's icon and just its value.
    if (!b) return `<span class="axis">${iconA}${na ? tok(na, a) : a}</span>`
    if (!a) return `<span class="axis">${iconB}${nb ? tok(nb, b) : b}</span>`
    // Two different names (e.g. top "space-6", bottom "space-4"): one line per side, under the same icon.
    if (na && nb && na !== nb) return `<span class="axis split">${icon}<span class="sides"><span class="side">${tok(na, a)}</span><span class="side">${tok(nb, b)}</span></span></span>`
    const name = namePair(na, nb)
    return `<span class="axis">${icon}${name ? tok(name, pair(a, b)) : pair(a, b)}</span>`
  }
  const groups = [
    !t && !b ? '' : group(I.y, t, b, names[0], names[2], I.top, I.bottom),
    !l && !r ? '' : group(I.x, l, r, names[3], names[1], I.left, I.right),
  ]
  return `<span class="value"><span class="axes">${groups.join('')}</span></span>`
}

/** Any other row: "token (value)", or just the value. Shadows with several layers list each layer below the name. */
const isSides = (r: Row) => r.label === 'Padding' || r.label === 'Margin'

function valueCell(r: Row): string {
  const layers = r.label === 'Shadow' ? r.value.split(/,\s*(?=#)/) : []
  if (layers.length > 1) return `<span class="value stack">${r.token ? `<span class="token">${esc(r.token)}</span>` : ''}${shadowTable(layers)}</span>`
  return `<span class="value">${r.token ? `<span class="token">${esc(r.token)}</span><span class="bracket">(${esc(r.value)})</span>` : esc(r.value)}</span>`
}

export function createPanel(shadow: ShadowRoot, store: Store) {
  const style = document.createElement('style')
  style.textContent = CSS
  const panel = document.createElement('div')
  panel.className = 'panel'
  panel.hidden = true
  shadow.append(style, panel)
  const unloadFont = loadPanelFont()

  let shownFor: Element | null = null
  let backdropFor: Element | null = null // showing this dialog's backdrop
  const tokens = createTokenIndex()

  panel.addEventListener('pointerenter', () => store.set({ panelHover: true }))
  panel.addEventListener('pointerleave', () => store.set({ panelHover: false }))
  // Clicks inside the panel are ours: don't let the website or Agentation see them.
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click'] as const) panel.addEventListener(type, (e) => e.stopPropagation())

  function fill(el: Element, box: Rect) {
    const [head, ...groups] = readProperties(el, getComputedStyle(el), box, (prop) => tokens.lookup(el, prop))
    const el0 = head.rows[0]
    const pinKey = isMac() ? '<kbd class="opt">⌥</kbd>' : '<kbd>Alt</kbd>'
    panel.innerHTML =
      `<div class="head"><span class="tag">${esc(el0.value)}</span>${el0.note ? `<span class="name">${esc(el0.note)}</span>` : ''}</div>` +
      groups
        // Hide zero padding/margin rows, then any section left with no rows
        .map((g) => ({ ...g, rows: g.rows.filter((r) => !(isSides(r) && r.value === '0')) }))
        .filter((g) => g.rows.length > 0)
        .map(
          (g, _, shown) =>
            // Temporary: with only one section, skip its title
            (shown.length > 1 ? `<div class="band">${g.title}</div>` : '') +
            g.rows
              .map((r) => {
                const cell = isSides(r)
                  ? axesCell(r.sides ?? Array(4).fill(Number(r.value)), r.sideNames ?? Array(4).fill(r.token), r.label as 'Padding' | 'Margin')
                  : valueCell(r)
                return `<div class="row"><span class="label">${r.label}</span>${cell}</div>`
              })
              .join(''),
        )
        .join('') +
      `<div class="foot"><span class="keyname">Pin</span>${pinKey}<kbd>P</kbd></div>`
  }

  /** A dialog's ::backdrop: not an element, so just its name and background colour. */
  function fillBackdrop(dialog: Element) {
    const bg = getComputedStyle(dialog, '::backdrop').getPropertyValue('background-color')
    // Tailwind writes it as a class on the dialog, e.g. "backdrop:bg-black/40".
    const cls = Array.from(dialog.classList).find((c) => /(^|:)backdrop:bg-/.test(c))
    const value = withOpacity(toHex(bg))
    const cell = cls ? `<span class="value"><span class="token">${esc(cls)}</span><span class="bracket">(${esc(value)})</span></span>` : `<span class="value">${esc(value)}</span>`
    panel.innerHTML = `<div class="head"><span class="tag">dialog::backdrop</span><span class="name">Dialog backdrop</span></div>` +
      `<div class="band">Appearance</div><div class="row"><span class="label">Background</span>${cell}</div>`
  }

  return {
    /** Mouse on a dialog's dark backdrop. */
    backdrop(dialog: Element, active: boolean) {
      if (!active) return this.update(null, null, false)
      if (backdropFor !== dialog) {
        fillBackdrop(dialog)
        backdropFor = dialog
        shownFor = null // the dialog itself must refill when hovered next
      }
      panel.hidden = false
      const { x, y, docked } = placePanel({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, { w: panel.offsetWidth, h: panel.offsetHeight }, { w: innerWidth, h: innerHeight }, 30)
      panel.classList.toggle('docked', docked)
      panel.style.left = `${x}px`
      panel.style.top = `${y}px`
    },
    /** Called once per frame with the hovered element and its box (or null). */
    update(el: Element | null, box: Rect | null, active: boolean) {
      if (!active || !el || !box) {
        panel.hidden = true
        shownFor = null
        backdropFor = null
        // A hidden panel never reports "mouse left", so release the hover freeze ourselves.
        if (store.get().panelHover) store.set({ panelHover: false })
        return
      }
      if (el !== shownFor) {
        fill(el, box) // only rebuild the contents when the element changes
        shownFor = el
        backdropFor = null
      }
      panel.hidden = false
      // The size label sits under the box, so leave room for it (≈ 30px).
      const { x, y, docked } = placePanel(box, { w: panel.offsetWidth, h: panel.offsetHeight }, { w: innerWidth, h: innerHeight }, 30)
      // Parked in a screen corner, the panel may sit on top of something you want to reach:
      // the mouse passes straight through it to the page underneath.
      panel.classList.toggle('docked', docked)
      panel.style.left = `${x}px`
      panel.style.top = `${y}px`
    },
    destroy() {
      tokens.destroy()
      unloadFont()
      panel.remove()
      style.remove()
    },
  }
}
