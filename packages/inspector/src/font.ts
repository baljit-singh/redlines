import geistMono from './fonts/GeistMono.woff2?inline'

/**
 * Geist Mono, bundled (Latin subset, only the weights we use: 400 to 500, ~12 KB).
 * Fonts declared inside a shadow root aren't picked up by browsers, so the
 * @font-face goes in the page's <head> once, under a name only we use.
 * License: SIL Open Font License 1.1 — see fonts/GeistMono-LICENSE.txt.
 */
export const PANEL_FONT = '"redlines-mono"'
const ID = 'redlines-font'

export function loadPanelFont(): () => void {
  if (typeof document === 'undefined' || document.getElementById(ID)) return () => {}
  const style = document.createElement('style')
  style.id = ID
  style.textContent = `@font-face { font-family: ${PANEL_FONT}; src: url(${geistMono}) format('woff2'); font-weight: 400 500; font-display: swap; }`
  document.head.append(style)
  return () => style.remove()
}
