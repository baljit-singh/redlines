# Inspector — Design

Date: 2026-12-10 · Status: draft, awaiting approval
Working package name: `redlines` (suggested and free on npm, not yet confirmed — `inspector` and `redline` are taken)

## 1. Why

Checking spacing and styling against a design is slow in browser DevTools. Figma makes it instant: hover to see properties, hold Option to see pixel gaps. This tool brings that experience to any website while it's in development.

A second goal: **the owner wants to learn how it works while it's built.** Every step is explained in plain words and ends with something to try in the browser.

## 2. Goals, non-goals, anti-goals

**Goals (v1)**
- Hover any element → outline, size label, padding/margin tints, properties panel.
- Hold Option → red distance lines with pixel values.
- Pin an element and measure from it to another (Figma behaviour).
- Works in any framework (React, Vue, Svelte, plain HTML).
- Runs alongside Agentation without conflict.

**Non-goals (v1)**
- Editing styles, comments, notes for AI agents.
- Tailwind class names next to values (later).
- Flagging values off a 4/8px grid (later).
- React component names (later).
- Iframes.

**Anti-goals (a failure even if it "works") — and how each is enforced**

| Anti-goal | Enforcement |
|---|---|
| Changing how the site looks | Tool root is `position: fixed`, inside a Shadow DOM, ignores the mouse. Tested once against sites with grid/flex on `<body>` and `body > *:last-child` rules. |
| Changing how the site behaves | Clicks never handled on the page. Keys consumed only under the rules in §4 ("Key handling"). |
| Laggy hover on big pages | At most one update per screen frame; read all measurements first, then draw. |
| Shipping into production | React wrapper renders nothing unless `NODE_ENV === 'development'`. `initInspector()` does nothing unless the host is `localhost`, `127.0.0.1` or `*.local`, or `{ force: true }` is passed. |
| Forcing extra dependencies | No UI framework; React is an optional peer only for the wrapper. |

## 3. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **Plain JavaScript (TypeScript)** for the tool's UI | Smallest, fastest, no dependencies, works everywhere. A bit more manual code for the panel. | **Chosen** |
| Preact | Nicer for complex UI, adds a small dependency. Only worth it for the later editing panel. | Revisit in v2 |
| React | Would force every user to have React. | Rejected |
| Chrome extension instead of npm package | Works on any site, but lives outside the project and doesn't match how Agentation is installed. | Rejected |

## 4. How it works

**Isolation.** All of the tool's visuals live in one root element with a Shadow DOM (a sealed box), drawn on a full-screen transparent layer that ignores the mouse.

**Staying on top of modals.** Native modals (`<dialog>.showModal()`) and popovers render in the browser's "top layer", above any z-index. The tool's root is itself a manual popover (`popover="manual"`), and whenever another dialog/popover opens, the tool re-raises itself (hide + show) so it stays above it.

**Interaction — keys, not clicks.**

| Action | Result |
|---|---|
| Toggle button (bottom-left) or `Option + I` | Inspector on/off |
| Hover | Outline + size label + padding/margin tints + properties panel |
| `[` / `]` while hovering | Select parent / go back down to child |
| Hold `Option` (nothing pinned) | Distances from hovered element to its **reference container's** edges (4 numbers — see below) |
| `Option + P` while hovering | Pin that element (different outline colour). Changed from `S` on 2026-12-11: P for Pin, and plain P/S are Agentation shortcuts |
| Hold `Option` + hover another (something pinned) | Distances between pinned and hovered |
| `Esc` | Unpin / clear |

**Key handling**
- Keys are matched by **physical key** (`event.code`: `KeyI`, `KeyP`, `BracketLeft`, `BracketRight`, `Escape`), never by the typed character — on a Mac, Option+I types "ˆ", and non-US layouts type `[` differently. Option is detected with `event.altKey` / `code` `AltLeft`/`AltRight`.
- **When the tool consumes a key** (catches it first and stops it reaching the site):
  - `Option + P`, `[`, `]`: consumed only while the inspector is on. `Option + I`: always, since it's the toggle.
  - `Esc`: consumed **only when something is pinned**. Otherwise it passes through, so the site's modals still close normally.
  - `Option` alone: never consumed.
