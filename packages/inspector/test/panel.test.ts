import { describe, expect, it } from 'vitest'
import { readProperties, resolveFont, sidesText, toHex } from '../src/format'
import { placePanel } from '../src/placement'

const R = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom })
const vp = { w: 1440, h: 900 }
const panel = { w: 240, h: 200 }

describe('toHex', () => {
  it('turns browser colours into hex', () => {
    expect(toHex('rgb(17, 17, 17)')).toBe('#111111')
    expect(toHex('rgb(255, 0, 0)')).toBe('#FF0000')
    expect(toHex('rgba(255, 0, 0, 0.5)')).toBe('#FF000080')
    expect(toHex('rgb(255 0 0 / 50%)')).toBe('#FF000080')
  })
})

describe('resolveFont — the font you actually see', () => {
  const installed = new Set(['Inter', 'Arial', 'Helvetica Neue'])
  const has = (name: string) => installed.has(name)

  it('turns the system-font keyword into the real name for the computer', () => {
    const stack = '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    expect(resolveFont(stack, has, 'mac')).toBe('SF Pro (system)')
    expect(resolveFont(stack, has, 'windows')).toBe('Segoe UI (system)')
    expect(resolveFont('system-ui, sans-serif', has, 'other')).toBe('System font')
  })

  it('skips fonts that are not installed or loaded', () => {
    expect(resolveFont('"Brand Font", Arial, sans-serif', has, 'mac')).toBe('Arial')
    expect(resolveFont('"Segoe UI", Roboto, "Helvetica Neue", Arial', has, 'mac')).toBe('Helvetica Neue')
  })

  it('shows a loaded web font by name', () => {
    expect(resolveFont('"Inter", system-ui, sans-serif', has, 'mac')).toBe('Inter')
  })

  it('names the browser default when only a generic family is left', () => {
    expect(resolveFont('"Brand Font", sans-serif', has, 'mac')).toBe('Default sans-serif')
    expect(resolveFont('Georgia, serif', has, 'mac')).toBe('Default serif')
    expect(resolveFont('"Brand Mono", monospace', has, 'mac')).toBe('Default monospace')
  })

  it('falls back to the first name if nothing can be confirmed', () => {
    expect(resolveFont('"Brand Font", "Other Font"', has, 'mac')).toBe('Brand Font')
  })
})

describe('sidesText — padding/margin shorthand', () => {
  it('writes the shortest form, like CSS', () => {
    expect(sidesText([16, 16, 16, 16])).toBe('16')
    expect(sidesText([24, 32, 24, 32])).toBe('24 32')
    expect(sidesText([8, 4, 0, 4])).toBe('8 4 0 4')
    expect(sidesText([23.6, 32, 23.6, 32])).toBe('24 32')
  })

  it('shows the browser\'s stand-in for CSS infinity as "infinity", real big values as they are', () => {
    expect(sidesText([16777200, 16777200, 16777200, 16777200])).toBe('infinity')
    expect(sidesText([999, 999, 999, 999])).toBe('999')
  })
})

describe('placePanel — where the panel goes', () => {
  it('below the element, lined up with its left edge', () => {
    expect(placePanel(R(100, 100, 400, 150), panel, vp)).toEqual({ x: 100, y: 158, docked: false })
  })
  it('flips above when there is no room below', () => {
    expect(placePanel(R(100, 800, 400, 850), panel, vp)).toEqual({ x: 100, y: 592, docked: false })
  })
  it('shifts left to stay on screen', () => {
    expect(placePanel(R(1300, 100, 1400, 150), panel, vp).x).toBe(1192)
  })
  it('goes to the right of a tall element when there is no room above or below', () => {
    expect(placePanel(R(100, 50, 400, 850), panel, vp)).toEqual({ x: 408, y: 50, docked: false })
  })
  it('goes to the left when the right is full too', () => {
    expect(placePanel(R(600, 50, 1300, 850), panel, vp)).toEqual({ x: 352, y: 50, docked: false })
  })
  it('never covers a small element: picks a corner away from it', () => {
    // tall-ish element at the bottom-left, where the panel used to dock
    const p = placePanel(R(30, 50, 1300, 850), { w: 240, h: 700 }, vp)
    expect(p.docked).toBe(true)
    expect(p.x).toBeGreaterThan(20) // not the bottom-left corner
  })
  it('docks to the bottom-left corner when the element fills the screen', () => {
    expect(placePanel(R(0, 0, 1440, 900), panel, vp)).toEqual({ x: 20, y: 900 - 20 - 200, docked: true })
  })
})

