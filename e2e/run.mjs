// Runs every check in checks.mjs against every running site in sites.mjs, in real Chrome,
// and writes e2e/report/index.html (green/red per check, screenshot for each failure).
// Usage: node e2e/run.mjs            (all sites)
//        node e2e/run.mjs 2          (only site #2)
//        node e2e/run.mjs 2 C5 V3    (only these checks on site #2)
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITES, NAMES } from './sites.mjs'
import { CHECKS } from './checks.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, 'report')
const [onlySite, ...onlyChecks] = process.argv.slice(2)

class Fail extends Error {}
const clean = (s) => String(s ?? '').replace(/\s+/g, '')

function toolkit(page, site) {
  const S = (sel) => site.sel?.[sel] ?? sel // this site's name for the same element
  const R = (fn, arg) => page.evaluate(fn, arg) // run in the page
  const shadow = `document.querySelector('redlines-root').shadowRoot`
  const inShadow = (body) => page.evaluate(new Function(`const r = ${shadow}; ${body}`))
  const wait = (ms) => page.waitForTimeout(ms)
  const partBox = (cls) => page.evaluate((c) => { const b = document.querySelector('redlines-root').shadowRoot.querySelector(c).getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height } }, cls)
  const t = {
    page, site, N: NAMES[site.names], wait, S,
    expect(got, want, what = '') { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what ? what + ': ' : ''}expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`) },
    ok(cond, what) { if (!cond) throw new Fail(what) },
    match(got, re) { if (!re.test(got ?? '')) throw new Fail(`expected to match ${re}, got ${JSON.stringify(got)}`) },
    has(rows, label, want) { if (!clean(rows[label]).includes(clean(want))) throw new Fail(`${label}: expected "${want}", got "${rows[label] ?? '(no row)'}"`) },
    async key(k) { await page.keyboard.press(k); await wait(120) },
    isOn: () => inShadow(`return r.querySelector('.ui').classList.contains('on')`),
    uiHas: (c) => page.evaluate(([s, c]) => new Function(`return ${s}`)().querySelector('.ui').classList.contains(c), [shadow, c]),
    async on() { await t.reset(); if (!(await t.isOn())) await t.key('Alt+KeyR') },
    async off() { await t.reset(); if (await t.isOn()) await t.key('Alt+KeyR') },
    async reset() {
      await R(() => { const d = document.querySelector('dialog'); if (d?.open) d.close() })
      if (await t.uiHas('open')) await t.key('Escape')
      if (await t.pinShown()) await t.key('Alt+KeyP')
      await page.mouse.move(2, 300); await wait(60)
    },
    async reload() { await page.reload(); await wait(3200) },
    async hoverPart(cls) { const b = await partBox(cls); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await wait(150) },
    async clickPart(cls) { const b = await partBox(cls); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await wait(350) },
    tip: () => inShadow(`const e = r.querySelector('.tip'); return e.classList.contains('show') ? e.textContent.replace(/\\s+/g, '') : ''`),
    async box(sel) { const b = await page.locator(S(sel)).first().boundingBox(); if (!b) throw new Fail(`can't find ${sel} on the page`); return b },
    async center(sel) { const b = await t.box(sel); return [b.x + b.width / 2, b.y + b.height / 2] },
    async hover(sel, fx = 0.5, fy = 0.5, scroll = true) {
      if (scroll) { await page.locator(S(sel)).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(150) }
      const b = await t.box(sel); const x = b.x + b.width * fx, y = b.y + b.height * fy
      await page.mouse.move(x - 1, y); await page.mouse.move(x, y); await wait(250)
      // If our panel sits on the spot, the jump lands on the panel (which freezes hover on purpose).
      // A real hand glides in and the panel moves away first, so glide in instead.
      if (await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'REDLINES-ROOT', [x, y])) {
        for (const [sx, sy] of [[2, y], [1278, y], [x, 2], [x, 898]]) {
          await page.mouse.move(sx, sy); await wait(80); await page.mouse.move(x, y, { steps: 20 }); await wait(250)
          if (!(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'REDLINES-ROOT', [x, y]))) break
        }
      }
    },
    async clickSel(sel) { await page.locator(S(sel)).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(120); await page.mouse.click(...(await t.center(sel))); await wait(250) },
    rows: () => inShadow(`if (r.querySelector('.panel').hidden) return { '(panel is hidden)': '' }; const o = {}; r.querySelectorAll('.panel .row').forEach((x) => { o[x.querySelector('.label').textContent.trim()] = x.children[1].textContent.replace(/\\s+/g, '') }); return o`),
    head: () => inShadow(`if (r.querySelector('.panel').hidden) return { tag: '(panel is hidden)', name: null }; return { tag: r.querySelector('.panel .head .tag')?.textContent ?? null, name: r.querySelector('.panel .head .name')?.textContent ?? null }`),
    panelShown: () => inShadow(`return !r.querySelector('.panel').hidden`),
    sizeLabel: () => inShadow(`const l = r.querySelector('.layer'); return l.hidden ? null : r.querySelector('.size').textContent`),
    sizeOf: (sel) => page.locator(S(sel)).first().evaluate((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.width)} × ${Math.round(b.height)}` }),
    pills: () => inShadow(`return [...r.querySelectorAll('.pill')].filter((p) => !p.hidden).map((p) => p.textContent)`),
    pinShown: () => inShadow(`return !r.querySelector('.layer').hidden && !r.querySelector('.pinned').hidden`),
    pinBox: () => inShadow(`const b = r.querySelector('.pinned').getBoundingClientRect(); return { x: b.x, y: b.y }`),
    saved: () => R(() => localStorage.getItem('redlines')),
    shortcutRows: () => inShadow(`return [...r.querySelectorAll('.key')].map((k) => k.textContent.replace(/\\s+/g, ''))`),
    versionRow: () => inShadow(`return r.querySelector('.version').textContent.replace(/\\s+/g, '')`),
    buttonBox: () => partBox('.bar'),
    async drag(from, toX, toY) {
      const sx = from.x + from.width / 2, sy = from.y + from.height / 2
      await page.mouse.move(sx, sy); await page.mouse.down()
      for (let i = 1; i <= 12; i++) await page.mouse.move(sx + (toX - from.x) * i / 12, sy + (toY - from.y) * i / 12)
      await page.mouse.up(); await wait(400)
      if (await t.isOn()) await t.key('Alt+KeyR') // a drag must not count as a click, but be safe
    },
    partFocusVisible: (cls) => page.evaluate((c) => document.querySelector('redlines-root').shadowRoot.querySelector(c).matches(':focus-visible'), cls),
    agentationBox: () => R(() => {
      const sel = '[data-agentation-toolbar], [data-feedback-toolbar]:not(redlines-root)'
      const a = document.querySelector('agentation-toolbar')?.shadowRoot?.querySelector(sel) ?? document.querySelector(sel)
      if (!a) return null; const b = a.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }
    }),
    zIndexes: () => inShadow(`return { outlines: getComputedStyle(r.querySelector('.layer')).zIndex, panel: getComputedStyle(r.querySelector('.panel')).zIndex }`),
    outlineOn: (a) => page.evaluate(([s, a]) => { const r = new Function(`return ${s}`)(); if (r.querySelector('.layer').hidden) return false; const b = r.querySelector('.outline').getBoundingClientRect(); return Math.abs(b.x - a.x) < 2 && Math.abs(b.width - a.width) < 2 }, [shadow, a]),
    async keysSeenByPage(keys) {
      await R(() => { window.__seen = []; window.__spy = (e) => window.__seen.push(e.code); document.addEventListener('keydown', window.__spy) })
      for (const k of keys) await t.key(k)
      return R(() => { document.removeEventListener('keydown', window.__spy); return window.__seen.filter((c) => !/Alt|Shift/.test(c)) })
    },
    async unpin() { if (await t.pinShown()) await t.key('Alt+KeyP') },
    async viewport(w) { await page.setViewportSize({ width: w, height: 900 }); await wait(350) },
    columns: (sel) => page.evaluate((s) => { const els = [...document.querySelectorAll(s)]; const top = els[0].getBoundingClientRect().top; return els.filter((e) => Math.abs(e.getBoundingClientRect().top - top) < 2).length }, sel),
    dialogOpen: () => R(() => !!document.querySelector('dialog')?.open),
    shadowLayers: () => inShadow(`const row = [...r.querySelectorAll('.panel .row')].find((x) => x.querySelector('.label').textContent.trim() === 'Shadow'); if (!row) return 0; const trs = row.querySelectorAll('tr'); return trs.length ? trs.length - 1 : 1`),
  }
  return t
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const results = []
for (const site of SITES.filter((s) => !onlySite || String(s.id) === onlySite)) {
  const res = { site, checks: [], error: null, ms: 0 }
  results.push(res)
  const started = Date.now()
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await ctx.newPage()
  const pageErrors = []
  page.on('pageerror', (e) => pageErrors.push(e.message))
  try { await page.goto(site.url, { timeout: 8000 }); await page.waitForTimeout(3200) } catch (e) {
    res.error = `Site isn't running at ${site.url}. Start it with: ${site.start}`; console.log(`#${site.id} ${res.error}`); await ctx.close(); continue
  }
  const t = toolkit(page, site)
  console.log(`\n#${site.id} ${site.name}`)
  // Checks that need Agentation on the page are skipped on sites without it.
  const needsAgentation = ['B1', 'B5', 'B6', 'B8']
  for (const [id, what, fn] of CHECKS.filter(([id]) => (!onlyChecks.length || onlyChecks.includes(id)) && !(site.agentation === false && needsAgentation.includes(id)))) {
    let status = 'pass', note = '', shot = null
    try { await fn(t) } catch (e) {
      status = 'fail'; note = e instanceof Fail ? e.message : `Script error: ${e.message.split('\n')[0]}`
      shot = `site${site.id}-${id}.png`; await page.screenshot({ path: join(out, shot) }).catch(() => (shot = null))
      await t.reset().catch(() => {})
    }
    res.checks.push({ id, what, status, note, shot })
    console.log(`  ${status === 'pass' ? '✅' : '❌'} ${id} ${what}${note ? `\n      → ${note}` : ''}`)
  }
  if (pageErrors.length) res.pageErrors = pageErrors
  res.ms = Date.now() - started
  await ctx.close()
}
await browser.close()

