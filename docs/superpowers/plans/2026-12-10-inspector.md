# Inspector Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dev-only, framework-agnostic npm package that shows Figma-style element properties on hover and red pixel-distance lines while Option is held.

**Architecture:** Plain TypeScript, no UI framework. Pure logic (geometry, formatting, key handling, panel placement, guard) lives in small modules with Vitest tests. A thin DOM layer renders everything inside one Shadow-DOM root that is a `popover="manual"` element. A React wrapper calls `initInspector()` / `destroy()`.

**Tech Stack:** pnpm workspace, TypeScript, Vite (library mode), Vitest + jsdom, Next.js + Tailwind, Vite + React, plain HTML.

**Spec:** `docs/superpowers/specs/2026-12-10-inspector-design.md`

## Global Constraints

- No runtime dependencies in `packages/inspector`. React is an optional peer dependency, used only by `inspector/react`.
- Package name in `package.json`: `redlines` (working name; owner confirms before publishing).
- Shortcuts match `event.code` only, never `event.key`. Defaults: toggle `Alt+KeyI`, pin `KeyS`, parent `BracketLeft`, child `BracketRight`, clear `Escape`. No Cmd/Ctrl.
- Clicks on the page are never handled. Only clicks inside the tool's own panel/toggle.
- Displayed pixel values: `Math.round`, everywhere.
- Runs only on hosts `localhost`, `127.0.0.1`, `*.local`, unless `{ force: true }`. React wrapper renders nothing unless `process.env.NODE_ENV === 'development'`.
- At most one visual update per animation frame; read all rects before writing DOM.
- **Learning mode:** at the end of every task, add a section to `docs/learning-notes.md` (plain words: what we built, the 1–2 new ideas, one thing to tweak and where). Then stop and let the owner try it in the browser.
- **No commits** unless the owner says so for that task. Each task ends with "owner review", not "commit".

## Review Focus

1. Pressing Esc while a site modal is open and nothing is pinned → the modal closes as normal (the tool does not consume it). Test in Task 4.
2. Typing `s`, `[` or Esc inside an `<input>` while the inspector is on → characters type normally, no pin. Test in Task 4.
3. Hovering a full-height section → the panel docks to the bottom-left instead of going off-screen. Test in Task 7.
4. A child exactly the size of its parent → Option-alone measures to the next larger ancestor, not 0/0/0/0. Test in Task 8.
5. Cmd-Tab away while holding Option → no stuck red lines on return. Test in Task 4.

---

## File Structure

```
package.json, pnpm-workspace.yaml, tsconfig.base.json
packages/inspector/
  package.json, vite.config.ts, vitest.config.ts, tsconfig.json
  src/
    index.ts        initInspector(), public types
    guard.ts        shouldRun()
    state.ts        State type + createStore()
    keys.ts         keyAction(), isTypingTarget()
    root.ts         createRoot(): shadow root, popover, re-raise, destroy
    toggle.ts       toggle button
    picker.ts       pickElement()
    textbox.ts      textRect()
    geometry.ts     Rect, measure(), referenceContainer()
    format.ts       readProperties(), toHex()
    placement.ts    placePanel()
    overlay.ts      draws outlines, tints, labels, lines
    panel.ts        properties panel DOM, hover-freeze, copy
    loop.ts         rAF scheduler + scroll/resize/ResizeObserver
    react.tsx       <Inspector />
  test/*.test.ts
examples/next-tailwind/, examples/vite-react/, examples/plain-html/
docs/learning-notes.md
```

---

### Task 1: Workspace setup

