import type { Rect } from './geometry'
import { hasOwnText } from './textbox'

/**
 * Turns an element's computed style into the human-friendly rows the
 * panel shows: hex colours, whole pixels, first font only, and values that
 * mean "nothing" hidden.
 */
/**
 * `note`: plain-words name shown beside the element's tag ("Heading 3").
 * `sides`: margin/padding as [top, right, bottom, left], only when not all 0.
 */
export type Row = { label: string; value: string; note?: string; sides?: number[] }
export type Group = { title: string; rows: Row[] }

const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0').toUpperCase()

/** rgb()/rgba() → #RRGGBB (or #RRGGBBAA when see-through). Other formats → canvas conversion in the browser. */
export function toHex(color: string): string {
  const m = color.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/)
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
    return `#${hex2(+m[1])}${hex2(+m[2])}${hex2(+m[3])}${a < 1 ? hex2(a * 255) : ''}`
  }
  return canvasHex(color) ?? color
}

// Tailwind 4 uses oklch() colours. Painting one pixel on a canvas converts any colour to RGB.
let ctx: CanvasRenderingContext2D | null | undefined
function canvasHex(color: string): string | null {
  try {
    if (ctx === undefined) ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = '#000'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 255 ? hex2(a) : ''}`
  } catch {
    return null
  }
}

/** Replace every colour inside a longer value (e.g. a box-shadow) with hex. */
const colorsToHex = (v: string) => v.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)/g, (c) => toHex(c))

// ---------- Fonts ----------
// CSS gives a list of fallbacks ("use the first one available"), and some entries are
// keywords rather than real fonts. We show the font you actually see.

export type Platform = 'mac' | 'windows' | 'other'

const SYSTEM_KEYWORDS = new Set(['-apple-system', 'blinkmacsystemfont', 'system-ui', 'ui-sans-serif'])
const SYSTEM_NAME: Record<Platform, string> = { mac: 'SF Pro (system)', windows: 'Segoe UI (system)', other: 'System font' }
const GENERIC: Record<string, string> = {
  'sans-serif': 'Default sans-serif',
  serif: 'Default serif',
  monospace: 'Default monospace',
  cursive: 'Default cursive',
  fantasy: 'Default fantasy',
}

/** Split a CSS font list into names, removing quotes. */
const fontNames = (list: string) => list.split(',').map((n) => n.trim().replace(/^["']|["']$/g, '')).filter(Boolean)

/**
 * The first font in the list that's actually available.
 * isAvailable: is this named font installed or loaded on the page?
 */
export function resolveFont(list: string, isAvailable: (name: string) => boolean, platform: Platform): string {
  const names = fontNames(list)
  for (const name of names) {
    const key = name.toLowerCase()
    if (SYSTEM_KEYWORDS.has(key)) return SYSTEM_NAME[platform]
    if (GENERIC[key]) return GENERIC[key]
    if (isAvailable(name)) return name
  }
  return names[0] ?? ''
}

/**
 * Is a named font available? Draw a test word in "Name, fallback" and in the
 * fallback alone: if the widths differ, the named font was used.
 * If we can't measure (no canvas), assume yes.
 */
const fontCache = new Map<string, boolean>()
let fontCtx: CanvasRenderingContext2D | null | undefined
export function fontAvailable(name: string): boolean {
  if (fontCache.has(name)) return fontCache.get(name)!
  if (fontCtx === undefined) {
    try {
      fontCtx = document.createElement('canvas').getContext('2d')
    } catch {
      fontCtx = null
    }
  }
  if (!fontCtx) return true
  const sample = 'mmmmmmmmmmlliWW@#0123456789'
  const width = (font: string) => {
    fontCtx!.font = `72px ${font}`
    return fontCtx!.measureText(sample).width
  }
  const quoted = `"${name.replace(/"/g, '')}"`
  const ok = ['monospace', 'serif', 'sans-serif'].some((base) => width(`${quoted}, ${base}`) !== width(base))
  fontCache.set(name, ok)
  return ok
}

const platform = (): Platform => {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
  return /Mac|iPhone|iPad/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'other'
}

const px = (v: string) => Math.round(parseFloat(v) || 0)

/** [top, right, bottom, left] → the shortest CSS-style text: "16", "24 32", or "8 4 0 4". */
export function sidesText(s: number[]): string {
  const [t, r, b, l] = s.map((n) => Math.round(n))
  if (t === r && r === b && b === l) return `${t}`
  if (t === b && r === l) return `${t} ${r}`
  return `${t} ${r} ${b} ${l}`
}

