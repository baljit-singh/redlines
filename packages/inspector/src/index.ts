import { shouldRun } from './guard'
import type { Shortcuts } from './keys'
import { listenToKeys } from './listen'
import { createHover } from './hover'
import { recall } from './memory'
import { DEFAULT_IGNORE } from './picker'
import { createRoot } from './root'
import { createStore, initialState } from './state'
import { createToggle } from './toggle'

export type InspectorOptions = {
  /** Run even on non-local hosts (normally the tool only runs on localhost). */
  force?: boolean
  /** Change the keyboard shortcuts (physical key codes, e.g. "KeyP"). */
  shortcuts?: Partial<Shortcuts>
  /** Extra CSS selectors the inspector should never highlight (e.g. other dev tools). */
  ignore?: string[]
}

export type Inspector = {
  /** Remove everything the inspector added to the page. */
  destroy(): void
}

export function initInspector(options: InspectorOptions = {}): Inspector {
  // Safety switch: on a real website, do nothing at all.
  if (!shouldRun(location.hostname, options)) return { destroy() {} }

  const store = createStore({ ...initialState(), showPanel: recall().panel !== false })
  const root = createRoot()
  const stopKeys = listenToKeys(store, options.shortcuts)
  const hover = createHover(root, store, [...DEFAULT_IGNORE, ...(options.ignore ?? [])])
  const toggle = createToggle(root.shadow, store, options.shortcuts) // after hover: the button is drawn over the panel

  return {
    destroy() {
      hover.destroy()
      stopKeys()
      toggle.destroy()
      root.destroy()
    },
  }
}
