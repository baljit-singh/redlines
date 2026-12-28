import { describe, expect, it } from 'vitest'
import { listenToKeys } from '../src/listen'
import { createStore, initialState } from '../src/state'

const press = (type: 'keydown' | 'keyup', code: string, altKey = false) =>
  window.dispatchEvent(new KeyboardEvent(type, { code, altKey, bubbles: true, cancelable: true }))

describe('listenToKeys', () => {
  it('Option + R turns the inspector on and off', () => {
    const store = createStore(initialState())
    const stop = listenToKeys(store)
    press('keydown', 'KeyR', true)
    expect(store.get().active).toBe(true)
    press('keydown', 'KeyR', true)
    expect(store.get().active).toBe(false)
    stop()
  })

  it('switching away from the window (Cmd-Tab) releases Option', () => {
    const store = createStore({ ...initialState(), active: true })
    const stop = listenToKeys(store)
    press('keydown', 'AltLeft', true)
    expect(store.get().altHeld).toBe(true)
    window.dispatchEvent(new Event('blur'))
    expect(store.get().altHeld).toBe(false)
    stop()
  })

  it('Option + P is a switch: pins, then unpins from anywhere (the pin never moves)', () => {
    const store = createStore({ ...initialState(), active: true })
    const stop = listenToKeys(store)
    const a = document.createElement('div'), b = document.createElement('div')
    document.body.append(a, b)
    store.set({ hovered: a })
    press('keydown', 'KeyP', true)
    expect(store.get().pinned).toBe(a)
    store.set({ hovered: b })
    press('keydown', 'KeyP', true)
    expect(store.get().pinned).toBe(null) // unpinned, not moved to b
    press('keydown', 'KeyP', true)
    expect(store.get().pinned).toBe(b)
    b.remove() // e.g. hot reload replaced it: the pin is gone, so the next press pins again
    store.set({ hovered: a })
    press('keydown', 'KeyP', true)
    expect(store.get().pinned).toBe(a)
    a.remove()
    stop()
  })

  it('a consumed key is hidden from the website; Esc never is', () => {
    const store = createStore({ ...initialState(), active: true })
    const stop = listenToKeys(store)
    const seen: string[] = []
    const site = (e: KeyboardEvent) => seen.push(e.code)
    document.body.addEventListener('keydown', site)
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', altKey: true, bubbles: true, cancelable: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }))
    expect(seen).toEqual(['Escape'])
    document.body.removeEventListener('keydown', site)
    stop()
  })

  it('remembers Shift while it is held, and forgets it on release or when the window loses focus', () => {
    const store = createStore({ ...initialState(), active: true })
    const stop = listenToKeys(store)
    press('keydown', 'ShiftLeft')
    expect(store.get().shiftHeld).toBe(true)
    press('keyup', 'ShiftLeft')
    expect(store.get().shiftHeld).toBe(false)
    press('keydown', 'ShiftLeft')
    window.dispatchEvent(new Event('blur'))
    expect(store.get().shiftHeld).toBe(false)
    stop()
  })

  it('stop() disconnects the keyboard', () => {
    const store = createStore(initialState())
    listenToKeys(store)()
    press('keydown', 'KeyR', true)
    expect(store.get().active).toBe(false)
  })
})