// Plain-words descriptions for common elements. Rare ones show just their code name.
const DESCRIPTIONS: Record<string, string> = {
  div: 'Container', span: 'Inline text', p: 'Paragraph',
  h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', h4: 'Heading 4', h5: 'Heading 5', h6: 'Heading 6',
  a: 'Link', button: 'Button', img: 'Image', svg: 'Icon / vector', video: 'Video',
  input: 'Text field', textarea: 'Text area', select: 'Dropdown', label: 'Label', form: 'Form',
  ul: 'List', ol: 'Numbered list', li: 'List item',
  section: 'Section', header: 'Header', footer: 'Footer', nav: 'Navigation', main: 'Main content',
  article: 'Article', aside: 'Sidebar', dialog: 'Dialog', table: 'Table', strong: 'Bold text', em: 'Italic text',
}

/** Margin/padding: "0" when every side is 0, otherwise all four sides with a mark showing which is which. */
function sidesRow(label: string, s: number[]): Row {
  const r = s.map((n) => Math.round(n))
  return r.every((n) => n === 0) ? { label, value: '0' } : { label, value: r.join(' '), sides: r }
}

/** The tag ("h3"), plus plain words for common ones ("Heading 3"). */
function elementRow(el: Element): Row {
  const tag = el.tagName.toLowerCase()
  const note = DESCRIPTIONS[tag]
  return note ? { label: 'Element', value: tag, note } : { label: 'Element', value: tag }
}

export function readProperties(el: Element, cs: CSSStyleDeclaration, _rect?: Rect): Group[] {
  const v = (p: string) => cs.getPropertyValue(p).trim()
  const display = v('display')
  const groups: Group[] = []
  const add = (title: string, rows: (Row | null)[]) => {
    const real = rows.filter((r): r is Row => r !== null)
    if (real.length) groups.push({ title, rows: real })
  }
  const row = (label: string, value: string | null): Row | null => (value === null ? null : { label, value })

  add('', [
    elementRow(el),
    // Size isn't listed here: the blue label next to the element already shows it.
  ])

  // Order = how often each value is off when comparing a page to Figma:
  // Spacing, Typography, Appearance. (No Layout section: it answers "how is
  // it built?", not "does it match the design?". Gap stays in Spacing.)
  const flexOrGrid = /flex|grid/.test(display)
  const gapVal = (g: string) => (g === 'normal' ? 0 : px(g))
  const rg = gapVal(v('row-gap'))
  const cg = gapVal(v('column-gap'))
  const gap = rg === cg ? `${rg}` : `${rg} ${cg}`
  const sides = (prop: string) => ['top', 'right', 'bottom', 'left'].map((s) => parseFloat(v(`${prop}-${s}`)) || 0)
  add('Spacing', [
    sidesRow('Padding', sides('padding')),
    sidesRow('Margin', sides('margin')),
    row('Gap', !flexOrGrid || gap === '0' ? null : gap), // space between children (Figma auto-layout gap)
  ])

  // Typography only for elements that hold text, like Figma's text layers.
  if (hasOwnText(el)) {
    const ls = v('letter-spacing')
    add('Typography', [
      row('Font', resolveFont(v('font-family'), fontAvailable, platform())),
      row('Size', `${px(v('font-size'))}`),
      row('Weight', v('font-weight')),
      row('Color', toHex(v('color'))),
      row('Letter spacing', ls === 'normal' || parseFloat(ls) === 0 ? null : `${Math.round(parseFloat(ls) * 100) / 100}`),
    ])
  }

  const bw = px(v('border-top-width'))
  const bs = v('border-top-style')
  const radii = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => parseFloat(v(`border-${c}-radius`)) || 0)
  const bg = toHex(v('background-color'))
  // Keep only visible shadow layers (fully transparent ones draw nothing).
  const shadow = v('box-shadow') === 'none' ? '' : colorsToHex(v('box-shadow')).split(/,\s*(?=#)/).filter((l) => !/#[0-9A-F]{6}00\b/.test(l)).join(', ')
  const opacity = parseFloat(v('opacity'))
  add('Appearance', [
    row('Background', /^#[0-9A-F]{6}00$/.test(bg) || v('background-color') === 'transparent' ? null : bg),
    row('Radius', radii.every((n) => Math.round(n) === 0) ? null : sidesText(radii)),
    row('Border', bw === 0 || bs === 'none' ? null : `${bw} ${bs} ${toHex(v('border-top-color'))}`),
    row('Shadow', shadow === '' ? null : shadow),
    row('Opacity', isNaN(opacity) || opacity === 1 ? null : `${Math.round(opacity * 100)}%`),
  ])

  return groups
}