- All keys are ignored while typing in inputs, textareas or editable text.
- Option is released automatically if the window loses focus.
- No Cmd/Ctrl shortcuts (Agentation uses them). All shortcuts configurable.

**Reference container for Option-alone.** Not the direct parent — that is often a wrapper the exact same size (giving 0, 0, 0, 0) or `display: contents` with no box. Instead: walk up to the **nearest ancestor whose box is larger than the element on at least one side**. This is closer to what Figma shows.

**Text boxes — measure the text itself.** In Figma a text layer hugs its text; in the browser a `<p>` usually stretches full width. For elements whose content is text, the tool measures the text's own bounds (`Range.getClientRects()`). Hover shows both: the element box (normal outline) and the text box (thin inner outline). Measurement uses the text box, so numbers match Figma. Applies from step 3 onwards. **Changed 2026-12-11:** measurement now uses the element's box by default (matches a Figma Fill/fixed-width text box; owner checked Figma). Word-based measuring is a possible later option.

**Rounding.** All displayed pixel values round to the nearest whole px (31.5 → 32), the same way everywhere.

**Properties panel — anchored to the hovered element** (see owner's reference screenshot).
- Sits just below the hovered element, aligned to its left edge.
- Flips above if no room below; shifts left to stay on screen.
- If neither fits (e.g. a full-height section), it docks to the bottom-left corner of the screen, above the toggle button.
- Moves only when the hovered element changes.
- **While the mouse is over the panel, hover is frozen**, so the panel stays put and values can be clicked to copy.
- Style: dark box, small uppercase muted labels, values below.
- Order: name, format (tag / display), dimensions; then typography, layout, spacing, appearance.
- **Always-hidden values** (a fixed list, not "browser defaults"): opacity 1, border none / 0, border-radius 0, box-shadow none, background transparent, letter-spacing normal, gap normal/0, padding 0, margin 0. Everything else is shown.
- Colours shown as hex, first font family only.
- Click a value to copy it (inside the panel only).

**Measurement.** Pure functions take two rectangles and return lines + labels, covering three cases: apart, one inside the other, overlapping. Unit-tested. Drawn as red lines with red pill labels, plus dashed guide lines when boxes don't line up.

**Staying accurate.** Recomputes on scroll, resize and layout changes, at most once per frame.

**Public API**
```ts
const inspector = initInspector(options?)  // options include { force, shortcuts }
inspector.destroy()                        // removes everything
```
Plus a thin React wrapper `<Inspector />`.

## 5. Project layout

```
packages/inspector/      the tool (TypeScript, no UI framework)
examples/next-tailwind/  main test site
examples/vite-react/
examples/plain-html/     proves it works without a framework
```
Tooling: pnpm workspace, Vite library mode, Vitest.

## 6. Build order

Each step ends with something to try in the browser, a plain-words explanation, and a short entry in a learning-notes file.

1. Setup: package + three example sites
2. Toggle button and shell (includes popover top-layer root and dev-only guard)
3. Hover outline, text box, size label, tints
4. Properties panel (includes hover freeze and corner fallback)
5. Pin / clear and parent/child stepping
6. Red distance lines (the core feature — most polish time)
7. Stay in sync on scroll/resize
8. Edge cases: sticky headers, zoom, SVG, transforms, modals, body layouts
9. Package, React wrapper, test next to Agentation in a real project

## 7. Working together

The builder writes the code and explains it; the owner makes small tweaks to see how things connect. Nothing is committed or published without the owner's explicit go-ahead.

## 8. Left open

- **Package name** — confirm before publishing (suggested: `redlines`).
- Exact colours of outlines, tints and labels — builder's call, shown for review in step 3.
