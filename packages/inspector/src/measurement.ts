import { measure, referenceContainer, type Line, type Rect } from './geometry'
import type { State } from './state'

/**
 * Decides WHAT to measure, then hands it to the maths (geometry.ts):
 *   - Option not held           → nothing
 *   - Option + something pinned → pinned element ↔ hovered element
 *   - Option alone              → hovered element ↔ its nearest bigger container
 *
 * boxOf: an element's box. Used for containers AND, by default, for the
 * elements themselves — text is measured from its box, like a Figma text box.
 * wordsOf: the box around an element's words. Used instead while hug-text
 * mode is on (Option + [).
 */
export function measurementFor(
  s: State,
  boxOf: (e: Element) => Rect | null,
  wordsOf: (e: Element) => Rect | null = boxOf,
): { ref: Rect; target: Rect; lines: Line[] } | null {
  if (!s.active || !s.altHeld || !s.hovered) return null
  const measureOf = s.hugText ? wordsOf : boxOf
  const target = measureOf(s.hovered)
  if (!target) return null

  const pinned = s.pinned && s.pinned.isConnected && s.pinned !== s.hovered ? s.pinned : null
  let ref: Rect | null = null
  if (pinned) ref = measureOf(pinned)
  if (!ref) {
    const container = referenceContainer(s.hovered, boxOf)
    ref = container ? boxOf(container) : null
  }
  if (!ref) return null
  return { ref, target, lines: measure(ref, target) }
}