// A pretend computed style: only the values we set, everything else "browser default".
const fakeStyle = (values: Record<string, string>) => {
  const defaults: Record<string, string> = {
    display: 'block', 'font-family': 'Times', 'font-size': '16px', 'font-weight': '400', 'line-height': 'normal',
    'letter-spacing': 'normal', color: 'rgb(0, 0, 0)', 'background-color': 'rgba(0, 0, 0, 0)', opacity: '1',
    'border-top-width': '0px', 'border-right-width': '0px', 'border-bottom-width': '0px', 'border-left-width': '0px',
    'border-top-style': 'none', 'border-top-color': 'rgb(0, 0, 0)', 'border-top-left-radius': '0px', 'border-top-right-radius': '0px',
    'border-bottom-right-radius': '0px', 'border-bottom-left-radius': '0px', 'box-shadow': 'none',
    'padding-top': '0px', 'padding-right': '0px', 'padding-bottom': '0px', 'padding-left': '0px',
    'margin-top': '0px', 'margin-right': '0px', 'margin-bottom': '0px', 'margin-left': '0px',
    'flex-direction': 'row', 'row-gap': 'normal', 'column-gap': 'normal', 'align-items': 'normal', 'justify-content': 'normal',
  }
  const all = { ...defaults, ...values }
  return { getPropertyValue: (p: string) => all[p] ?? '' } as unknown as CSSStyleDeclaration
}
const rows = (groups: ReturnType<typeof readProperties>) => Object.fromEntries(groups.flatMap((g) => g.rows.map((r) => [r.label, r.value])))

