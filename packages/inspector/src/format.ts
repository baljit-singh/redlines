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
export type Row = { label: string; value: string; note?: string; sides?: number[]; token?: string; sideNames?: (string | null)[] }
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

/** "#71717ACC" → "#71717A 80%", like Figma's colour + opacity. Solid colours stay "#71717A". */
export function withOpacity(hex: string): string {
  const m = /^(#[0-9A-F]{6})([0-9A-F]{2})$/.exec(hex)
  if (!m) return hex
  return `${m[1]} ${Math.round((parseInt(m[2], 16) / 255) * 100)}%`
}

// CSS "infinity" (e.g. Tailwind's rounded-full: calc(infinity * 1px)) comes back from the
// browser as its largest size (16777200px in Chrome). Anything this big can only be that.
const INFINITY_PX = 1e7

/** [top, right, bottom, left] → the shortest CSS-style text: "16", "24 32", or "8 4 0 4". */
export function sidesText(s: number[]): string {
  return shortest(s.map((n) => (n >= INFINITY_PX ? 'infinity' : `${Math.round(n)}`)))
}

function shortest([t, r, b, l]: string[]): string {
  if (t === r && r === b && b === l) return `${t}`
  if (t === b && r === l) return `${t} ${r}`
  return `${t} ${r} ${b} ${l}`
}

/** Corner radii as written: pixels as "12", percentages as "50%". "" when every corner is square. */
function radiusText(corners: string[]): string {
  const nums = corners.map((c) => parseFloat(c) || 0)
  if (nums.every((n) => Math.round(n) === 0)) return ''
  return shortest(corners.map((c, i) => (/^[\d.]+%/.test(c) ? `${Math.round(nums[i])}%` : sidesText(Array(4).fill(nums[i])))))
}

/** The blur behind an element (Figma's "Background blur"): "blur(12px) saturate(1.8)" → "12". "" when there's none. */
export function backgroundBlur(v: string): string {
  const n = parseFloat(/\bblur\(([\d.]+)px\)/.exec(v)?.[1] ?? '0')
  return n ? `${Math.round(n * 100) / 100}` : ''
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

/**
 * tokenOf(prop): the name the code used for that CSS property (a Tailwind class
 * on Tailwind sites, else a design token), or null.
 */
export function readProperties(el: Element, cs: CSSStyleDeclaration, tokenOf?: (prop: string) => string | null): Group[] {
  const v = (p: string) => cs.getPropertyValue(p).trim()
  const display = v('display')
  const groups: Group[] = []
  const add = (title: string, rows: (Row | null)[]) => {
    const real = rows.filter((r): r is Row => r !== null)
    if (real.length) groups.push({ title, rows: real })
  }
  const row = (label: string, value: string | null): Row | null => (value === null ? null : { label, value })
  // One token for a row: every property behind it must use the same token, else none.
  const same = (...props: string[]) => {
    if (!tokenOf) return undefined
    const t = props.map((p) => tokenOf(p))
    return t[0] && t.every((x) => x === t[0]) ? t[0] : undefined
  }
  const withToken = (r: Row | null, token: string | undefined): Row | null => (r && token && r.value !== '0' ? { ...r, token } : r)
  const SIDES = ['top', 'right', 'bottom', 'left']
  /** Padding/margin: one shared name and value → "p-6 (24)". Otherwise the name of each side, as sideNames. */
  const sidesNamed = (label: string, prop: string): Row => {
    const r = sidesRow(label, sides(prop))
    if (!tokenOf || r.value === '0') return r
    const names = SIDES.map((x) => tokenOf(`${prop}-${x}`))
    if (!names.some(Boolean)) return r
    const vals = r.sides!
    if (names.every((n) => n && n === names[0])) {
      if (vals.every((v) => v === vals[0])) return { label, value: `${vals[0]}`, token: names[0]! }
    }
    return { ...r, sideNames: names } // [top, right, bottom, left]
  }

  add('', [
    elementRow(el),
    // Size isn't listed here: the blue label next to the element already shows it.
  ])

  // Section order:
  // Typography, Spacing, Appearance. (No Layout section: it answers "how is
  // it built?", not "does it match the design?". Gap stays in Spacing.)
  // Typography only for elements that hold text, like Figma's text layers.
  if (hasOwnText(el)) {
    const ls = v('letter-spacing')
    add('Typography', [
      withToken(row('Font', resolveFont(v('font-family'), fontAvailable, platform())), same('font-family')),
      withToken(row('Size', `${px(v('font-size'))}`), same('font-size')),
      withToken(row('Weight', v('font-weight')), same('font-weight')),
      withToken(row('Color', withOpacity(toHex(v('color')))), same('color')),
      withToken(row('Letter spacing', ls === 'normal' || parseFloat(ls) === 0 ? null : `${Math.round(parseFloat(ls) * 100) / 100}`), same('letter-spacing')),
    ])
  }

  const flexOrGrid = /flex|grid/.test(display)
  const gapVal = (g: string) => (g === 'normal' ? 0 : px(g))
  const rg = gapVal(v('row-gap'))
  const cg = gapVal(v('column-gap'))
  const gap = rg === cg ? `${rg}` : `${rg} ${cg}`
  const sides = (prop: string) => ['top', 'right', 'bottom', 'left'].map((s) => parseFloat(v(`${prop}-${s}`)) || 0)
  add('Spacing', [
    sidesNamed('Padding', 'padding'),
    sidesNamed('Margin', 'margin'),
    withToken(row('Gap', !flexOrGrid || gap === '0' ? null : gap), same('row-gap', 'column-gap')), // space between children (Figma auto-layout gap)
  ])

  const bw = px(v('border-top-width'))
  const bs = v('border-top-style')
  const radii = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => v(`border-${c}-radius`))
  const radius = radiusText(radii)
  const bg = toHex(v('background-color'))
  // Keep only visible shadow layers (fully transparent ones draw nothing).
  const shadow = v('box-shadow') === 'none' ? '' : colorsToHex(v('box-shadow')).split(/,\s*(?=#)/).filter((l) => !/#[0-9A-F]{6}00\b/.test(l)).join(', ')
  const blur = backgroundBlur(v('backdrop-filter') || v('-webkit-backdrop-filter'))
  // Tailwind's other backdrop classes set this same property (backdrop-saturate-150): never show one as the blur's name.
  const blurName = same('backdrop-filter')
  const opacity = parseFloat(v('opacity'))
  add('Appearance', [
    withToken(row('Background', /^#[0-9A-F]{6}00$/.test(bg) || v('background-color') === 'transparent' ? null : withOpacity(bg)), same('background-color')),
    withToken(row('Radius', radius || null), same(...['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => `border-${c}-radius`))),
    row('Border', bw === 0 || bs === 'none' ? null : `${bw} ${bs} ${withOpacity(toHex(v('border-top-color')))}`),
    withToken(row('Shadow', shadow === '' ? null : shadow), same('box-shadow')),
    withToken(row('Background blur', blur || null), /(^|:)backdrop-(?!blur)/.test(blurName ?? '') ? undefined : blurName),
    withToken(row('Opacity', isNaN(opacity) || opacity === 1 ? null : `${Math.round(opacity * 100)}%`), same('opacity')),
  ])

  return groups
}
