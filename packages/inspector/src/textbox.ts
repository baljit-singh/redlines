import { boxRect, type Rect } from './geometry'

/**
 * Text boxes. In Figma a text layer hugs its words; in the browser a <p>
 * usually stretches the full width. So for text we measure the words themselves.
 */

/** Does this element directly contain visible text (not just child elements)? */
export function hasOwnText(el: Element): boolean {
  return [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim() !== '')
}

/** One rectangle around several (e.g. one per line of text). Ignores empty ones. */
export function unionRects(rects: Rect[]): Rect | null {
  const real = rects.filter((r) => r.right - r.left > 0 && r.bottom - r.top > 0)
  if (real.length === 0) return null
  return {
    left: Math.min(...real.map((r) => r.left)),
    top: Math.min(...real.map((r) => r.top)),
    right: Math.max(...real.map((r) => r.right)),
    bottom: Math.max(...real.map((r) => r.bottom)),
  }
}

/**
 * Combine into a Figma-style text box. The browser measures words by the
 * font's own height, but a Figma text layer is as tall as its LINE HEIGHT.
 * So for block text: width from the words, height from the content box
 * (where the lines sit). Inline text (e.g. a <span> in a sentence) keeps
 * the words' own box.
 */
export function figmaTextBox(words: Rect, content: Rect, display: string): Rect {
  if (display.startsWith('inline') && !display.includes('block') && !display.includes('flex') && !display.includes('grid')) return words
  return { left: words.left, right: words.right, top: content.top, bottom: content.bottom }
}

/** The box around an element's words, or null if it doesn't hold its own text. */
export function textRect(el: Element): Rect | null {
  if (!hasOwnText(el)) return null
  const range = document.createRange()
  range.selectNodeContents(el)
  const words = unionRects([...range.getClientRects()])
  if (!words) return null
  const cs = getComputedStyle(el)
  const b = el.getBoundingClientRect()
  const n = (p: string) => parseFloat(cs.getPropertyValue(p)) || 0
  const content = {
    left: b.left + n('border-left-width') + n('padding-left'),
    right: b.right - n('border-right-width') - n('padding-right'),
    top: b.top + n('border-top-width') + n('padding-top'),
    bottom: b.bottom - n('border-bottom-width') - n('padding-bottom'),
  }
  return figmaTextBox(words, content, cs.display)
}

/** What to measure for an element: its words if it's text, otherwise its box. */
export function measureRect(el: Element): Rect | null {
  return textRect(el) ?? boxRect(el)
}
