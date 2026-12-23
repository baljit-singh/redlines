/**
 * The tool's memory: everything it needs to know right now.
 * Other parts read it with get(), change it with set(), and
 * ask to be told about changes with subscribe().
 */
export type State = {
  active: boolean // inspector on/off
  hovered: Element | null // element under the mouse
  backdrop: Element | null // dialog whose dark backdrop is under the mouse (it has no box of its own)
  pinned: Element | null // element locked with Option + P
  altHeld: boolean // Option key held down
  shiftHeld: boolean // Shift held: with Option, measure to the nearest neighbour
  panelHover: boolean // mouse is over our properties panel
  buttonHover: boolean // mouse is over our button or its menu
  showPanel: boolean // the properties panel is switched on (remembered after a refresh)
  depth: number // how many steps up from the hovered element ([ and ])
}

export const initialState = (): State => ({
  active: false,
  hovered: null,
  backdrop: null,
  pinned: null,
  altHeld: false,
  shiftHeld: false,
  panelHover: false,
  buttonHover: false,
  showPanel: true,
  depth: 0,
})

/** Turning on or off. Off forgets everything except the panel choice (and where the mouse is), so it starts clean next time. */
export const toggled = (s: State): Partial<State> =>
  s.active ? { ...initialState(), showPanel: s.showPanel, buttonHover: s.buttonHover } : { active: true }

export type Store = {
  get(): State
  set(patch: Partial<State>): void
  subscribe(fn: (s: State) => void): () => void
}

export function createStore(initial: State): Store {
  let state = initial
  const listeners = new Set<(s: State) => void>()
  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch }
      listeners.forEach((fn) => fn(state))
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
