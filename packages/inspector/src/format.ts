import type { Rect } from './geometry'
import { hasOwnText } from './textbox'

/**
 * Turns an element's computed style into the human-friendly rows the
 * panel shows: hex colours, whole pixels, first font only, and values that
 * mean "nothing" hidden.
 */
/** `sides`: padding/margin shown Figma-style — h = left, right; v = top, bottom. */
export type Row = { label: string; value: string; sides?: { h: string; v: string } }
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

/** e.g. "h3 (Heading 3)" — the code name first (to search for), plain words in brackets. */
/** One number if both sides match ("24"), otherwise both ("12, 16"). */
const pair = (a: number, b: number) => (Math.round(a) === Math.round(b) ? `${Math.round(a)}` : `${Math.round(a)}, ${Math.round(b)}`)

/** [top, right, bottom, left] → Figma-style horizontal (left, right) and vertical (top, bottom). */
function sidesRow(label: string, s: number[]): Row | null {
  if (s.every((n) => Math.round(n) === 0)) return null
  const [t, r, b, l] = s
  const h = pair(l, r)
  const v = pair(t, b)
  return { label, value: `${h} / ${v}`, sides: { h, v } }
}

function elementName(el: Element): string {
  const tag = el.tagName.toLowerCase()
  const plain = DESCRIPTIONS[tag]
  return plain ? `${tag} (${plain})` : tag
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
    row('Element', elementName(el)),
    // Size isn't listed here: the blue label next to the element already shows it.
  ])

  // Typography only for elements that hold text, like Figma's text layers.
  if (hasOwnText(el)) {
    const lh = v('line-height')
    const ls = v('letter-spacing')
    add('Typography', [
      row('Font', v('font-family').split(',')[0].replace(/["']/g, '').trim()),
      row('Size', `${px(v('font-size'))}`),
      row('Weight', v('font-weight')),
      row('Line height', lh === 'normal' ? 'normal' : `${px(lh)}`),
      row('Letter spacing', ls === 'normal' || parseFloat(ls) === 0 ? null : `${Math.round(parseFloat(ls) * 100) / 100}`),
      row('Color', toHex(v('color'))),
    ])
  }

  if (/flex|grid/.test(display)) {
    const rg = v('row-gap')
    const cg = v('column-gap')
    const gapVal = (g: string) => (g === 'normal' ? 0 : px(g))
    const gap = gapVal(rg) === gapVal(cg) ? `${gapVal(rg)}` : `${gapVal(rg)} ${gapVal(cg)}`
    add('Layout', [
      display.includes('flex') ? row('Direction', v('flex-direction')) : null,
      row('Gap', gap === '0' ? null : gap),
      row('Align', v('align-items') === 'normal' ? null : v('align-items')),
      row('Justify', v('justify-content') === 'normal' ? null : v('justify-content')),
    ])
  }

  const sides = (prop: string) => ['top', 'right', 'bottom', 'left'].map((s) => parseFloat(v(`${prop}-${s}`)) || 0)
  const pad = sides('padding')
  const mar = sides('margin')
  add('Spacing', [
    sidesRow('Padding', pad),
    sidesRow('Margin', mar),
  ])

  const bw = px(v('border-top-width'))
  const bs = v('border-top-style')
  const radii = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => parseFloat(v(`border-${c}-radius`)) || 0)
  const bg = toHex(v('background-color'))
  // Keep only visible shadow layers (fully transparent ones draw nothing).
  const shadow = v('box-shadow') === 'none' ? '' : colorsToHex(v('box-shadow')).split(/,\s*(?=#)/).filter((l) => !/#[0-9A-F]{6}00\b/.test(l)).join(', ')
  const opacity = parseFloat(v('opacity'))
  add('Appearance', [
    row('Background', /^#[0-9A-F]{6}00$/.test(bg) || v('background-color') === 'transparent' ? null : bg),
    row('Border', bw === 0 || bs === 'none' ? null : `${bw} ${bs} ${toHex(v('border-top-color'))}`),
    row('Radius', radii.every((n) => Math.round(n) === 0) ? null : sidesText(radii)),
    row('Shadow', shadow === '' ? null : shadow),
    row('Opacity', isNaN(opacity) || opacity === 1 ? null : `${Math.round(opacity * 100)}%`),
  ])

  return groups
}
