import { isPinned } from './measurement'
import { createDock, GAP, SIZE } from './dock'
import { PANEL_FONT } from './font'
import { DEFAULT_SHORTCUTS, type Shortcuts } from './keys'
import { remember } from './memory'
import { isMac } from './panel'
import { LAYER } from './root'
import { toggled, type Store } from './state'
import { later } from './timers'

/**
 * The floating button (version 3 in docs/panel-variations.html, Button states tab).
 *   Off: a round button with the redlines icon. A click turns redlines on.
 *   On:  it widens into a bar: styles, shortcuts, and × where the round button was.
 *   Every lit icon can be clicked off: styles shows or hides the properties panel
 *   (remembered), shortcuts opens or closes the list of keys.
 * Where it sits on the page is decided in dock.ts.
 */
const BAR = 136 // width when open
const PANEL_W = 312
const ACTIVE = '#764825' // behind the icon of whatever is on: styles, or the open shortcuts
const PANEL_ROOM = 350 // the settings panel opens upwards when there's this much space above the button

const FONT = `${PANEL_FONT}, ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace` // loaded by the properties panel

const CSS = `
  .ui { position: fixed; z-index: ${LAYER.panels}; width: ${SIZE}px; height: ${SIZE}px; color: #F5F5F5; font: 400 13px/18px ${FONT}; }
  .ui button { font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0; cursor: pointer; }
  .ui button:focus-visible { outline: 2px solid #60A5FA; outline-offset: -2px; }
  .ui svg { display: block; flex: none; }
  .bar, .settings, .tip { background: #000; box-shadow: 0 0 0 1px rgba(255,255,255,.1), 0 8px 24px -6px rgba(0,0,0,.4); pointer-events: auto; }

  /* Closed, the bar is just the round button; open, it widens and the other buttons appear. */
  .bar { position: absolute; top: 0; width: ${SIZE}px; height: ${SIZE}px; border-radius: ${SIZE / 2}px; overflow: hidden; touch-action: none; transition: width .26s cubic-bezier(.23,1,.32,1), background .15s; }
  .ui.right .bar { right: 0; } .ui.left .bar { left: 0; }
  .ui.on .bar { width: ${BAR}px; }
  .ui:not(.on) .bar:hover { background: #2A2A2A; } /* closed: the whole button reacts */
  .bar > * { position: absolute; }
  .bar button { display: grid; place-items: center; border-radius: 50%; transition: background .15s, transform .16s cubic-bezier(.23,1,.32,1); }
  .ui .inspect { right: 0; top: 0; width: ${SIZE}px; height: ${SIZE}px; }
  .styles, .shortcuts, .close { top: 6px; width: 32px; height: 32px; } .styles { left: 6px; } .shortcuts { left: 46px; } .close { left: 98px; }
  .ui.on .bar button:hover { background: #3A3A3A; }
  .styles[aria-pressed="true"], .ui.open .shortcuts { background: ${ACTIVE}; color: #fff; }
  .ui.on .bar .styles[aria-pressed="true"]:hover, .ui.on.open .bar .shortcuts:hover { background: ${ACTIVE}; } /* stays lit under the mouse */
  .ui.on .bar .styles.paused { opacity: .4; }
  .ui.on .bar button:active { transform: scale(.9); } .ui:not(.on) .bar:active { transform: scale(.94); }
  .divider { left: 88px; top: 12px; width: 1px; height: 20px; background: #525252; }
  /* Opening and closing: the buttons stay pinned to the edge the bar grows from, so the bar uncovers them instead of
     sliding them in. They blur and fade in step with the bar (same length and curve), and the round button's icon
     cross-fades with the × in the same spot. */
  .ui.right .styles { left: auto; right: 98px; } .ui.right .shortcuts { left: auto; right: 58px; } .ui.right .close { left: auto; right: 6px; } .ui.right .divider { left: auto; right: 47px; }
  .bar > :is(.inspect, .styles, .shortcuts, .close, .divider) { transition: opacity .26s cubic-bezier(.23,1,.32,1), filter .26s cubic-bezier(.23,1,.32,1), transform .26s cubic-bezier(.23,1,.32,1), background .15s; }
  .ui:not(.on) :is(.styles, .shortcuts, .close, .divider), .ui.on .inspect { opacity: 0; filter: blur(3px); transform: scale(.9); pointer-events: none; }
  .ui.dragging .bar, .ui.dragging .bar button { cursor: grabbing; }

  .settings { position: absolute; width: ${PANEL_W}px; border-radius: 16px; overflow: hidden; opacity: 0; visibility: hidden; transform: scale(.93);
              transition: opacity .14s cubic-bezier(.23,1,.32,1), transform .14s cubic-bezier(.23,1,.32,1), visibility 0s .14s; }
  .ui.open .settings { opacity: 1; visibility: visible; transform: none; transition-duration: .2s, .2s, 0s; transition-delay: 0s; }
  .ui.up .settings, .ui.up .tip { bottom: calc(100% + ${GAP}px); } .ui.down .settings, .ui.down .tip { top: calc(100% + ${GAP}px); }
  .keys { padding: 14px 16px 11px; }
  .keys .title { margin-bottom: 6px; color: #fff; }
  .key { display: flex; align-items: center; gap: 4px; height: 30px; color: #8B8B94; } /* labels: the same grey as in the properties panel */
  .key > :first-child { flex: 1; }
  .version { display: flex; align-items: center; height: 44px; padding: 0 16px; border-top: 1px solid #262626; color: #8B8B94; }
  .version code { margin-left: auto; font: 500 12px/1 ${FONT}; color: #8B8B94; }
  .hold { font-size: 12px; color: #8B8B94; margin-right: 4px; }
  .ui kbd { all: unset; box-sizing: border-box; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 5px; text-align: center; font: 500 12px/20px ${FONT}; background: #262626; color: #E5E5E5; }
  .ui kbd.sym { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; } /* ⌥ and ⇧ are too small in the mono font */

  .tip { pointer-events: none; position: absolute; display: flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; border-radius: 8px; background: #000; color: #E4E4E7; font-size: 12px; white-space: nowrap; pointer-events: none;
         opacity: 0; transform: scale(.97); transform-origin: 50% 100%; transition: opacity .125s cubic-bezier(.23,1,.32,1), transform .125s cubic-bezier(.23,1,.32,1); }
  .tip.show { opacity: 1; transform: none; } .tip.instant { transition-duration: 0s; } .ui.open .tip, .ui.dragging .tip { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .ui *, .ui *::after { transition: none; } }
`

