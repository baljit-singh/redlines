// The automated checks. Each one: id (matches the test sheet), what it checks, and the steps.
// `t` is the toolkit from run.mjs (hover, panel rows, size label…). Throw (via t.expect) to fail.
export const CHECKS = [
  // ---------- A. Button and shortcuts ----------
  ['A1', 'Round button tooltip says "redlines ⌥ R"', async (t) => {
    await t.off(); await t.hoverPart('.inspect'); await t.wait(800)
    t.expect(await t.tip(), 'redlines⌥R')
  }],
  ['A2', 'Clicking the round button turns redlines on', async (t) => {
    await t.off(); await t.clickPart('.inspect')
    t.ok(await t.isOn(), 'redlines should be on')
  }],
  ['A3', 'Bar tooltips: Styles ⌥ S, Shortcuts, Close', async (t) => {
    await t.on()
    await t.hoverPart('.styles'); await t.wait(700); t.expect(await t.tip(), 'Styles⌥S')
    await t.hoverPart('.shortcuts'); await t.wait(150); t.expect(await t.tip(), 'Shortcuts')
    await t.hoverPart('.close'); await t.wait(150); t.expect(await t.tip(), 'Close')
  }],
  ['A4', 'Styles button hides/shows the panel and is remembered after a refresh', async (t) => {
    await t.on(); await t.hover('#cards h3'); t.ok(await t.panelShown(), 'panel shown at start')
    await t.clickPart('.styles'); await t.hover('#cards h3'); t.ok(!(await t.panelShown()), 'panel hidden after Styles')
    await t.reload(); await t.on(); await t.hover('#cards h3'); t.ok(!(await t.panelShown()), 'still hidden after refresh')
    await t.clickPart('.styles'); await t.hover('#cards h3'); t.ok(await t.panelShown(), 'shown again')
  }],
  ['A5', '⌥ S toggles the panel while on, does nothing while off', async (t) => {
    await t.on(); await t.key('Alt+KeyS'); await t.hover('#cards h3'); t.ok(!(await t.panelShown()), 'hidden after ⌥ S')
    await t.key('Alt+KeyS'); await t.hover('#cards h3'); t.ok(await t.panelShown(), 'shown after ⌥ S again')
    await t.off(); const before = await t.saved(); await t.key('Alt+KeyS'); t.expect(await t.saved(), before, 'saved choice unchanged while off')
  }],
  ['A6', 'Shortcuts list: 7 rows + version; Esc and outside click close it', async (t) => {
    await t.on(); await t.clickPart('.shortcuts'); t.ok(await t.uiHas('open'), 'list opens')
    t.expect(await t.shortcutRows(), ['redlineson/off⌥R', 'Styleson/off⌥S', 'Spacingtoparenthold⌥', 'Spacingtosiblingshold⌥⇧', 'Pin/unpinelement⌥P', 'Movetoparent[', 'Backtochild]'])
    t.match(await t.versionRow(), /^Versionv\d+\.\d+\.\d+/)
    await t.key('Escape'); t.ok(!(await t.uiHas('open')), 'Esc closes it')
    await t.clickPart('.shortcuts'); await t.page.mouse.click(600, 400); t.ok(!(await t.uiHas('open')), 'outside click closes it')
  }],
  ['A7', 'Close turns redlines off; bar shrinks back', async (t) => {
    await t.on(); await t.clickPart('.close'); await t.wait(400)
    t.ok(!(await t.isOn()), 'off'); t.ok((await t.buttonBox()).width <= 46, 'round again')
  }],
  ['A8', '⌥ R turns on, then off', async (t) => {
    await t.off(); await t.key('Alt+KeyR'); t.ok(await t.isOn(), 'on'); await t.key('Alt+KeyR'); t.ok(!(await t.isOn()), 'off')
  }],
  ['A9', 'Dragging stays 24px from edges; dropping near home snaps back', async (t) => {
    await t.off(); const home = await t.buttonBox()
    await t.drag(home, 2, 2); let b = await t.buttonBox()
    t.ok(b.x >= 23.5 && b.y >= 23.5, `top-left corner should stop at 24px, got ${Math.round(b.x)},${Math.round(b.y)}`)
    await t.drag(b, home.x + 10, home.y - 10); b = await t.buttonBox()
    t.ok(Math.abs(b.x - home.x) < 1 && Math.abs(b.y - home.y) < 1, 'snapped back home')
  }],
  ['A10', 'A mouse click on a bar button leaves no focus ring', async (t) => {
    await t.on(); await t.clickPart('.styles'); t.ok(!(await t.partFocusVisible('.styles')), 'no ring after click')
    await t.clickPart('.styles') // put Styles back on
  }],

  // ---------- B. With Agentation ----------
  ['B1', 'Button sits right above Agentation, right edges lined up', async (t) => {
    await t.off(); const b = await t.buttonBox(); const a = await t.agentationBox()
    t.ok(a, 'Agentation is on the page')
    t.ok(Math.abs(b.x + b.width - (a.x + a.width)) < 1.5, `right edges: ${Math.round(b.x + b.width)} vs ${Math.round(a.x + a.width)}`)
    t.ok(Math.abs(b.y + b.height + 8 - a.y) < 1.5, `8px gap above Agentation, got ${Math.round(a.y - b.y - b.height)}`)
  }],
  ['B5', 'Layer order: outlines behind Agentation\'s markers, panel in front of them, below its toolbar', async (t) => {
    await t.on(); await t.hover('#cards h3')
    const z = await t.zIndexes(); t.expect(z, { outlines: '99990', panel: '99999' })
  }],
  ['B6', 'Hovering Agentation\'s toolbar draws no outline on it', async (t) => {
    await t.on(); const a = await t.agentationBox(); await t.page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await t.wait(300)
    t.ok(!(await t.outlineOn(a)), 'no outline around Agentation')
  }],
  ['B7', 'Plain P and S reach the page (Agentation); ⌥ P and ⌥ S are taken by redlines', async (t) => {
    await t.on(); await t.hover('#cards h3')
    t.expect(await t.keysSeenByPage(['KeyP', 'KeyS', 'Alt+KeyP', 'Alt+KeyS']), ['KeyP', 'KeyS'])
    await t.key('Alt+KeyS'); await t.unpin() // undo
    await t.hover('#cards h3'); t.ok(await t.panelShown(), 'Styles panel back on after pressing ⌥ S twice')
  }],

  ['B8', 'Agentation\'s pause (plain P) doesn\'t freeze redlines', async (t) => {
    await t.on(); await t.hover('#cards h3'); await t.key('Meta+Shift+KeyF'); await t.wait(300); await t.key('KeyP'); await t.wait(200) // open Agentation, then pause
    t.ok(await t.page.evaluate(() => !!window.__agentation_freeze?.frozen), 'Agentation paused the page')
    await t.hover('#cards article:nth-child(2) p'); t.expect(await t.sizeLabel(), await t.sizeOf('#cards article:nth-child(2) p'), 'outline follows the mouse while paused')
    t.expect((await t.head()).tag, 'p')
    await t.key('KeyP'); await t.wait(200); await t.key('Meta+Shift+KeyF'); await t.wait(300) // unpause, close Agentation
  }],

  ['B9', 'Without Agentation: the button sits in the bottom-right corner, 24 from both edges', async (t) => {
    if (t.site.agentation !== false) return // only on sites without Agentation
    await t.off(); const b = await t.buttonBox(); const v = await t.page.evaluate(() => [innerWidth, innerHeight])
    t.ok(Math.abs(v[0] - (b.x + b.width) - 24) < 1.5 && Math.abs(v[1] - (b.y + b.height) - 24) < 1.5, `gaps right ${Math.round(v[0] - b.x - b.width)}, bottom ${Math.round(v[1] - b.y - b.height)}`)
  }],

  // ---------- C. Cards and grid ----------
  ['C1', 'Card text area: outline, size label, Padding p-6 (24)', async (t) => {
    await t.on(); await t.hover('#cards article > div:nth-child(2)', 0.95, 0.9)
    t.expect(await t.sizeLabel(), await t.sizeOf('#cards article > div:nth-child(2)'))
    t.has(await t.rows(), 'Padding', t.N.cardPadding)
  }],
  ['C2', 'Card title: size, weight, colour', async (t) => {
    await t.on(); await t.hover('#cards h3'); const r = await t.rows()
    t.has(r, 'Size', t.N.titleSize); t.has(r, 'Weight', t.N.titleWeight); t.has(r, 'Color', t.N.titleColor)
  }],
  ['C3', 'Hold ⌥ on the title: red lines to its box, 24 on the left', async (t) => {
    await t.on(); await t.hover('#cards h3'); await t.page.keyboard.down('Alt'); await t.wait(250)
    const p = await t.pills(); await t.page.keyboard.up('Alt')
    t.ok(p.includes('24'), `distances shown: ${p.join(', ')}`)
  }],
  ['C4', 'Select the card ([ twice) and hold ⌥ ⇧: 24 to the next card', async (t) => {
    await t.on(); await t.hover('#cards h3'); await t.key('BracketLeft'); await t.key('BracketLeft'); await t.wait(150)
    t.expect(await t.sizeLabel(), await t.sizeOf('#cards article'))
    await t.page.keyboard.down('Alt'); await t.page.keyboard.down('Shift'); await t.wait(250)
    const p = await t.pills(); await t.page.keyboard.up('Shift'); await t.page.keyboard.up('Alt')
    t.ok(p.includes('24'), `distances shown: ${p.join(', ')}`)
  }],
  ['C5', '⌥ P pins; hovering another shows the distance; ⌥ P again unpins (pin never moves)', async (t) => {
    await t.on(); await t.hover('#cards article:nth-child(1) h3'); await t.key('Alt+KeyP'); t.ok(await t.pinShown(), 'pinned')
    await t.hover('#cards article:nth-child(2) h3'); t.ok((await t.pills()).length > 0, 'distance lines between the two')
    await t.key('Alt+KeyP'); t.ok(!(await t.pinShown()), 'unpinned, not moved')
  }],
  ['C6', 'Responsive grid: 3 → 2 → 1 columns, outline still fits', async (t) => {
    await t.on()
    for (const [w, cols] of [[1280, 3], [900, 2], [600, 1]]) {
      await t.viewport(w); t.expect(await t.columns('#cards article'), cols, `columns at ${w}px`)
      await t.hover('#cards article:nth-child(2) h3'); t.expect(await t.sizeLabel(), await t.sizeOf('#cards article:nth-child(2) h3'), `outline at ${w}px`)
    }
    await t.viewport(1280)
  }],

  // ---------- D. Layout cases ----------
  ['D1', 'Front overlapping card is picked, 224 × 160', async (t) => {
    await t.on(); await t.hover('#overlap .z-20', 0.8, 0.8); t.expect(await t.sizeLabel(), '224 × 160')
  }],
  ['D2', 'Badge "3" outside its box: 32 × 32', async (t) => {
    await t.on(); await t.hover('#overlap span.absolute'); t.expect(await t.sizeLabel(), '32 × 32')
  }],
  ['D4', 'Sticky header after scrolling: outline matches it', async (t) => {
    await t.on(); await t.page.evaluate(() => scrollTo(0, 2500)); await t.wait(200)
    await t.page.mouse.move(1000, 37); await t.wait(250); t.expect(await t.sizeLabel(), await t.sizeOf('nav'))
    await t.page.evaluate(() => scrollTo(0, 0))
  }],
  ['D5', 'Account dropdown: hovering "Settings" selects it', async (t) => {
    await t.on(); await t.page.evaluate(() => scrollTo(0, 0)); await t.clickSel('nav button')
    await t.hover('nav ul li:nth-child(2) a'); t.expect((await t.head()).tag, 'a')
    await t.page.mouse.click(600, 600)
  }],
  ['D6', 'Scrollable box: outline is right after scrolling inside it', async (t) => {
    await t.on(); await t.page.evaluate((sel) => { const b = document.querySelector(sel); b.scrollIntoView({ block: 'center' }); b.scrollTop = 150 }, t.S('#scroll .overflow-y-auto')); await t.wait(200)
    await t.hover('#scroll li:nth-child(6)', 0.5, 0.5, false); t.expect(await t.sizeLabel(), await t.sizeOf('#scroll li:nth-child(6)'))
  }],
  ['D8', 'Never changes the page\'s size, also when the page gets shorter while hovering', async (t) => {
    const size = () => t.page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])
    await t.off(); const before = await size(); await t.on()
    await t.page.evaluate(() => { const d = document.createElement('div'); d.id = 'extra'; d.style.height = '1200px'; document.body.append(d); scrollTo(0, 1e6) })
    await t.page.mouse.move(640, 500); await t.wait(200)
    await t.page.evaluate(() => document.querySelector('#extra').remove()); await t.wait(300)
    t.expect(await size(), before); await t.page.evaluate(() => scrollTo(0, 0))
  }],
  ['D7', 'Fixed pill can be reached even past a parked panel', async (t) => {
    await t.on(); await t.page.evaluate(() => scrollTo(0, 400)); await t.wait(200)
    await t.page.mouse.move(640, 450); await t.wait(200)
    const pill = await t.box('.fixed.bottom-6.left-6')
    for (let i = 1; i <= 10; i++) { await t.page.mouse.move(640 + (pill.x + 40 - 640) * i / 10, 450 + (pill.y + 15 - 450) * i / 10); await t.wait(30) }
    await t.wait(250); t.expect(await t.sizeLabel(), await t.sizeOf('.fixed.bottom-6.left-6'))
  }],

  // ---------- E. Movement ----------
  ['E1', 'Carousel: after moving, the outline matches the slide', async (t) => {
    await t.on(); await t.clickSel('#carousel button[aria-label=Next]'); await t.wait(700)
    await t.hover('#carousel .overflow-hidden', 0.5, 0.3); t.expect(await t.sizeLabel(), await t.sizeOf('#carousel .shrink-0'))
  }],
  ['E2', 'Progress bar: the size label grows while it fills', async (t) => {
    await t.on(); await t.page.evaluate(() => document.querySelector('#steps').scrollIntoView({ block: 'center' })); await t.wait(200)
    const bar = '#steps li .bg-brand.h-full:not(.w-full)'
    // Start measuring early in a fill (if the bar is nearly full, the next step restarts it and the test would see it shrink).
    await t.page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && e.getBoundingClientRect().width < e.parentElement.getBoundingClientRect().width * 0.3 }, t.S(bar), { timeout: 5000 })
    await t.hover(bar, 0.5, 0.5, false); const a = await t.sizeLabel(); await t.wait(600); await t.page.mouse.move(...(await t.center(bar))); await t.wait(200); const b = await t.sizeLabel()
    t.ok(parseInt(b) > parseInt(a), `width ${a} → ${b}`)
  }],
  ['E4', 'Tilted card: outline is the box around it', async (t) => {
    await t.on(); await t.hover('#tilt .shrink-0:nth-child(2)'); await t.wait(400); await t.page.mouse.move(...(await t.center('#tilt .shrink-0:nth-child(2)'))); await t.wait(200)
    t.expect(await t.sizeLabel(), await t.sizeOf('#tilt .shrink-0:nth-child(2)'))
  }],
  ['E6', 'Pinned photo in the parallax: pin stays on it while scrolling', async (t) => {
    await t.on(); await t.page.evaluate(() => { const s = document.querySelector('#parallax'); scrollTo(0, s.getBoundingClientRect().top + scrollY + 700) }); await t.wait(300)
    const photo = '#parallax .aspect-\\[4\\/5\\]'
    await t.hover(photo, 0.5, 0.5, false); await t.key('Alt+KeyP')
    await t.page.mouse.wheel(0, 250); await t.wait(400)
    const pin = await t.pinBox(); const ph = await t.box(photo)
    t.ok(Math.abs(pin.y + 1 - ph.y) < 2 && Math.abs(pin.x + 1 - ph.x) < 2, `pin at ${Math.round(pin.x)},${Math.round(pin.y)}, photo at ${Math.round(ph.x)},${Math.round(ph.y)}`)
    await t.key('Alt+KeyP')
  }],

  // ---------- F. Transforms and units ----------
  ['F1', 'scale-75 → 72 × 72, scale-125 → 120 × 120', async (t) => {
    await t.on(); await t.hover('#transforms .scale-75'); t.expect(await t.sizeLabel(), '72 × 72')
    await t.hover('#transforms .scale-125'); t.expect(await t.sizeLabel(), '120 × 120')
  }],
  ['F2', '-rotate-45 → 136 × 136 (box around the turned square)', async (t) => {
    await t.on(); await t.hover('#transforms .-rotate-45'); t.expect(await t.sizeLabel(), '136 × 136')
  }],
  ['F4', 'Mixed units: 1.5rem → 24, "12px 2em" → 12 / 32', async (t) => {
    await t.on(); await t.hover('#units .space-y-4 > div:nth-child(1)', 0.9, 0.5); t.match((await t.rows()).Padding, /24/)
    await t.hover('#units .space-y-4 > div:nth-child(2)', 0.9, 0.5); const p = (await t.rows()).Padding; t.ok(/12/.test(p) && /32/.test(p), `padding ${p}`)
  }],
  ['F5', 'Responsive padding: p-4 (16) narrow, md:p-10 (40) wide', async (t) => {
    await t.on(); const sel = '#units .md\\:p-10'
    await t.hover(sel, 0.95, 0.5); t.has(await t.rows(), 'Padding', t.N.respWide)
    await t.viewport(700); await t.hover(sel, 0.95, 0.5); t.has(await t.rows(), 'Padding', t.N.respNarrow)
    await t.viewport(1280)
  }],

  // ---------- G. Edge cases ----------
  ['G1', 'Long text: outline wraps the whole paragraph', async (t) => {
    await t.on(); await t.hover('#edge p.break-words'); t.expect(await t.sizeLabel(), await t.sizeOf('#edge p.break-words'))
  }],
  ['G2', 'Tiny elements: 4 × 4, 8 × 8, 64 × 1, 1 × 16', async (t) => {
    await t.on()
    const row = t.S('#edge .space-y-6 > div:first-child > span')
    const want = ['4 × 4', '8 × 8', '64 × 1', '1 × 16']
    for (let i = 0; i < 4; i++) { await t.hover(`${row}:nth-child(${i + 1})`); t.expect(await t.sizeLabel(), want[i], `element ${i + 1}`) }
  }],
  ['G3', 'Icons: 12, 16, 20, 24', async (t) => {
    await t.on()
    for (const [i, s] of [[1, 12], [2, 16], [3, 20], [4, 24]]) { await t.hover(`#edge svg:nth-of-type(${i})`); t.expect(await t.sizeLabel(), `${s} × ${s}`) }
  }],
  ['G4', 'Cut-off text: width is the box, not the whole sentence', async (t) => {
    await t.on(); await t.hover('#edge p.truncate'); t.expect(await t.sizeLabel(), await t.sizeOf('#edge p.truncate'))
  }],

  // ---------- H. Canvas, SVG and effects ----------
  ['H1', 'ASCII photo is one "canvas"', async (t) => { await t.on(); await t.hover('#ascii canvas'); t.expect((await t.head()).tag, 'canvas') }],
  ['H2', 'Wire is one "path"', async (t) => {
    await t.on(); await t.page.evaluate(() => document.querySelector('#wire svg').scrollIntoView({ block: 'center' })); await t.wait(200)
    // A point that is really on the drawn line.
    const pt = await t.page.evaluate(() => { const p = document.querySelector('#wire path'); const q = p.getPointAtLength(p.getTotalLength() * 0.5); const m = p.getScreenCTM(); return [q.x * m.a + q.y * m.c + m.e, q.x * m.b + q.y * m.d + m.f] })
    await t.page.mouse.move(pt[0], pt[1]); await t.wait(250); t.expect((await t.head()).tag, 'path')
  }],
  ['H3', 'Pixel footer is one "canvas"; links under it measure normally', async (t) => {
    await t.on(); await t.hover('footer canvas', 0.5, 0.1); t.expect((await t.head()).tag, 'canvas')
    await t.hover('footer li'); t.expect((await t.head()).tag, 'li')
  }],
  ['H4', 'Glass card background bg-white/10', async (t) => { await t.on(); await t.hover('#glass figure', 0.95, 0.05); t.has(await t.rows(), 'Background', t.N.glassBg) }],
  ['H5', 'Next quote: card height changes and the label follows', async (t) => {
    await t.on(); await t.clickSel('#glass button[aria-label=Next]'); await t.hover('#glass figure', 0.95, 0.05)
    t.expect(await t.sizeLabel(), await t.sizeOf('#glass figure'))
  }],
  ['H6', 'Round arrow 44 × 44, dot 12 × 12', async (t) => {
    await t.on(); await t.hover('#glass button[aria-label=Next]'); t.expect(await t.sizeLabel(), '44 × 44')
    await t.hover('#glass button[aria-label="Quote 2"]'); t.expect(await t.sizeLabel(), '12 × 12')
  }],

  // ---------- I. Dialog ----------
  ['I1', 'Dialog: inside is measured; dark area shows dialog::backdrop with its colour', async (t) => {
    await t.on(); await t.clickSel('#dialog button'); await t.wait(300)
    await t.hover('dialog h3', 0.5, 0.5, false); t.expect((await t.head()).tag, 'h3')
    const d = await t.box('dialog'); await t.page.mouse.move(d.x + d.width / 2, d.y - 60); await t.wait(250)
    t.expect((await t.head()).tag, 'dialog::backdrop'); t.has(await t.rows(), 'Background', t.N.backdropBg)
  }],
  ['I2', 'redlines buttons work while the dialog is open', async (t) => {
    await t.on(); if (!(await t.dialogOpen())) { await t.clickSel('#dialog button'); await t.wait(300) }
    await t.clickPart('.close'); t.ok(!(await t.isOn()), 'Close turned it off with the dialog open')
  }],
  ['H7', 'Element with no size (Astro\'s dev toolbar): no outline or "0 × 0" label; panel parked bottom-left', async (t) => {
    await t.on()
    const pt = await t.page.evaluate(() => { for (let y = innerHeight - 1; y > innerHeight - 200; y -= 4) for (let x = innerWidth / 2 - 200; x < innerWidth / 2 + 200; x += 10) if (document.elementFromPoint(x, y)?.tagName === 'ASTRO-DEV-TOOLBAR') return [x, y]; return null })
    if (!pt) return // only on sites with Astro's toolbar
    await t.page.mouse.move(pt[0], pt[1] - 150); await t.page.mouse.move(pt[0], pt[1], { steps: 10 }); await t.wait(300)
    t.expect((await t.head()).tag, 'astro-dev-toolbar'); t.expect(await t.sizeLabel(), null, 'no outline or size label')
    const g = await t.page.evaluate(() => { const b = document.querySelector('redlines-root').shadowRoot.querySelector('.panel').getBoundingClientRect(); return [Math.round(b.left), Math.round(innerHeight - b.bottom)] })
    t.expect(g, [20, 20], 'panel 20 from the left and bottom edges')
  }],
  ['I4', 'Hold ⌥ on the open dialog: distances to the screen edges, not the page under it', async (t) => {
    await t.on(); if (!(await t.dialogOpen())) { await t.clickSel('#dialog button'); await t.wait(300) }
    const d = await t.page.evaluate(() => { const r = document.querySelector('dialog').getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(document.documentElement.clientWidth - r.right), b: Math.round(document.documentElement.clientHeight - r.bottom), x: r.left + 6, y: r.top + 6 } })
    await t.page.mouse.move(d.x, d.y, { steps: 5 }); await t.wait(200)
    await t.page.keyboard.down('Alt'); await t.wait(200); const p = (await t.pills()).map(Number).sort((a, b) => a - b); await t.page.keyboard.up('Alt')
    t.expect(p, [d.l, d.t, d.r, d.b].sort((a, b) => a - b), 'one line to each screen edge')
    await t.page.keyboard.down('Alt'); await t.page.keyboard.down('Shift'); await t.wait(200); const q = await t.pills(); await t.page.keyboard.up('Shift'); await t.page.keyboard.up('Alt')
    t.expect(q, [], '⌥ ⇧: no neighbours for a dialog (the page is on another layer)')
  }],
  ['I3', 'Esc goes to the dialog even with a pin', async (t) => {
    await t.on(); if (!(await t.dialogOpen())) { await t.clickSel('#dialog button'); await t.wait(300) }
    await t.hover('dialog button.bg-rose-600', 0.5, 0.5, false); await t.key('Alt+KeyP'); await t.key('Escape'); await t.wait(200)
    t.ok(!(await t.dialogOpen()), 'dialog closed by Esc')
    if (await t.pinShown()) await t.key('Alt+KeyP')
  }],
  ['I5', 'The site deletes an open dialog without closing it: redlines stays on the page', async (t) => {
    await t.on()
    const inside = await t.page.evaluate(async () => {
      const d = document.createElement('dialog'); d.textContent = 'Deleted while open'; document.body.append(d); d.showModal()
      await new Promise((r) => setTimeout(r, 200))
      const inside = !!d.querySelector('redlines-root'); d.remove(); return inside
    })
    await t.wait(200)
    t.ok(inside, 'was inside the dialog'); t.ok(await t.isOn(), 'still there, and still on')
  }],
  ['I6', 'An element that moves when hovered: the outline ends up where the element does', async (t) => {
    await t.on()
    await t.page.evaluate(() => {
      const e = document.createElement('div'); e.id = 'lifts'
      e.style.cssText = 'position:fixed;left:40px;top:200px;width:200px;height:100px;background:#ccc;z-index:9999;transition:transform .2s'
      e.onmouseenter = () => { e.style.transform = 'translateY(-40px)' }; document.body.append(e)
    })
    await t.page.mouse.move(140, 230); await t.wait(500)
    const gap = await t.page.evaluate(() => { const l = document.querySelector('redlines-root').shadowRoot.querySelector('.size').getBoundingClientRect(); const r = document.querySelector('#lifts').getBoundingClientRect(); document.querySelector('#lifts').remove(); return Math.round(l.top - r.bottom) })
    t.expect(gap, 6, 'size label 6 under the element')
  }],

  // ---------- V. Names (tokens / classes) ----------
  ['V2', 'Custom tokens: card tag, muted text, active step, card radius', async (t) => {
    await t.on()
    await t.hover('#cards article span.uppercase')
    t.has(await t.rows(), 'Color', t.N.tagColor)
    await t.hover('#cards article p'); t.has(await t.rows(), 'Color', t.N.mutedColor)
    // Wait for a step that has just become active (its colour fades in over 150ms when it changes).
    await t.page.waitForFunction((sel) => { const e = document.querySelector(sel); return e && e.getBoundingClientRect().width < e.parentElement.getBoundingClientRect().width * 0.3 && e.getBoundingClientRect().width > 20 }, t.S('#steps li .bg-brand.h-full:not(.w-full)'), { timeout: 5000 })
    await t.hover('#steps li.bg-brand-soft', 0.5, 0.92); t.has(await t.rows(), 'Background', t.N.stepBg)
    await t.hover('#cards h3'); await t.key('BracketLeft'); await t.key('BracketLeft'); await t.wait(150); t.has(await t.rows(), 'Radius', t.N.cardRadius)
  }],
  ['V3', '"Open dialog" button: padding, background, radius, shadow', async (t) => {
    await t.on(); await t.hover('#dialog > div > button'); const r = await t.rows()
    t.has(r, 'Padding', t.N.buttonPadding); t.has(r, 'Background', t.N.buttonBg); t.has(r, 'Radius', t.N.buttonRadius); t.has(r, 'Shadow', t.N.buttonShadow)
  }],
  ['V4', 'Colours with opacity: glass card and slide text', async (t) => {
    await t.on(); await t.hover('#glass figure', 0.95, 0.05); t.has(await t.rows(), 'Background', t.N.glassBg)
    await t.clickSel('#carousel button[aria-label="Slide 1"]'); await t.wait(700)
    await t.hover('#carousel p.text-white\\/80'); t.has(await t.rows(), 'Color', t.N.slideText)
  }],
  ['V5', 'Arbitrary values: EP. 05, NEW badge, parallax background', async (t) => {
    await t.on(); await t.hover('#ascii .font-mono'); t.has(await t.rows(), 'Size', t.N.epSize)
    await t.hover('#edge .text-\\[9px\\]'); t.has(await t.rows(), 'Size', t.N.newSize)
    await t.page.evaluate(() => { const s = document.querySelector('#parallax'); scrollTo(0, s.getBoundingClientRect().top + scrollY + 200) }); await t.wait(300)
    await t.hover('#parallax .sticky', 0.5, 0.04, false); t.has(await t.rows(), 'Background', t.N.parallaxBg)
  }],
  ['V6', 'shadow-sm layers match this Tailwind version', async (t) => {
    await t.on(); await t.hover('#cards h3'); await t.key('BracketLeft'); await t.key('BracketLeft'); await t.wait(150)
    t.expect(await t.shadowLayers(), t.site.shadowSmLayers)
  }],
]
