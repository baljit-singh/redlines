import type { Rect } from './geometry'

/**
 * Keeps the drawings on an element while things scroll.
 *
 * The browser scrolls first and tells us a moment later, so anything we move ourselves falls behind on a
 * fast scroll. Instead we hold the drawings the same way the element itself is held (fixed, sticky with the
 * same limits, or inside the same scrolling boxes), and the browser moves both in the same instant.
 *
 *   .layer   on the page, or on the screen for something fixed
 *   .area    the box a sticky element may travel in
 *   .stick   sticky, with the element's own settings
 *   .slide   one per scrolling box around the element: slides along with its scrolling,
 *            and pauses where something sticky inside that box would
 *   .sheet   what we draw on
 */
/** `way`: which way things move when it scrolls. `rest`: the part of the scroll where the element is stuck and doesn't move. */
type Slide = { box: Element; axis: 'x' | 'y'; max: number; way: 1 | -1; rest: [number, number] }
export type Hold = { fixed: boolean; sticky: Element | null; slides: Slide[] }

const MAX_SLIDES = 4
type Timeline = new (o: { source: Element; axis: 'x' | 'y' }) => AnimationTimeline
const ScrollTimeline = () => (window as unknown as { ScrollTimeline?: Timeline }).ScrollTimeline

const up = (el: Element): Element | null => el.assignedSlot ?? el.parentElement ?? ((el.getRootNode() as ShadowRoot).host || null)
const clips = (cs: CSSStyleDeclaration) => /auto|scroll|hidden/.test(`${cs.overflowX} ${cs.overflowY}`)
const is = (v: string | undefined) => !!v && v !== 'none' && v !== 'normal' && v !== 'auto'
/** Boxes that keep even "fixed" elements inside: those move with the box, not with the screen. */
const traps = (cs: CSSStyleDeclaration) =>
  is(cs.transform) || is(cs.translate) || is(cs.scale) || is(cs.rotate) || is(cs.perspective) || is(cs.filter) || is(cs.backdropFilter) ||
  /paint|layout|strict|content/.test(cs.contain ?? '') || /transform|translate|scale|rotate|perspective|filter/.test(cs.willChange ?? '')

/** How is this element held on the screen? */
export function holdOf(el: Element): Hold {
  let sticky: Element | null = null
  const slides: Slide[] = []
  // Absolute and fixed elements skip the boxes between them and the one they're placed in.
  let skip: '' | 'absolute' | 'fixed' = ''
  for (let cur: Element | null = el; cur && cur !== document.documentElement; cur = up(cur)) {
    const cs = getComputedStyle(cur)
    if (skip && !traps(cs) && (skip === 'fixed' || !/relative|absolute|fixed|sticky/.test(cs.position))) continue
    // <body>'s scrolling normally belongs to the whole page.
    const page = cur === document.scrollingElement || (cur === document.body && !clips(getComputedStyle(document.documentElement)))
    if (cur !== el && !page && clips(cs)) {
      const y = /auto|scroll/.test(cs.overflowY) ? cur.scrollHeight - cur.clientHeight : 0
      const x = /auto|scroll/.test(cs.overflowX) ? cur.scrollWidth - cur.clientWidth : 0
      // Something sticky sticks to the nearest such box, not to the screen.
      const rest = sticky && (x > 0 || y > 0) ? rests(sticky, cur) : null
      sticky = null
      if (y > 0) slides.push({ box: cur, axis: 'y', max: y, way: -1, rest: rest?.y ?? [0, 0] })
      if (x > 0) slides.push({ box: cur, axis: 'x', max: x, way: cs.direction === 'rtl' ? 1 : -1, rest: rest?.x ?? [0, 0] })
    }
    if (cs.position === 'sticky') sticky = cur
    skip = cs.position === 'absolute' || cs.position === 'fixed' ? cs.position : ''
  }
  return skip === 'fixed' ? { fixed: true, sticky: null, slides } : { fixed: false, sticky, slides }
}

