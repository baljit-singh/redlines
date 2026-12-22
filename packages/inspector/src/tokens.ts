/**
 * Design tokens: which CSS variable the code actually used for a value.
 *
 * The browser only gives the final value (#e11d48). The token name lives in the
 * written rule (`background: var(--accent)`), so we read the page's stylesheets
 * ONCE into an index, then each lookup only checks the few rules that could apply
 * to the hovered element and picks the winner the way CSS does.
 *
 * Rules:
 *  - Only a value written exactly as `var(--name)` counts as a token. Anything
 *    else (`#fff`, `calc(var(--spacing) * 4)`) means "no token".
 *  - If we can't be sure, we return null. Never a wrong token.
 */

type Entry = {
  style: CSSStyleDeclaration
  parts: string[] // selector list, split; nested `&` already resolved
  media: string[] // @media conditions that must all match
  layer: number // cascade layer rank; unlayered rules rank highest
  order: number // source order
}

// Shorthands that can carry a token for each longhand we read, with the value's position.
// [shorthand, how many sides it expands to, index of this longhand]
const SHORTHANDS: Record<string, [string, 'box' | 'pair', number][]> = {
  'padding-top': [['padding', 'box', 0], ['padding-block', 'pair', 0]],
  'padding-right': [['padding', 'box', 1], ['padding-inline', 'pair', 1]],
  'padding-bottom': [['padding', 'box', 2], ['padding-block', 'pair', 1]],
  'padding-left': [['padding', 'box', 3], ['padding-inline', 'pair', 0]],
  'margin-top': [['margin', 'box', 0], ['margin-block', 'pair', 0]],
  'margin-right': [['margin', 'box', 1], ['margin-inline', 'pair', 1]],
  'margin-bottom': [['margin', 'box', 2], ['margin-block', 'pair', 1]],
  'margin-left': [['margin', 'box', 3], ['margin-inline', 'pair', 0]],
  'border-top-left-radius': [['border-radius', 'box', 0]],
  'border-top-right-radius': [['border-radius', 'box', 1]],
  'border-bottom-right-radius': [['border-radius', 'box', 2]],
  'border-bottom-left-radius': [['border-radius', 'box', 3]],
  'row-gap': [['gap', 'pair', 0]],
  'column-gap': [['gap', 'pair', 1]],
  'background-color': [['background', 'pair', -1]], // only when the whole shorthand is one var()
}

// Logical longhands Tailwind v4 writes directly (padding-inline-start etc.).
const LOGICAL: Record<string, string> = {
  'padding-left': 'padding-inline-start', 'padding-right': 'padding-inline-end',
  'padding-top': 'padding-block-start', 'padding-bottom': 'padding-block-end',
  'margin-left': 'margin-inline-start', 'margin-right': 'margin-inline-end',
  'margin-top': 'margin-block-start', 'margin-bottom': 'margin-block-end',
}

const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'letter-spacing'])

/** Split a value on top-level spaces: "var(--a) 0 calc(1px + 2px)" → 3 parts. */
function words(v: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ''
  for (const ch of v.trim()) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (/\s/.test(ch) && depth === 0) { if (cur) out.push(cur); cur = '' } else cur += ch
  }
  if (cur) out.push(cur)
  return out
}

/** Split a selector list on top-level commas. */
function splitList(sel: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ''
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++
    if (ch === ')' || ch === ']') depth--
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/** The last compound of a selector (the element it styles): ".a .b:hover" → ".b:hover". */
function subject(sel: string): string {
  let depth = 0, start = 0
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i]
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    else if (depth === 0 && /[\s>+~]/.test(ch) && sel[i - 1] !== '\\') start = i + 1
  }
  return sel.slice(start)
}

const unescape = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}\s?|.)/g, (_, c: string) => (/^[0-9a-fA-F]/.test(c) && c.trim().length > 1 ? String.fromCodePoint(parseInt(c, 16)) : c))

