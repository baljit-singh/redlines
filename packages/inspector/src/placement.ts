import type { Rect } from './geometry'

/**
 * Where the properties panel goes, relative to the hovered element:
 * below it (left edges lined up) → above it if no room → docked to the
 * bottom-left corner (above the on/off button) if neither fits.
 */
export const DOCK = { left: 20, bottom: 124 } // toggle sits at bottom 72 + 40px tall + 12px space

export function placePanel(target: Rect, panel: { w: number; h: number }, vp: { w: number; h: number }, gap = 8): { x: number; y: number; docked: boolean } {
  const x = Math.max(gap, Math.min(target.left, vp.w - panel.w - gap))
  if (target.bottom + gap + panel.h <= vp.h) return { x, y: target.bottom + gap, docked: false }
  if (target.top - gap - panel.h >= 0) return { x, y: target.top - gap - panel.h, docked: false }
  return { x: DOCK.left, y: vp.h - DOCK.bottom - panel.h, docked: true }
}
