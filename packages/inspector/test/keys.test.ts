import { describe, expect, it } from 'vitest'
import { deepActiveElement, isTypingTarget, keyAction, type KeyInput } from '../src/keys'
import { initialState } from '../src/state'

const base = initialState()
const on = { ...base, active: true }
const el = document.createElement('div')
const input = document.createElement('input')

const kd = (code: string, extra: Partial<KeyInput> = {}): KeyInput => ({ code, altKey: false, type: 'keydown', target: document.body, ...extra })
const ku = (code: string, extra: Partial<KeyInput> = {}): KeyInput => ({ ...kd(code, extra), type: 'keyup' })

describe('keyAction', () => {
  it('Option + R toggles, and is consumed', () => {
    expect(keyAction(kd('KeyR', { altKey: true }), base)).toEqual({ action: 'toggle', consume: true })
  })

  it('Option + P does nothing while the inspector is off (it passes through)', () => {
    expect(keyAction(kd('KeyP', { altKey: true }), base)).toEqual({ action: null, consume: false })
  })

  it('Option + P pins while the inspector is on, and is consumed (so Agentation never sees it)', () => {
    expect(keyAction(kd('KeyP', { altKey: true }), on)).toEqual({ action: 'pin', consume: true })
  })

  it('Option + S toggles styles only while the inspector is on, and is consumed', () => {
    expect(keyAction(kd('KeyS', { altKey: true }), base)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('KeyS', { altKey: true }), on)).toEqual({ action: 'styles', consume: true })
  })

  it('plain P and S are left alone (they belong to Agentation)', () => {
    expect(keyAction(kd('KeyP'), on)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('KeyS'), on)).toEqual({ action: null, consume: false })
  })

  it('keys are ignored while typing in an input', () => {
    expect(keyAction(kd('KeyP', { altKey: true, target: input }), on)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('BracketLeft', { target: input }), on)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('Escape', { target: input }), { ...on, pinned: el })).toEqual({ action: null, consume: false })
    expect(keyAction(kd('KeyR', { altKey: true, target: input }), base)).toEqual({ action: null, consume: false })
  })

  it('letting go of Option or Shift counts even in an input (it may have gone down outside it)', () => {
    expect(keyAction(ku('AltLeft', { target: input }), on)).toEqual({ action: 'altUp', consume: false })
    expect(keyAction(ku('ShiftLeft', { target: input }), on)).toEqual({ action: 'shiftUp', consume: false })
    expect(keyAction(kd('ShiftLeft', { target: input }), on)).toEqual({ action: null, consume: false })
  })

  it("Cmd and Ctrl combinations stay the browser's (Cmd + [ goes back)", () => {
    for (const held of [{ metaKey: true }, { ctrlKey: true }]) {
      expect(keyAction(kd('BracketLeft', held), on)).toEqual({ action: null, consume: false })
      expect(keyAction(kd('KeyR', { altKey: true, ...held }), on)).toEqual({ action: null, consume: false })
    }
  })

  it('Esc is never ours, even with something pinned (unpin is Option + P)', () => {
    expect(keyAction(kd('Escape'), on)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('Escape'), { ...on, pinned: el })).toEqual({ action: null, consume: false })
  })

  it('Option down/up is tracked but never consumed', () => {
    expect(keyAction(kd('AltLeft', { altKey: true }), on)).toEqual({ action: 'altDown', consume: false })
    expect(keyAction(ku('AltLeft'), on)).toEqual({ action: 'altUp', consume: false })
    expect(keyAction(kd('AltRight', { altKey: true }), on)).toEqual({ action: 'altDown', consume: false })
  })

  it('Option + arrows and Option + [ ] do nothing (page keeps its normal behaviour)', () => {
    expect(keyAction(kd('ArrowLeft', { altKey: true }), on)).toEqual({ action: null, consume: false })
    expect(keyAction(kd('BracketLeft', { altKey: true }), on)).toEqual({ action: null, consume: false })
  })

  it('Shift is noticed (for Option + Shift) but never blocked', () => {
    expect(keyAction(kd('ShiftLeft'), on)).toEqual({ action: 'shiftDown', consume: false })
    expect(keyAction({ ...kd('ShiftRight'), type: 'keyup' }, on)).toEqual({ action: 'shiftUp', consume: false })
  })

  it('[ and ] step to parent and child', () => {
    expect(keyAction(kd('BracketLeft'), on)).toEqual({ action: 'parent', consume: true })
    expect(keyAction(kd('BracketRight'), on)).toEqual({ action: 'child', consume: true })
  })

  it('matches the physical key, not the typed character', () => {
    // On a Mac, Option + R types "®" — only event.code is used, so this still toggles.
    expect(keyAction({ ...kd('KeyR', { altKey: true }), key: '®' } as KeyInput, base).action).toBe('toggle')
  })

  it('shortcuts can be changed', () => {
    expect(keyAction(kd('KeyM', { altKey: true }), on, { pin: 'KeyM' }).action).toBe('pin')
    expect(keyAction(kd('KeyP', { altKey: true }), on, { pin: 'KeyM' }).action).toBe(null)
  })
})

describe('isTypingTarget', () => {
  it('recognises inputs, textareas, selects and editable text', () => {
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', 'true')
    document.body.appendChild(editable)
    expect(isTypingTarget(input)).toBe(true)
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true)
    expect(isTypingTarget(document.createElement('select'))).toBe(true)
    expect(isTypingTarget(editable)).toBe(true)
    expect(isTypingTarget(el)).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
    editable.remove()
  })
})

describe('deepActiveElement — finds the focused box even inside another tool', () => {
  it('looks inside shadow roots (Agentation keeps its comment box in one)', () => {
    const host = document.createElement('agentation-toolbar'); document.body.append(host)
    const textarea = document.createElement('textarea')
    host.attachShadow({ mode: 'open' }).append(textarea)
    textarea.focus()
    expect(document.activeElement).toBe(host) // the browser only reports the outer element…
    expect(deepActiveElement()).toBe(textarea) // …we look inside
    expect(isTypingTarget(deepActiveElement())).toBe(true)
    host.remove()
  })
})

describe("Agentation's comment box", () => {
  it('counts as open while its popup exists, on the page or inside its Shadow DOM', async () => {
    const { commentBoxOpen } = await import('../src/keys')
    expect(commentBoxOpen()).toBe(false)
    const host = document.createElement('agentation-toolbar')
    const root = host.attachShadow({ mode: 'open' })
    document.body.append(host)
    const popup = document.createElement('div')
    popup.setAttribute('data-annotation-popup', 'true')
    root.append(popup)
    expect(commentBoxOpen()).toBe(true)
    popup.remove()
    expect(commentBoxOpen()).toBe(false)
    host.remove()
  })
})
