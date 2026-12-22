/**
 * What redlines remembers after a page refresh (per site, in localStorage).
 * Storage can be blocked by the browser; then it simply forgets.
 */
const KEY = 'redlines'

/** Where the button was dragged to: its distance from the nearest edges, so it stays put when the window is resized. */
export type Spot = { left?: number; right?: number; top?: number; bottom?: number }
export type Saved = {
  panel?: boolean // show the properties panel
  spot?: Spot | null // null = its normal place
}

export function recall(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

export function remember(patch: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...recall(), ...patch }))
  } catch {}
}