describe('readProperties — what the panel lists', () => {
  it('starts with the element only (size is in the blue label, not the panel)', () => {
    const el = document.createElement('div'); el.className = 'card shadow'
    const g = readProperties(el, fakeStyle({ display: 'grid' }))
    expect(g[0].rows).toEqual([{ label: 'Element', value: 'div', note: 'Container' }])
  })

  it('describes common elements in plain words, and leaves rare ones as they are', () => {
    const el = (tag: string) => readProperties(document.createElement(tag), fakeStyle({}))[0].rows[0]
    expect(el('h3')).toMatchObject({ value: 'h3', note: 'Heading 3' })
    expect(el('p')).toMatchObject({ value: 'p', note: 'Paragraph' })
    expect(el('a')).toMatchObject({ value: 'a', note: 'Link' })
    expect(el('figcaption').note).toBeUndefined()
  })

  it('hides values that mean "nothing" (opacity 1, no border…), but always lists margin and padding', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({})))
    for (const label of ['Opacity', 'Border', 'Radius', 'Shadow', 'Background', 'Gap']) expect(r[label]).toBeUndefined()
    expect(r).toMatchObject({ Margin: '0', Padding: '0' })
  })

  it('shows typography for text, with only the first font and hex colour', () => {
    const p = document.createElement('p'); p.textContent = 'Hello'
    const r = rows(readProperties(p, fakeStyle({ 'font-family': '"Inter", system-ui, sans-serif', 'font-size': '18px', 'font-weight': '500', 'line-height': '27px', color: 'rgb(85, 85, 85)' })))
    expect(r).toMatchObject({ Font: 'Inter', Weight: '500', Size: '18', Color: '#555555' })
    expect(r['Line height']).toBeUndefined() // left out on purpose: font size only
    expect(r['Letter spacing']).toBeUndefined()
  })

  it('shows spacing and appearance when set', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({
      'padding-top': '24px', 'padding-right': '32px', 'padding-bottom': '24px', 'padding-left': '32px',
      'background-color': 'rgb(255, 255, 255)', 'border-top-left-radius': '12px', 'border-top-right-radius': '12px', 'border-bottom-right-radius': '12px', 'border-bottom-left-radius': '12px',
      'border-top-width': '1px', 'border-top-style': 'solid', 'border-top-color': 'rgb(229, 229, 229)', opacity: '0.8',
    })))
    expect(r).toMatchObject({ Background: '#FFFFFF', Radius: '12', Border: '1 solid #E5E5E5', Opacity: '80%' })
  })

  it('margin and padding: "0" when every side is 0, otherwise all four sides (top, right, bottom, left)', () => {
    const el = document.createElement('div')
    const of = (values: Record<string, string>) => Object.fromEntries(readProperties(el, fakeStyle(values)).flatMap((g) => g.rows).map((r) => [r.label, r]))
    expect(of({}).Margin).toEqual({ label: 'Margin', value: '0' })
    expect(of({ 'margin-bottom': '6px' }).Margin).toEqual({ label: 'Margin', value: '0 0 6 0', sides: [0, 0, 6, 0] })
    expect(of({ 'padding-top': '24px', 'padding-right': '32px', 'padding-bottom': '24px', 'padding-left': '32px' }).Padding.sides).toEqual([24, 32, 24, 32])
  })

  it('orders everything by how often it is off vs Figma: spacing, typography, appearance (no layout section)', () => {
    const p = document.createElement('p'); p.textContent = 'Hi'
    const g = readProperties(p, fakeStyle({
      display: 'flex', 'row-gap': '16px', 'column-gap': '16px', 'align-items': 'center', 'letter-spacing': '0.5px',
      'background-color': 'rgb(255, 255, 255)', 'border-top-width': '1px', 'border-top-style': 'solid',
      'border-top-left-radius': '8px', 'border-top-right-radius': '8px', 'border-bottom-right-radius': '8px', 'border-bottom-left-radius': '8px',
    }))
    expect(g.map((x) => x.title)).toEqual(['', 'Typography', 'Spacing', 'Appearance'])
    const labels = (t: string) => g.find((x) => x.title === t)!.rows.map((r) => r.label)
    expect(labels('Spacing')).toEqual(['Padding', 'Margin', 'Gap'])
    expect(labels('Typography')).toEqual(['Font', 'Size', 'Weight', 'Color', 'Letter spacing'])
    expect(labels('Appearance')).toEqual(['Background', 'Radius', 'Border'])
  })

  it('shows a radius the way it was written: pixels as a number, percentages with %', () => {
    const el = document.createElement('div')
    const radius = (...c: string[]) => rows(readProperties(el, fakeStyle(Object.fromEntries(['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((k, i) => [`border-${k}-radius`, c[i]]))))).Radius
    expect(radius('50%', '50%', '50%', '50%')).toBe('50%')
    expect(radius('32px', '32px', '32px', '32px')).toBe('32')
    expect(radius('50%', '50%', '0px', '0px')).toBe('50% 50% 0 0')
    expect(radius('0%', '0%', '0%', '0%')).toBeUndefined()
  })

  it('lists the background blur only when there is one, as just its number', () => {
    const el = document.createElement('div')
    const read = (v: string, name?: string) => readProperties(el, fakeStyle({ 'backdrop-filter': v }), () => name ?? null).flatMap((g) => g.rows).find((r) => r.label === 'Background blur')
    for (const none of ['none', 'blur(0px)', 'saturate(1.8)', 'url("#blur")']) expect(read(none)).toBeUndefined()
    expect(read('blur(12px)')).toEqual({ label: 'Background blur', value: '12' })
    expect(read('url("#lens0") blur(2.5px) saturate(1.8)')?.value).toBe('2.5')
    expect(read('blur(12px)', 'backdrop-blur-md')).toEqual({ label: 'Background blur', value: '12', token: 'backdrop-blur-md' })
    expect(read('blur(12px) saturate(1.5)', 'backdrop-saturate-150')?.token).toBeUndefined() // that class isn't the blur
    expect(read('blur(12px) saturate(1.5)', 'glass')?.token).toBe('glass')
  })

  it('drops invisible shadow layers (Tailwind adds several)', () => {
    const el = document.createElement('div')
    const shadow = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px, rgba(0, 0, 0, 0.1) 0px 1px 2px -1px'
    expect(rows(readProperties(el, fakeStyle({ 'box-shadow': shadow }))).Shadow).toBe('#0000001A 0px 1px 3px 0px, #0000001A 0px 1px 2px -1px')
    const none = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'
    expect(rows(readProperties(el, fakeStyle({ 'box-shadow': none }))).Shadow).toBeUndefined()
  })

  it('shows Gap for flex/grid, but no direction or alignment rows', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({ display: 'flex', 'flex-direction': 'column', 'row-gap': '16px', 'column-gap': '16px', 'align-items': 'center' })))
    expect(r.Gap).toBe('16')
    expect(r.Direction).toBeUndefined()
    expect(r.Align).toBeUndefined()
    expect(r.Justify).toBeUndefined()
  })
})

