import { describe, expect, it } from 'vitest'
import { createRoot } from '../src/root'
import { createStore, initialState } from '../src/state'
import { createToggle } from '../src/toggle'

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

describe('createToggle', () => {
  it('clicking the button turns the inspector on and off', () => {
    const root = createRoot()
    const store = createStore(initialState())
    createToggle(root.shadow, store)
    const button = root.shadow.querySelector('button')!
    button.click()
    expect(store.get().active).toBe(true)
    button.click()
    expect(store.get().active).toBe(false)
    root.destroy()
  })
})