**Files:** root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`; `packages/inspector/{package.json,vite.config.ts,vitest.config.ts,tsconfig.json,src/index.ts}`; three example apps.

**Interfaces:**
- Produces: `initInspector(options?: InspectorOptions): Inspector` (stub logs `"[redlines] init"`), exports `.` and `./react`.

- [ ] **Step 1:** Create pnpm workspace with `packages/*`, `examples/*`. Package builds ESM to `dist/` with Vite library mode, two entries (`src/index.ts`, `src/react.tsx`), `react` external.
- [ ] **Step 2:** Scaffold `examples/next-tailwind` (Next App Router + Tailwind), `examples/vite-react`, `examples/plain-html` (Vite, plain `index.html` + `main.ts`). Each depends on `"redlines": "workspace:*"` and calls `initInspector()` on load. Give each a realistic page: header, card grid, a text paragraph, a `<dialog>` opened by a button, a full-height section.
- [ ] **Step 3:** Install `agentation` in `examples/next-tailwind` only, mounted as `<Agentation />`. Inspect its rendered DOM and note the toolbar's root selector for Task 6.
- [ ] **Step 4:** Run each example's dev server. Expected: browser console shows `[redlines] init` in all three.
- [ ] **Step 5:** `pnpm -C packages/inspector test` runs Vitest with zero tests and exits 0.
- [ ] **Step 6:** Learning notes + owner review.

### Task 2: Dev-only guard

**Files:** `src/guard.ts`, `test/guard.test.ts`, wire into `src/index.ts`.

**Interfaces:**
- Produces: `shouldRun(hostname: string, opts: { force?: boolean }): boolean`. `initInspector` returns a no-op `{ destroy() {} }` when false.

- [ ] **Step 1: Failing tests**
```ts
expect(shouldRun('localhost', {})).toBe(true)
expect(shouldRun('127.0.0.1', {})).toBe(true)
expect(shouldRun('mysite.local', {})).toBe(true)
expect(shouldRun('example.com', {})).toBe(false)
expect(shouldRun('example.com', { force: true })).toBe(true)
```
- [ ] **Step 2:** Run → FAIL. **Step 3:** implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Learning notes + owner review.

### Task 3: Root, state, toggle

**Files:** `src/state.ts`, `src/root.ts`, `src/toggle.ts`, `test/root.test.ts`.

**Interfaces:**
- Produces:
  - `type State = { active: boolean; hovered: Element | null; pinned: Element | null; altHeld: boolean; panelHover: boolean; depth: number }`
  - `createStore(initial: State): { get(): State; set(patch: Partial<State>): void; subscribe(fn: (s: State) => void): () => void }`
  - `createRoot(): { host: HTMLElement; shadow: ShadowRoot; raise(): void; destroy(): void }` — host is `position: fixed; inset: 0; pointer-events: none; popover="manual"`, appended to `document.body`, `showPopover()` called. A `MutationObserver` + `toggle` event listener on `document` calls `raise()` (hidePopover + showPopover) when another `dialog[open]` / `:popover-open` appears.
  - `createToggle(shadow, store)` — bottom-left button, `pointer-events: auto`, flips `active`.

- [ ] **Step 1: Failing tests** (jsdom): after `createRoot()`, `document.body` contains exactly one new element with a shadow root; after `destroy()`, it's gone and `document.body.children.length` equals the original count.
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5:** Browser check in all three examples: toggle appears bottom-left; page layout identical with tool on/off (compare screenshots); opening the example `<dialog>` keeps the toggle visible above it.
- [ ] **Step 6:** Learning notes + owner review.

### Task 4: Key handling

**Files:** `src/keys.ts`, `test/keys.test.ts`, wire listeners in `src/index.ts` (`keydown`/`keyup` on `window`, capture phase; `blur` on `window`).

**Interfaces:**
- Produces:
  - `type Action = 'toggle' | 'pin' | 'parent' | 'child' | 'clear' | 'altDown' | 'altUp' | null`
  - `keyAction(e: { code: string; altKey: boolean; type: 'keydown' | 'keyup'; target: EventTarget | null }, s: State, shortcuts?: Shortcuts): { action: Action; consume: boolean }`
  - `isTypingTarget(t: EventTarget | null): boolean` — input, textarea, select, `isContentEditable`.
  - When `consume` is true the listener calls `preventDefault()` + `stopPropagation()`.

- [ ] **Step 1: Failing tests**
```ts
const on = { ...base, active: true }
expect(keyAction(kd('KeyI', { altKey: true }), base)).toEqual({ action: 'toggle', consume: true })
expect(keyAction(kd('KeyS'), base)).toEqual({ action: null, consume: false })          // inspector off
expect(keyAction(kd('KeyS'), on)).toEqual({ action: 'pin', consume: true })
expect(keyAction(kd('KeyS', { target: input }), on)).toEqual({ action: null, consume: false })
expect(keyAction(kd('Escape'), on)).toEqual({ action: null, consume: false })          // nothing pinned
expect(keyAction(kd('Escape'), { ...on, pinned: el })).toEqual({ action: 'clear', consume: true })
expect(keyAction(kd('AltLeft', { altKey: true }), on)).toEqual({ action: 'altDown', consume: false })
expect(keyAction(ku('AltLeft'), on)).toEqual({ action: 'altUp', consume: false })
expect(keyAction(kd('BracketLeft'), on).action).toBe('parent')
```
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5:** `window` `blur` sets `altHeld: false`. Test: dispatch blur after altDown → store `altHeld` is false.
- [ ] **Step 6:** Browser check: with inspector on and nothing pinned, Esc closes the example `<dialog>`; typing `s[` in an input works.
- [ ] **Step 7:** Learning notes + owner review.

### Task 5: Geometry and text boxes

**Files:** `src/geometry.ts`, `src/textbox.ts`, `test/geometry.test.ts`.

**Interfaces:**
- Produces:
  - `type Rect = { left: number; top: number; right: number; bottom: number }`
  - `type Line = { x1: number; y1: number; x2: number; y2: number; label: number; dashed?: boolean }`
  - `measure(a: Rect, b: Rect): Line[]` — `a` is the reference (pinned or container), `b` the hovered. Labels already `Math.round`ed.
  - `referenceContainer(el: Element, rectOf: (e: Element) => Rect | null): Element | null` — walk `parentElement`; skip ancestors with no box (`display: contents` → `rectOf` returns null) or identical rect; return first strictly larger on ≥1 side.
  - `textRect(el: Element): Rect | null` — if `el` has a direct non-whitespace text node child, union of `Range.getClientRects()` over its text content; else null.
  - `measureRect(el: Element): Rect` — `textRect(el) ?? getBoundingClientRect()`.

- [ ] **Step 1: Failing tests**
```ts
// containment: 4 insets
expect(measure(R(0,0,200,100), R(32,24,168,76)).map(l => l.label).sort()).toEqual([24,24,32,32])
// disjoint vertical: single gap, b below a
expect(measure(R(0,0,100,50), R(0,66,100,90)).map(l => l.label)).toEqual([16])
// disjoint diagonal: horizontal + vertical gap, dashed guide lines present
const d = measure(R(0,0,50,50), R(70,80,120,130)); expect(d.filter(l => !l.dashed).map(l => l.label).sort()).toEqual([20,30]); expect(d.some(l => l.dashed)).toBe(true)
// overlap: offsets between matching edges
expect(measure(R(0,0,100,100), R(50,50,150,150)).map(l => l.label).sort()).toEqual([50,50,50,50])
// rounding
expect(measure(R(0,0,100,50), R(0,81.5,100,90))[0].label).toBe(32)
// referenceContainer skips same-size wrapper and display:contents
```
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5:** Learning notes + owner review.

### Task 6: Hover picker and overlay

**Files:** `src/picker.ts`, `src/overlay.ts`, `src/loop.ts`, `test/picker.test.ts`.

**Interfaces:**
- Consumes: `createRoot`, `createStore`, `measureRect`, `textRect`.
- Produces:
  - `pickElement(x: number, y: number, host: Element, ignore: string[]): Element | null` — first of `document.elementsFromPoint(x, y)` not inside `host` and not matching any `ignore` selector (default: Agentation toolbar selector from Task 1).
  - `ancestorAt(el: Element, depth: number): Element` — `depth` steps up `parentElement` (clamped at `<body>`); `[`/`]` change `state.depth`, new hovered element resets it to 0.
  - `createOverlay(shadow): { render(s: State): void; clear(): void }` — element outline, thin inner text-box outline, padding/margin tints from computed style, size label `"W × H"` (rounded).
  - `createLoop(fn: () => void): { schedule(): void; destroy(): void }` — one rAF per frame; schedules on `pointermove`, `scroll` (capture), `resize`, `ResizeObserver` on hovered/pinned.

- [ ] **Step 1: Failing tests** (stub `document.elementsFromPoint`): skips elements inside host; skips ignored selector; returns null on empty list. `ancestorAt(span, 1)` is its parent; clamped at body.
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5:** Browser check in next-tailwind: hovering is smooth (DevTools Performance: no long tasks during fast mouse movement); paragraph shows inner text outline; `[` moves to parent. Owner picks colours.
- [ ] **Step 6:** Learning notes + owner review.

### Task 7: Properties panel

**Files:** `src/format.ts`, `src/placement.ts`, `src/panel.ts`, `test/format.test.ts`, `test/placement.test.ts`.

**Interfaces:**
- Produces:
  - `toHex(rgb: string): string` — `rgb(255, 0, 0)` → `#FF0000`; alpha <1 → `#FF000080`.
  - `type Group = { title: string; rows: { label: string; value: string }[] }`
  - `readProperties(el: Element, cs: CSSStyleDeclaration, rect: Rect): Group[]` — first group: Name (`tag.firstClass` or `tag#id`), Format (`tag / display`), Dimensions (`W × H`); then Typography, Layout, Spacing, Appearance. Always-hidden: opacity `1`, border width `0`/style `none`, border-radius `0px`, box-shadow `none`, background `rgba(0, 0, 0, 0)`, letter-spacing `normal`, gap `normal`/`0px`, padding all `0px`, margin all `0px`. Font family: first entry, quotes stripped. Empty groups omitted.
  - `placePanel(target: Rect, panel: { w: number; h: number }, vp: { w: number; h: number }, gap = 8): { x: number; y: number; docked: boolean }`
  - `createPanel(shadow, store)` — renders groups; `pointerenter`/`pointerleave` set `panelHover`; while `panelHover`, picker doesn't change `hovered`; clicking a value copies via `navigator.clipboard.writeText` and flashes "Copied".

- [ ] **Step 1: Failing tests**
```ts
expect(toHex('rgb(17, 17, 17)')).toBe('#111111')
expect(placePanel(R(100,100,400,150), {w:240,h:200}, {w:1440,h:900})).toEqual({ x:100, y:158, docked:false })   // below
expect(placePanel(R(100,800,400,850), {w:240,h:200}, {w:1440,h:900})).toEqual({ x:100, y:592, docked:false })   // flips above
expect(placePanel(R(1300,100,1400,150), {w:240,h:200}, {w:1440,h:900}).x).toBe(1192)                         // shifts left
expect(placePanel(R(0,0,1440,900), {w:240,h:200}, {w:1440,h:900}).docked).toBe(true)                        // full-height → dock
// readProperties: element with opacity 1, padding 0 → no Opacity / Padding rows; font "Inter", sans-serif → "Inter"
```
- [ ] **Step 2–4:** fail → implement → pass. Docked position: bottom-left, above the toggle.
- [ ] **Step 5:** Browser check: panel matches owner's screenshot style; move mouse onto panel → it stays; click a value → clipboard has it.
- [ ] **Step 6:** Learning notes + owner review.

### Task 8: Pin and distance lines

**Files:** `src/overlay.ts` (lines + pills), `src/index.ts` (wire actions), `test/integration.test.ts`.

**Interfaces:**
- Consumes: `measure`, `referenceContainer`, `measureRect`, `keyAction`.
- Produces: overlay draws `Line[]` as 1px red lines, red pill labels, dashed guides; pinned element gets a distinct solid outline.

- [ ] **Step 1: Failing tests** (jsdom with stubbed rects): `pin` action sets `pinned = hovered`; `clear` sets `pinned = null`; with `altHeld` and no pin, reference = `referenceContainer(hovered)`; for a child same size as parent inside a larger grandparent, reference is the grandparent.
- [ ] **Step 2–4:** fail → implement → pass.
- [ ] **Step 5:** Figma check: build one example card with known spacing (e.g. 24/32 padding, 16 gap). Option-hover and pin-measure numbers match Figma exactly.
- [ ] **Step 6:** Learning notes + owner review.

### Task 9: Edge cases

- [ ] **Step 1:** Add to next-tailwind example: sticky header, `transform: scale(1.1)` card, inline SVG icon, a `popover` element, body with `display: grid`. Verify outlines/numbers correct for each, and at browser zoom 80%/125%.
- [ ] **Step 2:** Fix any defect found with a failing test first in the relevant module.
- [ ] **Step 3:** Learning notes + owner review.

### Task 10: React wrapper, docs, dogfood

**Files:** `src/react.tsx`, `packages/inspector/README.md`.

**Interfaces:**
- Produces: `export function Inspector(props: InspectorOptions): null` — `useEffect(() => { if (process.env.NODE_ENV !== 'development') return; const i = initInspector(props); return () => i.destroy() }, [])`.

- [ ] **Step 1:** Switch next-tailwind and vite-react examples to `<Inspector />`.
- [ ] **Step 2:** `next build && next start` on next-tailwind → no toolbar, no `[redlines]` log.
- [ ] **Step 3:** README: install, Next.js, Vite, plain `<script type="module">`, options, shortcuts.
- [ ] **Step 4:** With Agentation mounted: click opens Agentation's comment box; Option-hover shows red lines; neither interferes.
- [ ] **Step 5:** Speed check per owner's rules: Performance trace during fast hover on desktop and with 4× CPU throttle; report frame times with and without the tool.
- [ ] **Step 6:** Learning notes + owner review. Publishing only on owner's explicit go-ahead.