import { axesCell, createPanel } from '../src/panel'
import { createStore, initialState } from '../src/state'

describe('createPanel — hiding the panel', () => {
  it('releases the hover freeze when the panel hides under the mouse (e.g. Option pressed)', () => {
    const host = document.createElement('div'); document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const store = createStore({ ...initialState(), active: true, panelHover: true })
    const panel = createPanel(shadow, store)
    panel.update(null, null, false)
    expect(store.get().panelHover).toBe(false)
    panel.destroy(); host.remove()
  })
})

describe('createPanel — the panel itself', () => {
  const setup = () => {
    const host = document.createElement('div'); document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const panel = createPanel(shadow, createStore({ ...initialState(), active: true }))
    return { host, shadow, panel }
  }

  it('heads with the tag, then its plain name', () => {
    const { host, shadow, panel } = setup()
    const h = document.createElement('h3'); h.textContent = 'Card one'; document.body.append(h)
    panel.update(h, R(0, 0, 100, 20), true)
    expect(shadow.querySelector('.tag')!.textContent).toBe('h3')
    expect(shadow.querySelector('.name')!.textContent).toBe('Heading 3')
    panel.destroy(); h.remove(); host.remove()
  })

  it('groups margin/padding by direction and leaves out a direction that is 0; an all-zero row is hidden', () => {
    const { host, shadow, panel } = setup()
    const el = document.createElement('div'); el.style.margin = '0 0 6px 0'; document.body.append(el)
    panel.update(el, R(0, 0, 100, 50), true)
    const cell = (label: string) => [...shadow.querySelectorAll('.row')].find((r) => r.querySelector('.label')!.textContent === label)!
    expect([...cell('Margin').querySelectorAll('.axis')].map((a) => a.textContent)).toEqual(['6']) // bottom only
    expect(cell('Margin').querySelectorAll('path')[1].getAttribute('d')).toMatch(/^M14 13.5/) // box + bottom bar
    expect(cell('Padding')).toBeUndefined()
    panel.destroy(); el.remove(); host.remove()
  })

  it('hides the whole Spacing section when padding and margin are both 0', () => {
    const { host, shadow, panel } = setup()
    const el = document.createElement('span'); el.textContent = 'Hi'; document.body.append(el)
    panel.update(el, R(0, 0, 100, 20), true)
    expect([...shadow.querySelectorAll('.band')].map((b) => b.textContent)).not.toContain('Spacing')
    expect(shadow.querySelectorAll('.band').length).toBe(0) // only Typography left, so no title
    panel.destroy(); el.remove(); host.remove()
  })

  it('two different names in one direction get one line each, under one icon', () => {
    const d = document.createElement('div')
    d.innerHTML = axesCell([24, 0, 16, 0], ['space-6', null, 'space-4', null], 'Padding')
    expect(d.querySelectorAll('.axis svg').length).toBe(1)
    expect([...d.querySelectorAll('.side')].map((x) => x.textContent)).toEqual(['space-6(24)', 'space-4(16)'])
  })

  it('shows both directions when both have space: top & bottom first, then left & right', () => {
    const { host, shadow, panel } = setup()
    const el = document.createElement('div'); el.style.padding = '8px 16px 24px 0'; document.body.append(el)
    panel.update(el, R(0, 0, 100, 50), true)
    const row = [...shadow.querySelectorAll('.row')].find((r) => r.querySelector('.label')!.textContent === 'Padding')!
    expect([...row.querySelectorAll('.axis')].map((a) => a.textContent)).toEqual(['8, 24', '16']) // right only
    panel.destroy(); el.remove(); host.remove()
  })

  it('a shadow with several layers lists every layer in the panel, no hover needed', () => {
    const { host, shadow, panel } = setup()
    const el = document.createElement('div'); el.style.boxShadow = 'rgba(0, 0, 0, 0.1) 0px 1px 3px 0px, rgba(0, 0, 0, 0.1) 0px 1px 2px -1px'; document.body.append(el)
    panel.update(el, R(0, 0, 100, 50), true)
    const table = shadow.querySelector('.layers') as HTMLElement
    expect([...table.querySelectorAll('tr')].map((r) => [...r.children].map((c) => c.textContent).join(' '))).toEqual([
      'X Y Blur Spread Color', '0 1 3 0 #000000 10%', '0 1 2 -1 #000000 10%',
    ])
    panel.destroy(); el.remove(); host.remove()
  })

  it('is read-only: clicking a value copies nothing', () => {
    const { host, shadow, panel } = setup()
    const el = document.createElement('div'); el.style.padding = '8px'; document.body.append(el)
    panel.update(el, R(0, 0, 100, 50), true)
    const v = shadow.querySelector('.row > :last-child') as HTMLElement
    const before = v.textContent
    v.click()
    expect(v.textContent).toBe(before) // no "Copied"
    expect(shadow.querySelector('[data-copy]')).toBe(null)
    panel.destroy(); el.remove(); host.remove()
  })
})