const px = (v: string) => parseFloat(v) || 0
const set = (el: HTMLElement, left: number, top: number, width: number, height: number) => {
  el.style.left = `${left}px`
  el.style.top = `${top}px`
  el.style.width = `${width}px`
  el.style.height = `${height}px`
}

/** Where a sticky element would be if it weren't sticking, from the top of its container. Remembered from when we see it loose. */
const loose = new WeakMap<Element, { x: number; y: number }>()

/** A sticky element's container (its travel area), and its place in there. `port`: what it sticks to, the screen or a scrolling `box`. */
function travel(el: Element, port: Rect, box?: Element) {
  let parent = el.parentElement ?? el
  while (getComputedStyle(parent).display === 'contents' && parent.parentElement) parent = parent.parentElement
  const r = el.getBoundingClientRect()
  const o = parent.getBoundingClientRect()
  const cs = getComputedStyle(el)
  const ps = getComputedStyle(parent)
  const area: Rect = {
    left: o.left + px(ps.borderLeftWidth) + px(ps.paddingLeft), top: o.top + px(ps.borderTopWidth) + px(ps.paddingTop),
    right: o.right - px(ps.borderRightWidth) - px(ps.paddingRight), bottom: o.bottom - px(ps.borderBottomWidth) - px(ps.paddingBottom),
  }
  if (parent === box) {
    // Straight inside the scrolling box: it can travel through everything in there, not just the part in view.
    area.left -= box.scrollLeft
    area.top -= box.scrollTop
    area.right = area.left + box.scrollWidth - px(ps.paddingLeft) - px(ps.paddingRight)
    area.bottom = area.top + box.scrollHeight - px(ps.paddingTop) - px(ps.paddingBottom)
  }
  const at = { x: r.left - area.left, y: r.top - area.top }
  const near = (inset: string, gap: number) => inset !== 'auto' && gap <= px(inset) + 0.5
  const stuckY = near(cs.top, r.top - port.top) || near(cs.bottom, port.bottom - r.bottom)
  const stuckX = near(cs.left, r.left - port.left) || near(cs.right, port.right - r.right)
  let home = loose.get(el)
  if (!stuckY && !stuckX) loose.set(el, (home = at))
  if (!home) {
    // Never seen loose: it starts right after whatever comes before it, or at the top of its container.
    let before = el.previousElementSibling
    while (before && (/absolute|fixed|sticky/.test(getComputedStyle(before).position) || !before.getClientRects().length)) before = before.previousElementSibling
    const b = before?.getBoundingClientRect()
    const above = b && b.right > r.left && b.left < r.right // before it, and not beside it
    const m = px(cs.marginTop)
    home = { x: stuckX ? px(cs.marginLeft) : at.x, y: !stuckY ? at.y : above ? b.bottom - area.top + Math.max(m, px(getComputedStyle(before!).marginBottom)) : m }
  }
  return { area, home, size: r, cs }
}

/** For something sticky in a scrolling box: between which scroll positions is it stuck? */
function rests(el: Element, box: Element): { x: [number, number]; y: [number, number] } {
  const b = box.getBoundingClientRect()
  const left = b.left + box.clientLeft
  const top = b.top + box.clientTop
  const { area, home, size, cs } = travel(el, { left, top, right: left + box.clientWidth, bottom: top + box.clientHeight }, box)
  // `at`: its own place, `room`: how far it can travel, both along one axis of the box's content.
  const span = (start: string, end: string, at: number, length: number, from: number, to: number, view: number): [number, number] => {
    if (start !== 'auto') return [at - px(start), at - px(start) + Math.max(0, to - at - length)]
    if (end !== 'auto') { const last = at + length + px(end) - view; return [last - Math.max(0, at - from), last] }
    return [0, 0]
  }
  const x0 = area.left - left + box.scrollLeft
  const y0 = area.top - top + box.scrollTop
  return {
    x: getComputedStyle(box).direction === 'rtl' ? [0, 0] : span(cs.left, cs.right, x0 + home.x, size.width, x0, x0 + area.right - area.left, box.clientWidth),
    y: span(cs.top, cs.bottom, y0 + home.y, size.height + px(cs.marginBottom), y0, y0 + area.bottom - area.top, box.clientHeight),
  }
}

