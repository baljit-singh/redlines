import { keyAction, type Shortcuts } from './keys'
import { initialState, type Store } from './state'

/**
 * Connects real keyboard events to the keyboard rules (keys.ts) and
 * updates the tool's memory. Returns a function that disconnects it.
 */
export function listenToKeys(store: Store, shortcuts?: Partial<Shortcuts>) {
  const onKey = (e: KeyboardEvent) => {
    // composedPath()[0] is the real element, even inside another shadow root.
    const target = e.composedPath()[0] ?? e.target
    const { action, consume } = keyAction({ code: e.code, altKey: e.altKey, type: e.type as 'keydown' | 'keyup', target }, store.get(), shortcuts)
    if (consume) {
      e.preventDefault()
      e.stopPropagation()
    }
    const s = store.get()
    switch (action) {
      case 'toggle':
        // Turning off forgets everything, so it starts clean next time.
        store.set(s.active ? { ...initialState() } : { active: true })
        break
      case 'altDown':
        if (!s.altHeld) store.set({ altHeld: true })
        break
      case 'altUp':
        // Letting go of Option ends the measurement; hug-text mode resets with it.
        store.set({ altHeld: false, hugText: false })
        break
      case 'hugOn':
        store.set({ hugText: true })
        break
      case 'hugOff':
        store.set({ hugText: false })
        break
      case 'pin':
        // Option + P on the pinned element unpins it; on any other element, the pin moves there.
        store.set({ pinned: s.pinned && s.pinned === s.hovered ? null : s.hovered })
        break
      case 'clear':
        store.set({ pinned: null })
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
  const onBlur = () => (store.get().altHeld || store.get().hugText) && store.set({ altHeld: false, hugText: false })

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
