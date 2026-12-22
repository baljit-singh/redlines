import { describe, expect, it } from 'vitest'
import { createRoot, LAYER } from '../src/root'
import { createStore, initialState } from '../src/state'

it('is marked so Agentation treats us as a tool, not as part of the page', () => {
  const root = createRoot()
  expect(root.host.hasAttribute('data-feedback-toolbar')).toBe(true)
  root.destroy()
})

describe('createRoot', () => {
  it('lives outside <body>, so site rules like "body > *:last-child" never change', () => {
    const last = document.createElement('footer'); document.body.appendChild(last)
    const root = createRoot()
    expect(document.body.lastElementChild).toBe(last)
    expect(root.host.parentElement).toBe(document.documentElement)
    root.destroy(); last.remove()
  })

  it('adds exactly one element with a sealed box (shadow root)', () => {
    const before = document.documentElement.children.length
    const root = createRoot()
    expect(document.documentElement.children.length).toBe(before + 1)
    expect(root.host.shadowRoot).toBe(root.shadow)
    root.destroy()
  })

  it('destroy() removes everything it added', () => {
    const before = document.documentElement.children.length
    const root = createRoot()
    root.destroy()
    expect(document.documentElement.children.length).toBe(before)
  })
})

describe('layers', () => {
  it('shares the page layers with Agentation while it is there, and goes back on top when it is gone', () => {
    const root = createRoot()
    const agentation = document.createElement('agentation-toolbar'); document.body.append(agentation)
    root.layerFor(document.body)
    expect(root.host.style.display).toBe('contents')
    agentation.remove(); root.layerFor(document.body)
    expect(root.host.style.display).toBe('block')
    root.destroy()
  })
  it('outlines behind the markers (99998); panel and button in front of them, behind the toolbar (100000)', () => {
    expect(LAYER.outlines).toBeLessThan(99994)
    expect(LAYER.panels).toBeGreaterThan(99998)
    expect(LAYER.panels).toBeLessThan(100000)
  })
})

describe('createStore', () => {
  it('updates state and tells subscribers', () => {
    const store = createStore(initialState())
    const seen: boolean[] = []
    store.subscribe((s) => seen.push(s.active))
    store.set({ active: true })
    expect(store.get().active).toBe(true)
    expect(seen).toEqual([true])
  })
})
