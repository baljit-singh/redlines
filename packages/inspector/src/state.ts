/**
 * The tool's memory: everything it needs to know right now.
 * Other parts read it with get(), change it with set(), and
 * ask to be told about changes with subscribe().
 */
export type State = {
  active: boolean // inspector on/off
  hovered: Element | null // element under the mouse
  pinned: Element | null // element locked with S
  altHeld: boolean // Option key held down
  panelHover: boolean // mouse is over our properties panel
  depth: number // how many steps up from the hovered element ([ and ])
  hugText: boolean // while measuring: measure text from its words (Option + [) instead of its box
}

export const initialState = (): State => ({
  active: false,
  hovered: null,
  pinned: null,
  altHeld: false,
  panelHover: false,
  depth: 0,
  hugText: false,
})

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