const RULER = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="4" width="8" height="16" rx="1.77778" stroke-width="1.5" stroke="currentColor"/><path d="M20 4H16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M20 20H16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><line x1="4.75" y1="8.58203" x2="6.80556" y2="8.58203" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4.75" y1="12.1406" x2="6.80556" y2="12.1406" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4.75" y1="15.6953" x2="6.80556" y2="15.6953" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="18.0508" y1="4.75" x2="18.0508" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/></svg>` // from the design files, 24px
const STYLES = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><line x1="4.25" y1="15.75" x2="4.25" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="19.25" y1="15.75" x2="19.25" y2="19.25" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><line x1="4" y1="17.75" x2="18.5" y2="17.75" stroke-width="1.5" stroke="currentColor"/><rect x="13.4902" y="6.29297" width="5.75987" height="5.75987" rx="0.822839" stroke-width="1.5" stroke="currentColor"/><path d="M7.30957 5.39648C7.56774 5.41247 7.81053 5.55866 7.93457 5.80664L10.9209 11.7793C11.1059 12.1497 10.9562 12.5999 10.5859 12.7852C10.2156 12.9703 9.76546 12.8204 9.58008 12.4502L8.85547 11.001H5.82812C5.77061 11.001 5.71493 10.9927 5.66113 10.9805L4.92676 12.4502C4.74145 12.8204 4.29127 12.9703 3.9209 12.7852C3.5505 12.6 3.39992 12.1497 3.58496 11.7793L6.57129 5.80664C6.69507 5.55908 6.93767 5.41297 7.19531 5.39648C7.21457 5.39471 7.23372 5.39481 7.25293 5.39453C7.27182 5.39479 7.29064 5.39478 7.30957 5.39648ZM6.40137 9.50098H8.10547L7.25293 7.79688L6.40137 9.50098Z" fill="currentColor"/></svg>` // from the design files, 24px
const KEYBOARD = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6.60156" width="18" height="10.8" rx="1.8" stroke-width="1.5" stroke="currentColor"/><line x1="8.25" y1="13.9492" x2="15.75" y2="13.9492" stroke-width="1.5" stroke-linecap="round" stroke="currentColor"/><circle cx="6.30078" cy="10.3008" r="1" fill="currentColor"/><circle cx="10.1016" cy="10.3008" r="1" fill="currentColor"/><circle cx="13.9004" cy="10.3008" r="1" fill="currentColor"/><circle cx="17.7012" cy="10.3008" r="1" fill="currentColor"/></svg>` // from the design files, 24px
const CLOSE = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17 7L7 17" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M7 7L17 17" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></svg>` // from the design files, 24px

/** "KeyI" → "I", "BracketLeft" → "[". */
export function keyName(code: string): string {
  const names: Record<string, string> = { BracketLeft: '[', BracketRight: ']', Escape: 'Esc' }
  return names[code] ?? code.replace(/^(Key|Digit)/, '')
}

export function createToggle(shadow: ShadowRoot, store: Store, shortcuts?: Partial<Shortcuts>) {
  const keys = { ...DEFAULT_SHORTCUTS, ...shortcuts }
  const kbd = (...names: string[]) => names.map((n) => `<kbd${/[⌥⇧]/.test(n) ? ' class="sym"' : ''}>${n}</kbd>`).join('')
  const [alt, shift] = isMac() ? ['⌥', '⇧'] : ['Alt', 'Shift']
  const onOff = kbd(alt, keyName(keys.toggle))
  const hold = '<span class="hold">hold</span>'
  const list = [
    ['redlines on/off', onOff],
    ['Styles on/off', kbd(alt, keyName(keys.styles))],
    ['Spacing to parent', `${hold}${kbd(alt)}`],
    ['Spacing to siblings', `${hold}${kbd(alt, shift)}`],
    ['Pin/unpin element', kbd(alt, keyName(keys.pin))],
    ['Move to parent', kbd(keyName(keys.parent))],
    ['Back to child', kbd(keyName(keys.child))],
  ]

  const style = document.createElement('style')
  style.textContent = CSS
  const ui = document.createElement('div')
  ui.className = 'ui'
  ui.innerHTML = `
    <div class="bar">
      <button class="inspect" type="button" aria-label="Turn on redlines">${RULER}</button>
      <button class="styles" type="button" aria-label="Styles">${STYLES}</button>
      <button class="shortcuts" type="button" aria-label="Shortcuts">${KEYBOARD}</button>
      <span class="divider"></span>
      <button class="close" type="button" aria-label="Turn off redlines">${CLOSE}</button>
    </div>
    <div class="tip"></div>
    <div class="settings">
      <div class="keys">
        <div class="title">Shortcuts</div>
        ${list.map(([what, how]) => `<div class="key"><span>${what}</span>${how}</div>`).join('')}
      </div>
      <div class="version"><span>Version</span><code>v${__VERSION__}</code></div>
    </div>`
  shadow.append(style, ui)
  const find = (sel: string) => ui.querySelector<HTMLElement>(sel)!
  const [bar, inspect, stylesBtn, gear, close, settings, tip] = ['.bar', '.inspect', '.styles', '.shortcuts', '.close', '.settings', '.tip'].map(find)

  let open = false // the shortcuts panel
  const render = () => {
    const s = store.get()
    if (!s.active) open = false // also when turned off with the keyboard
    ui.classList.toggle('on', s.active)
    ui.classList.toggle('open', open)
    gear.setAttribute('aria-expanded', String(open))
    // Faded-out buttons can't be clicked or reached with Tab.
    for (const b of [stylesBtn, gear, close]) b.toggleAttribute('inert', !s.active)
    inspect.toggleAttribute('inert', s.active)
    stylesBtn.setAttribute('aria-pressed', String(s.showPanel))
    // Styles is on but the panel is hidden while something is pinned: dim the button ("on, but paused").
    stylesBtn.classList.toggle('paused', s.showPanel && isPinned(s))
  }
  const setOpen = (v: boolean) => {
    open = v
    render()
  }

  // The bar opens towards the middle of the page. Once open it keeps its side, so it doesn't jump while you drag it.
  let side: 'left' | 'right' = 'right'
  const extra = () => (store.get().active ? BAR - SIZE : 0)
  const dock = createDock(ui, bar, shadow.host, {
    reach: () => ({ left: side === 'right' ? extra() : 0, right: side === 'left' ? extra() : 0 }),
    onPlace({ x, y }) {
      const fits = side === 'right' ? x + SIZE >= BAR : x + BAR <= innerWidth
      if (!store.get().active || !fits) side = x + SIZE / 2 > innerWidth / 2 ? 'right' : 'left'
      ui.classList.toggle('right', side === 'right')
      ui.classList.toggle('left', side === 'left')
      ui.classList.toggle('up', y >= PANEL_ROOM)
      ui.classList.toggle('down', y < PANEL_ROOM)
      // The settings panel lines up with the bar's outer end, but always stays on screen.
      const wanted = side === 'right' ? x + SIZE - PANEL_W : x
      settings.style.left = `${Math.max(GAP, Math.min(wanted, innerWidth - PANEL_W - GAP)) - x}px`
    },
  })

  bar.addEventListener('click', (e) => {
    if (dock.wasDragged()) return
    const hit = (b: Element) => b.contains(e.target as Node)
    if (!store.get().active) store.set(toggled(store.get()))
    else if (hit(gear)) setOpen(!open)
    else if (hit(stylesBtn)) {
      const showPanel = !store.get().showPanel
      store.set({ showPanel })
      remember({ panel: showPanel })
    } else if (hit(close)) {
      store.set(toggled(store.get()))
      if (shadow.activeElement) inspect.focus() // the × is gone now: keep the keyboard on the button
    }
  })
  // A mouse click doesn't focus the buttons, so the focus ring only shows for keyboard users.
  bar.addEventListener('mousedown', (e) => e.preventDefault())

  // Tooltips: the first waits a moment; moving to the next button shows its tooltip at once.
  const TIPS = new Map<Element, string>([[inspect, `redlines ${onOff}`], [stylesBtn, `Styles ${kbd(alt, keyName(keys.styles))}`], [gear, 'Shortcuts'], [close, 'Close']])
  let tipFor: Element | null = null
  let wait = 0
  let lastShown = -1e9
  const showTip = (b: Element | null) => {
    if (b === tipFor) return
    clearTimeout(wait)
    const quick = performance.now() - lastShown < 300 || tip.classList.contains('show')
    tip.classList.remove('show')
    tipFor = b
    if (!b) return
    const put = () => {
      tip.innerHTML = TIPS.get(b)!
      const br = b.getBoundingClientRect()
      const ur = ui.getBoundingClientRect()
      tip.style.left = `${Math.max(GAP - ur.left, Math.min(br.left + br.width / 2 - tip.offsetWidth / 2 - ur.left, innerWidth - GAP - tip.offsetWidth - ur.left))}px`
      tip.classList.toggle('instant', quick)
      tip.classList.add('show')
      lastShown = performance.now()
    }
    if (quick) put()
    else wait = Number(later(put, 400))
  }
  bar.addEventListener('pointerover', (e) => {
    const b = (e.target as Element).closest('button')
    showTip(store.get().active ? (b && b !== inspect ? b : null) : inspect)
  })
  bar.addEventListener('pointerleave', () => { showTip(null); lastShown = performance.now() })
  bar.addEventListener('pointerdown', () => { showTip(null); lastShown = -1e9 })
  // While the mouse is on the button or its shortcuts, don't highlight the page underneath.
  ui.addEventListener('pointerenter', () => store.set({ buttonHover: true }))
  ui.addEventListener('pointerleave', () => store.set({ buttonHover: false }))
  // Clicks here are ours: don't let the website or Agentation see them.
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click'] as const) ui.addEventListener(type, (e) => e.stopPropagation())

  // Clicking anywhere else, or Esc, closes the shortcuts.
  const onDown = (e: PointerEvent) => open && !e.composedPath().includes(ui) && setOpen(false)
  const onKey = (e: KeyboardEvent) => {
    if (!open || e.code !== 'Escape') return
    e.preventDefault()
    e.stopImmediatePropagation() // this Esc is for the shortcuts: keep the pin, and don't close the site's own pop-ups
    if (shadow.activeElement) gear.focus()
    setOpen(false)
  }
  window.addEventListener('pointerdown', onDown, true)
  window.addEventListener('keydown', onKey, true)
  const unsubscribe = store.subscribe(render)
  render()

  return {
    destroy() {
      unsubscribe()
      dock.destroy()
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey, true)
      ui.remove()
      style.remove()
    },
  }
}