/** Index keys for a selector's subject: its classes, id and tag. */
function keysOf(sel: string): string[] {
  const s = subject(sel)
  const keys: string[] = []
  for (const m of s.matchAll(/\.((?:\\.|[\w-])+)/g)) keys.push('.' + unescape(m[1]))
  for (const m of s.matchAll(/#((?:\\.|[\w-])+)/g)) keys.push('#' + unescape(m[1]))
  const tag = /^([a-zA-Z][\w-]*)/.exec(s)
  if (tag) keys.push(tag[1].toLowerCase())
  return keys
}

/** Cascade order: !important, then layer, then specificity, then source order. */
function beats(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}

/** CSS specificity as one comparable number (ids, classes, types). */
function specificity(sel: string): number {
  const s = sel.replace(/:where\([^)]*\)/g, '').replace(/::[\w-]+(\([^)]*\))?/g, '')
  const ids = (s.match(/#(?:\\.|[\w-])+/g) || []).length
  const classes = (s.match(/\.(?:\\.|[\w-])+|\[[^\]]*\]|:(?!is\(|not\(|where\()[\w-]+/g) || []).length
  const types = (s.match(/(?:^|[\s>+~(,])[a-zA-Z][\w-]*/g) || []).length
  return ids * 1e6 + classes * 1e3 + types
}

export type TokenIndex = { lookup: (el: Element, prop: string) => string | null; destroy: () => void }

export function createTokenIndex(doc: Document = document): TokenIndex {
  let byKey: Map<string, Entry[]> | null = null
  let other: Entry[] = []
  const layers = new Map<string, number>()
  let tailwind = false

  function build() {
    byKey = new Map()
    other = []
    layers.clear()
    let order = 0
    const layerRank = (name: string) => {
      if (!layers.has(name)) layers.set(name, layers.size)
      return layers.get(name)!
    }
    const walk = (list: CSSRuleList, parent: string | null, media: string[], layer: number) => {
      for (const r of Array.from(list)) {
        if (r instanceof CSSStyleRule) {
          const own = splitList(r.selectorText)
          const parts = parent
            ? own.map((p) => (p.includes('&') ? p.replace(/&/g, `:is(${parent})`) : `:is(${parent}) ${p}`))
            : own
          const e: Entry = { style: r.style, parts, media, layer, order: order++ }
          const keys = new Set(parts.flatMap(keysOf))
          if (keys.size === 0 || parts.some((p) => keysOf(p).length === 0)) other.push(e)
          for (const k of keys) (byKey!.get(k) ?? byKey!.set(k, []).get(k)!).push(e)
          if (r.cssRules?.length) walk(r.cssRules, parts.join(', '), media, layer)
        } else if (parent && 'style' in r && !('selectorText' in r)) {
          // CSSNestedDeclarations: plain declarations nested inside a rule (or its @media). Same selector as the parent.
          const parts = splitList(parent)
          const e: Entry = { style: (r as CSSStyleRule).style, parts, media, layer, order: order++ }
          const keys = new Set(parts.flatMap(keysOf))
          if (keys.size === 0) other.push(e)
          for (const k of keys) (byKey!.get(k) ?? byKey!.set(k, []).get(k)!).push(e)
        } else if (typeof CSSMediaRule !== 'undefined' && r instanceof CSSMediaRule) {
          walk(r.cssRules, parent, [...media, r.media.mediaText], layer)
        } else if (typeof CSSLayerStatementRule !== 'undefined' && r instanceof CSSLayerStatementRule) {
          r.nameList.forEach(layerRank)
        } else if (typeof CSSLayerBlockRule !== 'undefined' && r instanceof CSSLayerBlockRule) {
          walk(r.cssRules, parent, media, layerRank(r.name))
        } else if ('cssRules' in r && (r as CSSGroupingRule).cssRules) {
          walk((r as CSSGroupingRule).cssRules, parent, media, layer) // @supports, @container, …
        }
      }
    }
    tailwind = false
    for (const sheet of Array.from(doc.styleSheets)) {
      let rules: CSSRuleList
      try { rules = sheet.cssRules } catch { continue } // another domain: can't read, holds no tokens
      walk(rules, null, [], 1e6) // unlayered beats every layer
      // Is this a Tailwind site? Its banner comment, or its internal --tw- variables.
      if (!tailwind) {
        const text = sheet.ownerNode?.textContent ?? ''
        tailwind = /tailwindcss v\d/.test(text) || text.includes('--tw-') || Array.from(rules).some((r) => r.cssText.includes('--tw-'))
      }
    }
  }

  // Rebuild when styles change (e.g. the dev server swaps a stylesheet).
  const watcher = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => (byKey = null)) : null
  watcher?.observe(doc.head ?? doc.documentElement, { childList: true, subtree: true, characterData: true })

  /** The raw text a rule wrote for this longhand, including via a shorthand. */
  function declared(style: CSSStyleDeclaration, prop: string): { text: string; important: boolean } | null {
    const direct = style.getPropertyValue(prop) || (LOGICAL[prop] ? style.getPropertyValue(LOGICAL[prop]) : '')
    if (direct) return { text: direct.trim(), important: style.getPropertyPriority(prop) === 'important' }
    for (const [sh, kind, i] of SHORTHANDS[prop] ?? []) {
      const full = style.getPropertyValue(sh)
      if (!full) continue
      const w = words(full)
      let pick: string | undefined
      if (i === -1) pick = w.length === 1 ? w[0] : undefined
      else if (kind === 'pair') pick = w[Math.min(i, w.length - 1)]
      else pick = [w[0], w[1] ?? w[0], w[2] ?? w[0], w[3] ?? w[1] ?? w[0]][i]
      if (pick) return { text: pick, important: style.getPropertyPriority(sh) === 'important' }
    }
    return null
  }

  function winner(el: Element, prop: string): { text: string; entry: Entry | null } | null {
    if (!byKey) build()
    const inline = (el as HTMLElement).style ? declared((el as HTMLElement).style, prop) : null
    const keys = [el.tagName.toLowerCase(), ...(el.id ? ['#' + el.id] : []), ...Array.from(el.classList).map((c) => '.' + c)]
    const seen = new Set<Entry>()
    const won: { best: { text: string; rank: number[]; entry: Entry } | null } = { best: null }
    const consider = (e: Entry) => {
      if (seen.has(e)) return
      seen.add(e)
      const d = declared(e.style, prop)
      if (!d) return
      if (typeof matchMedia === 'function' && !e.media.every((m) => matchMedia(m).matches)) return
      let spec = -1
      for (const p of e.parts) {
        try { if (el.matches(p)) spec = Math.max(spec, specificity(p)) } catch { /* selector the browser can't test */ }
      }
      if (spec < 0) return
      const rank = [d.important ? 1 : 0, e.layer, spec, e.order]
      if (!won.best || beats(rank, won.best.rank)) won.best = { text: d.text, rank, entry: e }
    }
    for (const k of keys) byKey!.get(k)?.forEach(consider)
    other.forEach(consider)
    const best = won.best
    if (inline && !(best && best.rank[0] === 1 && !inline.important)) return { text: inline.text, entry: null }
    return best ? { text: best.text, entry: best.entry } : null
  }

  /** Tailwind: the one class in the winning rule's selector, if the element really has it. */
  function utilityClass(node: Element, entry: Entry | null): string | null {
    if (!tailwind || !entry) return null
    for (const p of entry.parts) {
      // Every class in the whole selector (ancestors too): a utility rule has exactly one.
      const classes = [...p.matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) => unescape(m[1]))
      if (classes.length === 1 && !/(^|[^\\])#/.test(p) && node.classList.contains(classes[0])) {
        try { if (node.matches(p)) return classes[0] } catch { /* ignore */ }
      }
    }
    return null
  }

  /**
   * The name the developer typed for this value: a Tailwind class on Tailwind
   * sites, else a design token (exactly `var(--name)`), else null.
   */
  function lookup(el: Element, prop: string): string | null {
    let node: Element | null = el
    while (node) {
      const w = winner(node, prop)
      const text = w?.text ?? null
      if (w && text !== 'inherit') {
        const cls = utilityClass(node, w.entry)
        if (cls) return cls
        const m = /^var\(\s*--([\w-]+)\s*(?:,[^)]*)?\)$/.exec(text!)
        return m ? m[1] : null
      }
      // Nothing set here: inherited properties come from the parent.
      if (!INHERITED.has(prop) && text !== 'inherit') return null
      node = node.parentElement
    }
    return null
  }

  return { lookup, destroy: () => watcher?.disconnect() }
}
