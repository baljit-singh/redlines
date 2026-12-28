// Shared by all five pages: copy buttons, key names, and driving the real redlines from code.
const PROMPT = 'Install redlines-kit as a dev dependency and set it up by following the README in node_modules/redlines-kit. Then start the site and check that the redlines button shows up on the page. When it works, tell me in one or two lines how to inspect styles and measure spacing.'
const COPY = { install: 'npm install -D redlines-kit', prompt: PROMPT }

document.querySelectorAll('[data-copy]').forEach((b) => {
  let t
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(COPY[b.dataset.copy]) } catch { return }
    b.classList.add('copied')
    clearTimeout(t)
    t = setTimeout(() => b.classList.remove('copied'), 1600)
  })
})

const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
if (!isMac) document.querySelectorAll('[data-alt]').forEach((e) => (e.textContent = 'Alt'))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const RL = {
  key(code, type = 'keydown', altKey = true) {
    window.dispatchEvent(new KeyboardEvent(type, { code, altKey, bubbles: true, cancelable: true }))
  },
  at(x, y) {
    const el = document.elementFromPoint(x, y) || document.body
    el.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true, composed: true, pointerType: 'mouse' }))
  },
  point(el) {
    const r = el.getBoundingClientRect()
    RL.at(r.left + r.width / 2, r.top + r.height / 2)
  },
  /** Start the real tool, switched on. panel: show the Styles panel at the start. */
  start({ panel }) {
    try {
      const saved = JSON.parse(localStorage.getItem('redlines') || '{}')
      localStorage.setItem('redlines', JSON.stringify({ ...saved, panel }))
    } catch {}
    window.initInspector({ force: true })
    RL.key('KeyR')
  },
  get shadow() { return document.querySelector('redlines-root').shadowRoot },
}