// The report page.
const html = `<!doctype html><meta charset="utf-8"><title>redlines · automated checks</title>
<style>body{font:15px/1.5 -apple-system,sans-serif;max-width:900px;margin:0 auto;padding:24px 32px;color:#18181b;background:#fafafa}
h1{font-size:22px} h2{font-size:17px;margin-top:32px} .sum{color:#52525b} table{width:100%;border-collapse:collapse;background:#fff;box-shadow:0 0 0 1px #e4e4e7;border-radius:10px;overflow:hidden}
td{padding:7px 10px;border-top:1px solid #f1f1f3;vertical-align:top} td:first-child{width:28px} td.id{width:44px;font:13px ui-monospace,Menlo,monospace;color:#71717a}
tr.fail{background:#fef2f2} .note{color:#b91c1c;font-size:13px} img{max-width:100%;margin-top:6px;border:1px solid #e4e4e7;border-radius:6px}</style>
<h1>redlines · automated checks</h1><p class="sum">Run ${new Date().toLocaleString()}</p>
${results.map((r) => {
  const pass = r.checks.filter((c) => c.status === 'pass').length
  return `<h2>Site #${r.site.id}: ${esc(r.site.name)}</h2>` + (r.error ? `<p class="note">${esc(r.error)}</p>` : `<p class="sum">${pass} of ${r.checks.length} passed · ${(r.ms / 1000).toFixed(0)}s</p>
