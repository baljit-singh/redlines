import type { Rect } from './geometry'

/**
 * Where the properties panel goes, relative to the hovered element. First that fits wins:
 * below (left edges lined up) → above → right → left. If none fits, a screen corner
 * that covers as little of the element as possible (bottom-left when the element fills
 * the screen anyway: our button normally sits bottom-right).
 */
export const DOCK = { left: 20, bottom: 20, aboveButtons: 124 } // aboveButtons: clears our button and Agentation's under it

export function placePanel(target: Rect, panel: { w: number; h: number }, vp: { w: number; h: number }, gap = 8): { x: number; y: number; docked: boolean } {
  // No size at all (e.g. a custom element like <astro-dev-toolbar> whose content is drawn inside it):
  // there's nothing to sit next to, so park in the bottom-left corner like a full-screen element.
  if (target.right - target.left === 0 && target.bottom - target.top === 0) return { x: DOCK.left, y: vp.h - DOCK.bottom - panel.h, docked: true }
  const x = Math.max(gap, Math.min(target.left, vp.w - panel.w - gap))
  if (target.bottom + gap + panel.h <= vp.h) return { x, y: target.bottom + gap, docked: false }
  if (target.top - gap - panel.h >= 0) return { x, y: target.top - gap - panel.h, docked: false }
  const y = Math.max(gap, Math.min(target.top, vp.h - panel.h - gap))
  if (target.right + gap + panel.w <= vp.w) return { x: target.right + gap, y, docked: false }
  if (target.left - gap - panel.w >= 0) return { x: target.left - gap - panel.w, y, docked: false }

  // Nothing fits beside it: pick the corner that hides the least of the element.
  const corners = [
    { x: DOCK.left, y: vp.h - DOCK.bottom - panel.h },
    { x: vp.w - panel.w - gap, y: Math.max(gap, vp.h - panel.h - DOCK.aboveButtons) },
    { x: vp.w - panel.w - gap, y: gap },
    { x: gap, y: gap },
  ]
  const overlap = (c: { x: number; y: number }) =>
    Math.max(0, Math.min(c.x + panel.w, target.right) - Math.max(c.x, target.left)) *
    Math.max(0, Math.min(c.y + panel.h, target.bottom) - Math.max(c.y, target.top))
  const best = corners.reduce((a, c) => (overlap(c) < overlap(a) ? c : a))
  return { ...best, docked: true }
}
