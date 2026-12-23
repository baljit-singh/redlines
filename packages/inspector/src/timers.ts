/**
 * The browser's own frame and timeout timers.
 * Agentation's "pause" (P) swaps window.requestAnimationFrame and setTimeout for
 * versions that hold everything back, which would freeze redlines too. It keeps the
 * originals on window.__agentation_freeze, so we use those when they exist.
 * Looked up on every call: Agentation only swaps the timers on the first pause.
 */
type Saved = { origRAF?: (cb: FrameRequestCallback) => number; origSetTimeout?: typeof setTimeout }
const saved = (): Saved | undefined => (window as unknown as { __agentation_freeze?: Saved }).__agentation_freeze

export const nextFrame = (cb: FrameRequestCallback): number => (saved()?.origRAF ?? requestAnimationFrame)(cb)

export const later = (fn: () => void, ms: number): ReturnType<typeof setTimeout> =>
  (saved()?.origSetTimeout ?? setTimeout)(fn, ms)