/** The scroll as steps: move, pause while stuck, move on. */
export function steps({ axis, max, way, rest }: Pick<Slide, 'axis' | 'max' | 'way' | 'rest'>): Keyframe[] {
  const a = Math.min(max, Math.max(0, rest[0]))
  const b = Math.min(max, Math.max(a, rest[1]))
  const at = (scroll: number, moved: number) => ({ offset: scroll / max, transform: `translate${axis.toUpperCase()}(${way * moved}px)` })
  return b > a ? [at(0, 0), at(a, a), at(b, a), at(max, max - (b - a))] : [at(0, 0), at(max, max)]
}

export function createFollower(layer: HTMLElement) {
  const add = (cls: string, to: HTMLElement) => {
    const d = document.createElement('div')
    d.className = cls
    to.append(d)
    return d
  }
  const area = add('area', layer)
  const stick = add('stick', area)
  const slideEls: HTMLElement[] = []
  for (let i = 0; i < MAX_SLIDES; i++) slideEls.push(add('slide', slideEls[i - 1] ?? stick))
  const sheet = add('sheet', stick)

  type Run = { key: Slide[]; anims: Animation[]; ready: boolean }
  let running: Run = { key: [], anims: [], ready: false }
  const same = (a: Slide[], b: Slide[]) => a.length === b.length && a.every((s, i) => s.box === b[i].box && s.axis === b[i].axis && s.max === b[i].max && s.way === b[i].way && s.rest.every((v, k) => Math.abs(v - b[i].rest[k]) < 1))

  /** Tie the slides to the scrolling boxes. Until the browser has them running, we draw without them. */
  function slide(want: Slide[], again: () => void) {
    if (same(running.key, want)) return
    running.anims.forEach((a) => a.cancel())
    const T = ScrollTimeline()
    const now: Run = (running = { key: want, anims: [], ready: false })
    if (!T || !want.length) return
    now.anims = want.map((w, i) =>
      slideEls[i].animate(steps(w), { fill: 'both', timeline: new T({ source: w.box, axis: w.axis }) }))
    Promise.all(now.anims.map((a) => a.ready)).then(() => {
      if (running !== now) return
      now.ready = true
      again()
    }, () => {}) // cancelled: something else is hovered by now
  }

  return {
    sheet,
    /** Hold the sheet the way `hold` says. Returns where the sheet's holder is on the screen now. */
    grip(hold: Hold, again: () => void): { left: number; top: number } {
      layer.style.position = hold.fixed ? 'fixed' : 'absolute'
      if (hold.sticky) {
        const t = travel(hold.sticky, { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight })
        stick.style.position = 'sticky'
        set(area, t.area.left + scrollX, t.area.top + scrollY, t.area.right - t.area.left, t.area.bottom - t.area.top)
        stick.style.inset = [t.cs.top, t.cs.right, t.cs.bottom, t.cs.left].join(' ')
        stick.style.width = `${t.size.width}px`
        stick.style.height = `${t.size.height}px`
        stick.style.margin = `${t.home.y}px 0 ${t.cs.marginBottom} ${t.home.x}px`
      } else {
        stick.style.position = 'absolute'
        stick.style.margin = stick.style.inset = '0'
        stick.style.width = stick.style.height = '0'
        set(area, 0, 0, 0, 0)
      }
      slide(hold.slides.slice(0, MAX_SLIDES).reverse(), again) // outermost first
      const holder = running.ready ? slideEls[running.key.length - 1] : stick
      if (sheet.parentNode !== holder) holder.append(sheet)
      // Measured, not calculated: whatever the page does to us, the drawings start in the right place.
      const r = holder.getBoundingClientRect()
      return { left: r.left, top: r.top }
    },
    release() {
      slide([], () => {})
    },
  }
}
