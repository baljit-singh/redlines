import { nextFrame } from './timers'

/**
 * "At most one update per screen frame."
 * Screens redraw ~60 times a second. The mouse can fire far more often than
 * that, so instead of updating on every event we ask for ONE update before
 * the next redraw (requestAnimationFrame) and ignore extra requests until then.
 */
export function createLoop(
  fn: () => void,
  raf: (cb: () => void) => number = nextFrame,
  caf: (id: number) => void = cancelAnimationFrame,
) {
  let id: number | null = null
  return {
    schedule() {
      if (id !== null) return
      id = raf(() => {
        id = null
        fn()
      })
    },
    destroy() {
      if (id !== null) caf(id)
      id = null
    },
  }
}
