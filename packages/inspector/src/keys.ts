import type { State } from './state'

/**
 * Keyboard rules. A pure function: given a key event and the tool's memory,
 * decide (1) what the tool should do and (2) whether to "consume" the key —
 * catch it first so the website never sees it.
 *
 * Keys are matched by PHYSICAL key (event.code, e.g. "KeyI"), never by the
 * typed character: on a Mac, Option + I types "ˆ".
 */
export type Action = 'toggle' | 'pin' | 'parent' | 'child' | 'clear' | 'altDown' | 'altUp' | 'hugOn' | 'hugOff' | null

export type Shortcuts = {
  toggle: string // pressed together with Option
  pin: string // pressed together with Option
  parent: string
  child: string
  clear: string
}

export const DEFAULT_SHORTCUTS: Shortcuts = {
  toggle: 'KeyI',
  pin: 'KeyP',
  parent: 'BracketLeft',
  child: 'BracketRight',
  clear: 'Escape',
}

export type KeyInput = {
  code: string
  altKey: boolean
  type: 'keydown' | 'keyup'
  target: EventTarget | null
}

const NOTHING = { action: null, consume: false } as const

export function keyAction(e: KeyInput, s: State, custom: Partial<Shortcuts> = {}): { action: Action; consume: boolean } {
  const keys = { ...DEFAULT_SHORTCUTS, ...custom }

  // Never interfere while the user is typing.
  if (isTypingTarget(e.target)) return NOTHING

  // Option itself: remember it's held, but always let it through.
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    return { action: e.type === 'keydown' ? 'altDown' : 'altUp', consume: false }
  }

  if (e.type !== 'keydown') return NOTHING

  // The on/off shortcut works whether the inspector is on or off.
  if (e.altKey && e.code === keys.toggle) return { action: 'toggle', consume: true }

  // Everything else only matters while the inspector is on.
  if (!s.active) return NOTHING

  // Esc is only ours when something is pinned; otherwise the site's
  // pop-ups must still close as normal.
  if (e.code === keys.clear) return s.pinned ? { action: 'clear', consume: true } : NOTHING

  // Pin is Option + P: P for Pin, and plain P/S stay free for Agentation.
  if (e.altKey && e.code === keys.pin) return { action: 'pin', consume: true }
  // While measuring (Option held): [ = measure text from its words, ] = back to its box.
  if (e.altKey && e.code === keys.parent) return { action: 'hugOn', consume: true }
  if (e.altKey && e.code === keys.child) return { action: 'hugOff', consume: true }
  if (e.altKey) return NOTHING // don't steal other Option + letter combos
  if (e.code === keys.parent) return { action: 'parent', consume: true }
  if (e.code === keys.child) return { action: 'child', consume: true }
  return NOTHING
}

/** Is this an input, textarea, select or editable text? */
export function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof Element)) return false
  if (t.matches('input, textarea, select')) return true
  return (t as HTMLElement).isContentEditable === true || !!t.closest('[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]')
}

/** The element that really has focus, looking inside shadow roots (other tools' sealed boxes). */
export function deepActiveElement(): Element | null {
  let el = document.activeElement
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  return el
}
