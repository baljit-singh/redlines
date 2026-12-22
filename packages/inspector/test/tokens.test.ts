import { afterEach, describe, expect, it } from 'vitest'
import { createTokenIndex } from '../src/tokens'

// Each test adds a stylesheet + elements, then asks which token the code used.
let cleanup: (() => void)[] = []
afterEach(() => { cleanup.forEach((f) => f()); cleanup = [] })
function page(css: string, html: string) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style)
  const root = document.createElement('div'); root.innerHTML = html; document.body.append(root)
  const idx = createTokenIndex()
  cleanup.push(() => { style.remove(); root.remove(); idx.destroy() })
  return { idx, q: (s: string) => root.querySelector(s)! }
}

describe('design tokens: which variable the code used', () => {
  it('reads the token a rule wrote', () => {
    const { idx, q } = page(':root{--accent:#e11d48} .btn{background-color:var(--accent)}', '<button class="btn">Go</button>')
    expect(idx.lookup(q('.btn'), 'background-color')).toBe('accent')
  })

  it('a hard-coded value is not a token, even if a token has the same value', () => {
    const { idx, q } = page(':root{--white:#fff} .btn{color:#fff}', '<button class="btn">Go</button>')
    expect(idx.lookup(q('.btn'), 'color')).toBe(null)
  })

  it('two tokens with the same value: reports the one the code used', () => {
    const { idx, q } = page(':root{--ink:#18181b;--neutral-900:#18181b} .t{color:var(--ink)}', '<p class="t">Hi</p>')
    expect(idx.lookup(q('.t'), 'color')).toBe('ink')
  })

  it('unusual names work: it is about where the variable is used, not its name', () => {
    const { idx, q } = page(':root{--corner-soft:16px} .card{border-radius:var(--corner-soft)}', '<div class="card"></div>')
    expect(idx.lookup(q('.card'), 'border-top-left-radius')).toBe('corner-soft')
  })

  it('reads tokens inside shorthands (margin: var(--a) 0 var(--b))', () => {
    const { idx, q } = page(':root{--s6:24px;--s4:16px} .h{margin:var(--s6) 0 var(--s4)}', '<h1 class="h">Hi</h1>')
    expect(idx.lookup(q('.h'), 'margin-top')).toBe('s6')
    expect(idx.lookup(q('.h'), 'margin-bottom')).toBe('s4')
    expect(idx.lookup(q('.h'), 'margin-left')).toBe(null)
  })

  it('the winning rule decides: more specific selector beats a later, weaker one', () => {
    const { idx, q } = page(':root{--a:red;--b:blue} .x.y{color:var(--a)} .y{color:var(--b)}', '<p class="x y">Hi</p>')
    expect(idx.lookup(q('p'), 'color')).toBe('a')
  })

  it('same specificity: the later rule wins', () => {
    const { idx, q } = page(':root{--a:red;--b:blue} .x{color:var(--a)} .x{color:var(--b)}', '<p class="x">Hi</p>')
    expect(idx.lookup(q('p'), 'color')).toBe('b')
  })

  it('inherited properties come from the parent that set them', () => {
    const { idx, q } = page(':root{--ink:#111} .wrap{color:var(--ink)}', '<div class="wrap"><h1>Hi</h1></div>')
    expect(idx.lookup(q('h1'), 'color')).toBe('ink')
  })

  it('non-inherited properties do not come from the parent', () => {
    const { idx, q } = page(':root{--s:8px} .wrap{padding-top:var(--s)}', '<div class="wrap"><h1>Hi</h1></div>')
    expect(idx.lookup(q('h1'), 'padding-top')).toBe(null)
  })

  it('maths around a token (Tailwind v4 spacing) is not shown as a token', () => {
    const { idx, q } = page(':root{--spacing:4px} .p-4{padding-top:calc(var(--spacing) * 4)}', '<div class="p-4"></div>')
    expect(idx.lookup(q('div'), 'padding-top')).toBe(null)
  })

  it('handles Tailwind-style escaped class names', () => {
    const { idx, q } = page(':root{--brand:#4f46e5} .bg-brand\\/90{background-color:var(--brand)}', '<div class="bg-brand/90"></div>')
    expect(idx.lookup(q('div'), 'background-color')).toBe('brand')
  })

  // jsdom doesn't understand @layer; checked in a real browser instead.
  it.skipIf(typeof CSSLayerBlockRule === 'undefined')('cascade layers: unlayered styles beat layered ones', () => {
    const { idx, q } = page(':root{--a:red;--b:blue} @layer utilities{.x.x{color:var(--a)}} .x{color:var(--b)}', '<p class="x">Hi</p>')
    expect(idx.lookup(q('p'), 'color')).toBe('b')
  })

  it('a stylesheet added later is picked up', () => {
    const { idx, q } = page('', '<p class="late">Hi</p>')
    expect(idx.lookup(q('p'), 'color')).toBe(null)
    const s = document.createElement('style'); s.textContent = ':root{--ink:#111} .late{color:var(--ink)}'; document.head.append(s)
    cleanup.push(() => s.remove())
    return new Promise<void>((done) => setTimeout(() => { expect(idx.lookup(q('p'), 'color')).toBe('ink'); done() }, 0))
  })

  // Tailwind sites: show the class the developer typed instead of the token.
  const TW = '*,::before{--tw-shadow:0 0 #0000}'
  it('Tailwind site: shows the class, not the token behind it', () => {
    const { idx, q } = page(TW + ' :root{--font-weight-bold:700} .font-bold{font-weight:var(--font-weight-bold)}', '<h1 class="mt-6 font-bold">Hi</h1>')
    expect(idx.lookup(q('h1'), 'font-weight')).toBe('font-bold')
  })

  it('Tailwind site: spacing gets its class even though the value is maths', () => {
    const { idx, q } = page(TW + ' :root{--spacing:4px} .mt-6{margin-top:calc(var(--spacing) * 6)}', '<h1 class="mt-6">Hi</h1>')
    expect(idx.lookup(q('h1'), 'margin-top')).toBe('mt-6')
  })

  it('Tailwind site: the class that wins at this width, with escapes undone', () => {
    const { idx, q } = page(TW + ' .text-5xl{font-size:48px} @media (min-width: 1px){.md\\:text-6xl{font-size:60px}}', '<h1 class="text-5xl md:text-6xl">Hi</h1>')
    expect(idx.lookup(q('h1'), 'font-size')).toBe('md:text-6xl')
  })

  it('Tailwind site: inherited colour names the class on the parent', () => {
    const { idx, q } = page(TW + ' .text-ink{color:#18181b}', '<div class="text-ink"><h1>Hi</h1></div>')
    expect(idx.lookup(q('h1'), 'color')).toBe('text-ink')
  })

  it('Tailwind site: a component rule (not one utility class) falls back to its token', () => {
    const { idx, q } = page(TW + ' :root{--ink:#111} .card .title{color:var(--ink)}', '<div class="card"><h1 class="title">Hi</h1></div>')
    expect(idx.lookup(q('h1'), 'color')).toBe('ink')
  })

  it('not a Tailwind site: class names are never shown', () => {
    const { idx, q } = page('.font-bold{font-weight:700}', '<h1 class="font-bold">Hi</h1>')
    expect(idx.lookup(q('h1'), 'font-weight')).toBe(null)
  })

  it('Tailwind site: off-scale values show the class as written (p-[13px], text-[#1a1a1d])', () => {
    const { idx, q } = page(TW + ' .mt-\\[13px\\]{margin-top:13px} .text-\\[\\#1a1a1d\\]{color:#1a1a1d}', '<p class="mt-[13px] text-[#1a1a1d]">Hi</p>')
    expect(idx.lookup(q('p'), 'margin-top')).toBe('mt-[13px]')
    expect(idx.lookup(q('p'), 'color')).toBe('text-[#1a1a1d]')
  })
})

