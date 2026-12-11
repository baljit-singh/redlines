import { describe, expect, it } from 'vitest'
import { listenToKeys } from '../src/listen'
import { createStore, initialState } from '../src/state'

const press = (type: 'keydown' | 'keyup', code: string, altKey = false) =>
  window.dispatchEvent(new KeyboardEvent(type, { code, altKey, bubbles: true, cancelable: true }))

describe('listenToKeys', () => {
  it('Option + I turns the inspector on and off', () => {
    const store = createStore(initialState())
    const stop = listenToKeys(store)
    press('keydown', 'KeyI', true)
    expect(store.get().active).toBe(true)
    press('keydown', 'KeyI', true)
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

  it('a consumed key is hidden from the website; Esc with nothing pinned is not', () => {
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

  it('hug-text mode resets when Option is released (each measurement starts with the text box)', () => {
    const store = createStore({ ...initialState(), active: true })
    const stop = listenToKeys(store)
    press('keydown', 'AltLeft', true)
    press('keydown', 'BracketLeft', true)
    expect(store.get().hugText).toBe(true)
    press('keydown', 'BracketRight', true)
    expect(store.get().hugText).toBe(false)
    press('keydown', 'BracketLeft', true)
    press('keyup', 'AltLeft')
    expect(store.get().hugText).toBe(false)
    press('keydown', 'AltLeft', true)
    press('keydown', 'BracketLeft', true)
    window.dispatchEvent(new Event('blur'))
    expect(store.get().hugText).toBe(false)
    stop()
  })

  it('stop() disconnects the keyboard', () => {
    const store = createStore(initialState())
    listenToKeys(store)()
    press('keydown', 'KeyI', true)
    expect(store.get().active).toBe(false)
  })
})
