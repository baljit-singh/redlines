import { keyAction, type Shortcuts } from './keys'
import { isPinned } from './measurement'
import { toggled, type Store } from './state'
import { remember } from './memory'

/**
 * Connects real keyboard events to the keyboard rules (keys.ts) and
 * updates the tool's memory. Returns a function that disconnects it.
 */
export function listenToKeys(store: Store, shortcuts?: Partial<Shortcuts>) {
  const onKey = (e: KeyboardEvent) => {
    // composedPath()[0] is the real element, even inside another shadow root.
    const target = e.composedPath()[0] ?? e.target
    const { action, consume } = keyAction({ code: e.code, altKey: e.altKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey, type: e.type as 'keydown' | 'keyup', target }, store.get(), shortcuts)
    if (consume) {
      e.preventDefault()
      e.stopPropagation()
    }
    const s = store.get()
    switch (action) {
      case 'toggle':
        store.set(toggled(s))
        break
      case 'altDown':
        if (!s.altHeld) store.set({ altHeld: true })
        break
      case 'altUp':
        // Letting go of Option ends the measurement.
        store.set({ altHeld: false })
        break
      case 'shiftDown':
        if (!s.shiftHeld) store.set({ shiftHeld: true })
        break
      case 'shiftUp':
        store.set({ shiftHeld: false })
        break
      case 'pin':
        // Option + P is a switch: pins the hovered element, or unpins whatever is pinned (the pin never moves).
        store.set({ pinned: isPinned(s) ? null : s.hovered })
        break
      case 'styles':
        // Same as clicking the Styles button: show/hide the panel, and remember the choice.
        store.set({ showPanel: !s.showPanel })
        remember({ panel: !s.showPanel })
        break
      case 'parent':
        store.set({ depth: s.depth + 1 })
        break
      case 'child':
        store.set({ depth: Math.max(0, s.depth - 1) })
        break
    }
  }
  // If you Cmd-Tab away while holding Option, we never see it released.
  const onBlur = () => (store.get().altHeld || store.get().shiftHeld) && store.set({ altHeld: false, shiftHeld: false })

  // Capture phase (true): we see keys before the website does.
  window.addEventListener('keydown', onKey, true)
  window.addEventListener('keyup', onKey, true)
  window.addEventListener('blur', onBlur)
  return () => {
    window.removeEventListener('keydown', onKey, true)
    window.removeEventListener('keyup', onKey, true)
    window.removeEventListener('blur', onBlur)
  }
}
