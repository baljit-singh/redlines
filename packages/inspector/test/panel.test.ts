import { describe, expect, it } from 'vitest'
import { readProperties, sidesText, toHex } from '../src/format'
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

describe('sidesText — padding/margin shorthand', () => {
  it('writes the shortest form, like CSS', () => {
    expect(sidesText([16, 16, 16, 16])).toBe('16')
    expect(sidesText([24, 32, 24, 32])).toBe('24 32')
    expect(sidesText([8, 4, 0, 4])).toBe('8 4 0 4')
    expect(sidesText([23.6, 32, 23.6, 32])).toBe('24 32')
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
  it('docks to the bottom-left corner when neither fits (e.g. a full-height section)', () => {
    expect(placePanel(R(0, 0, 1440, 900), panel, vp)).toEqual({ x: 20, y: 900 - 124 - 200, docked: true })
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
    const g = readProperties(el, fakeStyle({ display: 'grid' }), R(0, 0, 340.6, 100.4))
    expect(g[0].rows).toEqual([{ label: 'Element', value: 'div (Container)' }])
  })

  it('describes common elements in plain words, and leaves rare ones as they are', () => {
    const el = (tag: string) => readProperties(document.createElement(tag), fakeStyle({}), R(0, 0, 1, 1))[0].rows[0].value
    expect(el('h3')).toBe('h3 (Heading 3)')
    expect(el('p')).toBe('p (Paragraph)')
    expect(el('a')).toBe('a (Link)')
    expect(el('figcaption')).toBe('figcaption')
  })

  it('hides values that mean "nothing" (opacity 1, no padding, no border…)', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({}), R(0, 0, 10, 10)))
    for (const label of ['Opacity', 'Padding', 'Margin', 'Border', 'Radius', 'Shadow', 'Background', 'Gap']) expect(r[label]).toBeUndefined()
  })

  it('shows typography for text, with only the first font and hex colour', () => {
    const p = document.createElement('p'); p.textContent = 'Hello'
    const r = rows(readProperties(p, fakeStyle({ 'font-family': '"Inter", system-ui, sans-serif', 'font-size': '18px', 'font-weight': '500', 'line-height': '27px', color: 'rgb(85, 85, 85)' }), R(0, 0, 10, 10)))
    expect(r).toMatchObject({ Font: 'Inter', Size: '18', Weight: '500', 'Line height': '27', Color: '#555555' })
    expect(r['Letter spacing']).toBeUndefined()
  })

  it('shows spacing and appearance when set', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({
      'padding-top': '24px', 'padding-right': '32px', 'padding-bottom': '24px', 'padding-left': '32px',
      'background-color': 'rgb(255, 255, 255)', 'border-top-left-radius': '12px', 'border-top-right-radius': '12px', 'border-bottom-right-radius': '12px', 'border-bottom-left-radius': '12px',
      'border-top-width': '1px', 'border-top-style': 'solid', 'border-top-color': 'rgb(229, 229, 229)', opacity: '0.8',
    }), R(0, 0, 10, 10)))
    expect(r).toMatchObject({ Background: '#FFFFFF', Radius: '12', Border: '1 solid #E5E5E5', Opacity: '80%' })
  })

  it('padding and margin as horizontal (left, right) and vertical (top, bottom), like Figma', () => {
    const el = document.createElement('div')
    const sidesOf = (values: Record<string, string>) => Object.fromEntries(readProperties(el, fakeStyle(values), R(0, 0, 10, 10)).flatMap((g) => g.rows).map((r) => [r.label, r.sides]))
    // card: 24 top/bottom, 32 left/right
    expect(sidesOf({ 'padding-top': '24px', 'padding-right': '32px', 'padding-bottom': '24px', 'padding-left': '32px' }).Padding).toEqual({ h: '32', v: '24' })
    // title: 8 at the bottom only
    expect(sidesOf({ 'margin-bottom': '8px' }).Margin).toEqual({ h: '0', v: '0, 8' })
    // left 4, right 12, top 12, bottom 16
    expect(sidesOf({ 'padding-top': '12px', 'padding-right': '12px', 'padding-bottom': '16px', 'padding-left': '4px' }).Padding).toEqual({ h: '4, 12', v: '12, 16' })
  })

  it('drops invisible shadow layers (Tailwind adds several)', () => {
    const el = document.createElement('div')
    const shadow = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px, rgba(0, 0, 0, 0.1) 0px 1px 2px -1px'
    expect(rows(readProperties(el, fakeStyle({ 'box-shadow': shadow }), R(0, 0, 10, 10))).Shadow).toBe('#0000001A 0px 1px 3px 0px, #0000001A 0px 1px 2px -1px')
    const none = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'
    expect(rows(readProperties(el, fakeStyle({ 'box-shadow': none }), R(0, 0, 10, 10))).Shadow).toBeUndefined()
  })

  it('shows flex/grid layout details', () => {
    const el = document.createElement('div')
    const r = rows(readProperties(el, fakeStyle({ display: 'flex', 'flex-direction': 'column', 'row-gap': '16px', 'column-gap': '16px', 'align-items': 'center' }), R(0, 0, 10, 10)))
    expect(r).toMatchObject({ Direction: 'column', Gap: '16', Align: 'center' })
    expect(r.Justify).toBeUndefined()
  })
})

import { createPanel } from '../src/panel'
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

describe('createPanel — padding and margin icons', () => {
  it('padding uses "lines inside" icons, margin uses "lines outside" icons', () => {
    const host = document.createElement('div'); document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const panel = createPanel(shadow, createStore({ ...initialState(), active: true }))
    const el = document.createElement('div')
    el.style.padding = '24px 32px'
    el.style.margin = '0 0 8px 0'
    document.body.append(el)
    panel.update(el, R(0, 0, 100, 50), true)
    const icons = (label: string) => [...shadow.querySelectorAll('.row')].find((r) => r.textContent!.startsWith(label))!.querySelectorAll('svg')
    expect([...icons('Padding')].map((i) => i.getAttribute('aria-label'))).toEqual(['Inside left, right', 'Inside top, bottom'])
    expect([...icons('Margin')].map((i) => i.getAttribute('aria-label'))).toEqual(['Outside left, right', 'Outside top, bottom'])
    panel.destroy(); el.remove(); host.remove()
  })
})