<table>${r.checks.map((c) => `<tr class="${c.status}"><td>${c.status === 'pass' ? '✅' : '❌'}</td><td class="id">${c.id}</td><td>${esc(c.what)}${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}${c.shot ? `<img src="${c.shot}">` : ''}</td></tr>`).join('')}</table>`)
}).join('')}`
writeFileSync(join(out, 'index.html'), html)

// Results for the test sheets (docs/testing-siteN.html load this file, so they update by themselves).
// A run of only some checks updates just those checks and keeps the rest.
for (const r of results.filter((r) => !r.error)) {
  const file = join(here, '..', 'docs', `robot-results-site${r.site.id}.js`)
  let old = []
  if (existsSync(file)) try { old = JSON.parse(readFileSync(file, 'utf8').replace(/^window\.ROBOT = /, '').replace(/;\s*$/, '')).checks } catch {}
  const ran = new Map(r.checks.map((c) => [c.id, c]))
  const order = CHECKS.map(([id]) => id)
  const checks = order.map((id) => ran.get(id) ?? old.find((c) => c.id === id)).filter(Boolean)
    .map(({ id, what, status, note }) => ({ id, what, status, note }))
  const data = { site: r.site.id, time: new Date().toISOString(), checks }
  writeFileSync(file, `window.ROBOT = ${JSON.stringify(data, null, 1)};\n`)
}
const total = results.flatMap((r) => r.checks)
console.log(`\n${total.filter((c) => c.status === 'pass').length} of ${total.length} passed. Report: e2e/report/index.html`)