describe('panel rows carry the design token', () => {
  it('adds the token to a row; all sides must share it; zeros never get one', () => {
    const el = document.createElement('div')
    const tok: Record<string, string> = { 'background-color': 'surface', 'padding-top': 'space-6', 'padding-right': 'space-6', 'padding-bottom': 'space-6', 'padding-left': 'space-4', 'margin-top': 'space-1' }
    const g = readProperties(el, fakeStyle({ 'background-color': 'rgb(255, 255, 255)', 'padding-top': '24px', 'padding-right': '24px', 'padding-bottom': '24px', 'padding-left': '16px' }), (p) => tok[p] ?? null)
    const byLabel = Object.fromEntries(g.flatMap((x) => x.rows.map((r) => [r.label, r])))
    expect(byLabel.Background.token).toBe('surface')
    expect(byLabel.Padding.token).toBeUndefined() // sides use different tokens
    expect(byLabel.Margin.token).toBeUndefined() // margin is 0
  })
})

describe('padding and margin names', () => {
  const sidesStyle = (t: number, r: number, b: number, l: number) => fakeStyle({ 'padding-top': `${t}px`, 'padding-right': `${r}px`, 'padding-bottom': `${b}px`, 'padding-left': `${l}px` })
  const padding = (style: CSSStyleDeclaration, names: Record<string, string>) =>
    readProperties(document.createElement('div'), style, (p) => names[p] ?? null).flatMap((g) => g.rows).find((r) => r.label === 'Padding')!

  it('one shared name and value: a single "p-6 (24)"', () => {
    const r = padding(sidesStyle(24, 24, 24, 24), { 'padding-top': 'p-6', 'padding-right': 'p-6', 'padding-bottom': 'p-6', 'padding-left': 'p-6' })
    expect(r).toMatchObject({ value: '24', token: 'p-6' })
    expect(r.sides).toBeUndefined()
  })

  it('names that differ: the numbers, plus the name of each side', () => {
    const r = padding(sidesStyle(24, 32, 24, 32), { 'padding-top': 'py-6', 'padding-bottom': 'py-6', 'padding-right': 'px-8', 'padding-left': 'px-8' })
    expect(r.sides).toEqual([24, 32, 24, 32])
    expect(r.sideNames).toEqual(['py-6', 'px-8', 'py-6', 'px-8'])
  })

  it('a side with no name is null', () => {
    const r = padding(sidesStyle(24, 0, 16, 0), { 'padding-top': 'space-6', 'padding-bottom': 'space-4' })
    expect(r.sideNames).toEqual(['space-6', null, 'space-4', null])
  })
})

describe('colour opacity', () => {
  it('shows "#71717A 80%" instead of the 8-digit hex', async () => {
    const { withOpacity } = await import('../src/format')
    expect(withOpacity('#71717ACC')).toBe('#71717A 80%')
    expect(withOpacity('#0000001A')).toBe('#000000 10%')
    expect(withOpacity('#18181B')).toBe('#18181B')
  })
})

