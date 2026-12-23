# Learning notes

One section per build step: what we built, the new ideas, and one thing to try yourself.

## Step 1 — Setup

**What we built.** A "workspace": one folder holding several projects that know about each other.

```
packages/inspector/      ← the tool itself (published to npm as "redlines")
examples/plain-html/     ← test site with no framework     → http://localhost:5173
examples/vite-react/     ← test site using React           → http://localhost:5174
examples/next-tailwind/  ← main test site (Next + Tailwind + Agentation) → http://localhost:3000
```

**New idea 1 — workspace links.** Each example lists `"redlines": "workspace:*"` in its `package.json`.
That means "don't download redlines from the internet, use the copy in this folder". So when we change the
tool, the example sites pick it up straight away.

**New idea 2 — building.** We write the tool in TypeScript (`src/`). Browsers and other projects want plain
JavaScript, so `vite build` converts `src/index.ts` → `dist/index.js`. The example sites import from `dist/`.
`dev` mode (`vite build --watch`) rebuilds automatically every time you save.

**New idea 3 — tests.** `vitest` runs small automatic checks on our code in a fake browser (`jsdom`).
None exist yet; from Step 2 on, every piece of logic gets one.

**Try it yourself.**
1. Open `packages/inspector/src/index.ts`, change `'[redlines] init'` to `'[redlines] hello'`.
2. Run `corepack pnpm -C packages/inspector build`.
3. Reload http://localhost:5173 and open the browser console (Option + Cmd + J). You'll see your new text.
4. Change it back.

**How to run things**
- Build the tool: `corepack pnpm -C packages/inspector build` (or `dev` to rebuild on save)
- Tests: `corepack pnpm -C packages/inspector test`
- A site: `corepack pnpm -C examples/plain-html dev` (swap the folder name for the others)

## Step 2 — Safety switch

**What we built.** `src/guard.ts`: a tiny function, `shouldRun()`, that answers one question:
"is this page running on my own computer?" If not, the tool does nothing at all.

- Runs on: `localhost`, `127.0.0.1`, and names ending in `.local`
- Does not run on: anything else, e.g. `yoursite.com`
- Exception: `initInspector({ force: true })` runs anywhere (for the rare case you want it on a staging site)

**New idea 1 — hostname.** Every page knows the address it was loaded from: `location.hostname`.
On your dev server that's `localhost`; on your live site it's your domain. We just check it.

**New idea 2 — a test written first.** `test/guard.test.ts` lists what the switch must do
(e.g. `shouldRun('example.com', {})` must be `false`). We ran it *before* writing the switch and watched it
fail, then wrote the switch and watched it pass. That proves the test actually checks something.

**New idea 3 — a "pure function".** `shouldRun` takes inputs and returns an answer, without touching the
page. Those are the easiest things to test, so we'll keep as much logic as possible in this style
(the distance maths in Step 6 will be the same).

**Try it yourself.**
1. Open `packages/inspector/test/guard.test.ts`.
2. Change `expect(shouldRun('example.com', {})).toBe(false)` to `.toBe(true)`.
3. Run `corepack pnpm -C packages/inspector test` → you'll see a red FAIL telling you exactly what was expected.
4. Change it back → green again.

## Step 3 — Sealed box and on/off button

**What we built.** Three small files:
- `src/state.ts` — the tool's **memory** (is it on? what's hovered? what's pinned? is Option held?).
- `src/root.ts` — the **sealed box**: one invisible, full-screen layer with a shadow root inside.
- `src/toggle.ts` — the **round button, the bar it opens into, and its settings**. `src/dock.ts` decides where it sits: bottom-right, or just above Agentation's button.

**New idea 1 — shadow root.** `host.attachShadow(...)` creates the sealed box. Everything we put inside
it uses only our CSS. In Chrome DevTools → Elements, scroll to the bottom of `<body>` and you'll see
`<redlines-root>` with `#shadow-root (open)` inside it. Agentation's toolbar does the same thing.

**New idea 2 — an invisible layer that ignores the mouse.** The layer covers the whole screen but has
`pointer-events: none`, so your mouse goes straight through it to the website. Only the button itself
turns mouse events back on (`pointer-events: auto`).

**New idea 3 — the top layer.** Normally "what's on top" is decided by `z-index`. But native pop-ups
(`<dialog>`) go into a special *top layer* above everything. We make our layer a `popover` too, and
every time a site pop-up opens, we quickly hide + show ourselves to climb back on top.
Note: while a site's pop-up is open, the browser blocks clicks outside it — including our button.
That's by design; the keyboard shortcut (next step) still works.

**New idea 4 — state + subscribe.** The button doesn't decide how it looks by itself. Clicking it
changes the memory (`active: true`), and everything that "subscribed" to the memory updates. Later,
the outlines and panel will subscribe too, so one switch turns everything on/off.

**Try it yourself.**
1. Open `packages/inspector/src/toggle.ts`.
2. In `.ui.on .inspect .face`, change `#3A3A3A` (the "on" colour) to `#2563EB` (blue).
3. Run `corepack pnpm -C packages/inspector build`, reload http://localhost:5173, click the button.
4. Or move it: in `src/dock.ts`, change `EDGE = 20` to `EDGE = 40`.

## Step 4 — Keyboard

**What we built.**
- `src/keys.ts` — the **rules**: for any key press, decide what the tool should do, and whether to
  "consume" the key (catch it so the website never sees it).
- `src/listen.ts` — the **wiring**: listens to real key presses and applies the rules to the tool's memory.

| Key | Does | Website still sees it? |
|---|---|---|
| Option + R | Inspector on/off | No |
| S | Pin (works from Step 5) | No — but only while the inspector is on |
| [ / ] | Parent / child (Step 5) | No — only while the inspector is on |
| Esc | Unpin | **Yes**, unless something is pinned — so site pop-ups still close |
| Option | Held = show distances (Step 6) | Always yes |
| Anything, while typing in a text box | Nothing | Always yes |

**New idea 1 — physical keys.** Every key press reports two things: `key` (the character typed) and
`code` (which physical key). On a Mac, Option + R types "®", so we use `code` (`KeyR`). It also works
on non-English keyboards.

**New idea 2 — capture phase.** A key press travels down the page from the top (window) to the
element, then back up. Listening "in the capture phase" means we see it on the way down, *before* the
website. That's what lets us consume a key — `preventDefault()` + `stopPropagation()`.

**New idea 3 — "blur".** When the window loses focus (Cmd-Tab), the browser fires `blur`. If you were
holding Option, we'd never see you let go, so on blur we reset "Option held" to false.

**New idea 4 — proving a test works.** Some checks passed straight away because the code already existed.
To prove they really check something, we briefly deleted the Cmd-Tab handling — the check went red — then
put it back.

**Try it yourself.**
1. On any test site, press **Option + R** → the button turns blue. Again → grey.
2. Open the pop-up dialog, press **Esc** → it still closes.
3. With the inspector on, click the text box and type `s [ ]` → it types normally.
4. Change the shortcut: in `examples/plain-html/main.ts` write
   `initInspector({ shortcuts: { toggle: 'KeyK' } })`, reload http://localhost:5173 → now **Option + K** toggles.
   (Change it back after.)

## Step 5 — The measuring maths

**What we built.**
- `src/geometry.ts` — `measure(a, b)`: give it two rectangles, it returns the red lines to draw and their
  numbers. Plus `referenceContainer()`: what Option measures to when nothing is pinned.
- `src/textbox.ts` — measures the **words** of a text element, not its full-width box.

**New idea 1 — a rectangle is four numbers.** The browser describes every element's box as
`left, top, right, bottom` in pixels from the top-left of the window. Everything else is subtraction.
E.g. card ends at `bottom: 50`, next card starts at `top: 66` → gap = 66 − 50 = **16**.

**New idea 2 — four situations.**
```
inside            above/below        diagonal               overlapping
┌──────────┐      ┌────┐             ┌────┐                 ┌─────┐
│   ↕24    │      └────┘             └────┘┄┄┄┄┐            │  ┌──┼──┐
│32 ▢ 32   │        ↕16                   ↕30  ┆            └──┼──┘  │
│   ↕24    │      ┌────┐              ←20→ ┌────┐                └─────┘
└──────────┘      └────┘                   └────┘           offsets between edges
4 insets          1 gap              2 gaps + dashed guides
```

**New idea 3 — why text needs its own box.** On the plain HTML site, the paragraph's box is **1056px**
wide, but its words only take **980px**. Figma would show 980 (text layers hug their words), so we
measure the words using the browser's `Range.getClientRects()` (one rectangle per line), then join them.

**New idea 4 — "nearest bigger container".** Option alone measures to the container. But the direct
parent is often an invisible wrapper the exact same size, which would give 0, 0, 0, 0. So we walk up
until we find one that's actually bigger.

**Try it yourself.**
1. Open `packages/inspector/test/geometry.test.ts`.
2. Find the test "one box above the other". Change `R(0, 66, 100, 90)` to `R(0, 74, 100, 90)`.
3. Run `corepack pnpm -C packages/inspector test` → it fails and says it got **24** instead of **16**
   (74 − 50 = 24). Change the expected `[16]` to `[24]` → passes. Then put both back.

## Step 6 — Hover outlines

**What we built.**
- `src/picker.ts` — finds the element under the mouse (skipping our tool and Agentation), and steps
  up/down with `[` `]`.
- `src/loop.ts` — makes sure we update **at most once per screen frame**.
- `src/overlay.ts` — draws the blue outline, dashed text outline, size label, and green/orange tints.
- `src/hover.ts` — connects them: mouse moves → pick element → draw.

**What the colours mean**
| Colour | Meaning |
|---|---|
| Blue solid line | The element's box |
| Light-blue dashed line | Where the words actually are (text only) |
| Green tint | Padding (space inside the box) |
| Orange tint | Margin (space outside the box) |
| Blue pill | Size, e.g. `341 × 101` |

**New idea 1 — `elementsFromPoint`.** The browser can tell you every element stacked at a point on
screen, top first. We take the first one that isn't ours or Agentation's.

**New idea 2 — one update per frame.** Screens redraw ~60 times a second; the mouse can report movement
much more often. `requestAnimationFrame` means "run this just before the next redraw" — extra requests
before then are ignored. In testing, 300 fast mouse moves caused **zero** slow moments ("long tasks").

**New idea 3 — read, then write.** Asking the browser for sizes after changing something on the page
forces it to recalculate the layout. So each frame we first *read* everything (sizes, padding, margins),
then *write* (move our outlines). Mixing them is the classic cause of laggy tools.

**New idea 4 — box model.** Every element is layers: content → padding → border → margin.
`getComputedStyle(el)` tells us each one in pixels; we turn them into tinted strips.

**Try it yourself.**
1. Press **Option + R**, hover a card → blue outline, green padding, size label.
2. Hover "Card one" title, press **[** → the outline jumps to the whole card. **]** → back to the title.
3. Hover the paragraph → the dashed line shows the words are narrower than the box.
4. Change a colour: in `packages/inspector/src/overlay.ts`, `COLORS.outline` → e.g. `'#E11D48'` (pink),
   run `corepack pnpm -C packages/inspector build`, reload.

## Step 7 — Properties panel

**What we built.**
- `src/format.ts` — reads an element's styles and turns them into friendly rows (hex colours, whole
  pixels, first font only, "nothing" values hidden).
- `src/placement.ts` — decides where the panel goes: below → above → bottom-left corner.
- `src/panel.ts` — the panel itself, styled like your reference screenshot.

**What it shows**
| Section | When | Rows |
|---|---|---|
| (top) | always | Name, Format, Dimensions |
| Typography | elements that hold text | Font, Size, Weight, Line height, Letter spacing, Color |
| Layout | flex / grid containers | Direction, Gap, Align, Justify |
| Spacing | when not 0 | Padding, Margin (CSS shorthand: `24 32` = top/bottom 24, left/right 32) |
| Appearance | when set | Background, Border, Radius, Shadow, Opacity |

**New idea 1 — computed style.** `getComputedStyle(el)` gives the *final* value of every CSS property
after all stylesheets, Tailwind classes and inheritance are applied. That's the browser's answer to
"what does this element actually look like?"

**New idea 2 — converting colours.** Browsers report colours in different formats (`rgb(…)`, and
Tailwind 4 uses `oklch(…)`). We paint one invisible pixel with the colour on a hidden canvas and read
back its red/green/blue values → hex. Works for any colour format.

**New idea 3 — reaching the panel.** The panel sits under the element. Moving your mouse down to it
crosses other elements, which would normally move the panel away. So we keep a small invisible "bridge"
between element and panel: while the mouse is on the bridge or the panel, hover is frozen.

**New idea 4 — stopping clicks.** Clicks inside our panel call `stopPropagation()` so the website and
Agentation never see them.

**Good to know.** "Font" shows the *first* font in the CSS list. On Tailwind sites that's often
`-apple-system`, which on a Mac means the system font (SF Pro).

**Try it yourself.**
1. Option + R, hover a card → padding, radius, shadow. Hover a card's text → typography.
2. Move the mouse slowly down onto the panel → it stays. Click `#FFFFFF` → "Copied"; paste somewhere.
3. Scroll to the tall blue section → the panel docks bottom-left.
4. Change the panel border: in `src/panel.ts`, `border: 1px solid #4B5594` → `#0D99FF`, rebuild, reload.

## Step 8 — Pinning and red distance lines

**What we built.**
- `src/measurement.ts` — decides *what* to measure: Option alone → hovered element to its container;
  Option + pinned → pinned element to hovered element.
- `src/overlay.ts` — now also draws the purple pinned outline, red lines, dashed guides and red labels.

**How to use it**
| Do | See |
|---|---|
| Hold **Option** while hovering | Red lines from the element to its container (outlined in thin red) |
| Press **S** while hovering | That element is pinned (purple outline) |
| Hover another element, hold **Option** | Red line(s) with the gap between pinned and hovered |
| **Esc** | Unpin |

While Option is held, the panel and the green/orange tints hide, so the lines are easy to read.

**New idea 1 — reusing the maths.** All the distance calculations were built and checked in Step 5.
This step only had to choose the two boxes and draw the lines that `measure()` returns.

**New idea 2 — text height = line height.** The browser measures words by the font's own height
(18px for an 18px font). Figma's text layers are as tall as their *line height* (28px for Tailwind's
`text-lg`). Without fixing that, the top gap read **27** where Figma says **24**. Now we take the
width from the words and the height from the lines.

**New idea 3 — the purple pin.** Three colours, three meanings: blue = hovered, purple = pinned,
red = measurement. They never get confused.

**Try it yourself.**
1. Option + R. Hover "Card one", hold **Option** → 24 / 32 / 214 / 56 to the card.
2. Hover the card's padding (just inside its edge), press **S** → purple outline.
3. Hover "Card two", hold **Option** → **16** (the gap). Hover the text box below → **32**.
4. **Esc** → unpinned.

## Step 9 — Tricky cases

**What we built.** A test page with the hard cases: http://localhost:3000/edge
(sticky header, a card scaled 1.1×, a card rotated 6°, an SVG icon, a native popover, a body using grid,
and a site rule targeting `body > *:last-child`). Checked at browser zoom 80%, 100% and 125%.

| Case | Result |
|---|---|
| Sticky header after scrolling | Outline stays exactly on it ✅ |
| Scaled 1.1× card | Outline correct; padding tints were too small → **fixed** |
| Rotated card | Outline = the box around the rotated card (same as DevTools) ✅ |
| SVG icon | 16 × 16, its own panel ✅ |
| Native popover | Hoverable; our tool stays on top ✅ |
| Zoom 80% / 125% | Same numbers ✅ |
| Body with grid / `body > *:last-child` rule | Tool used to be the body's last child → **moved outside `<body>`** |

**New idea 1 — transforms.** `transform: scale(1.1)` makes an element look 10% bigger, but its CSS
padding still says 24px. So we compare its on-screen width with its CSS width (`offsetWidth`) and scale
the tints by that ratio (24 × 1.1 = 26.4).

**New idea 2 — where the tool lives.** We used to add our tool at the end of `<body>`. A site rule like
`body > *:last-child { margin-bottom: 40px }` would then apply to *our* tool instead of the site's real
last element — quietly changing the site. Now the tool sits inside `<html>`, next to `<body>`, where site
rules can't see it.

**New idea 3 — zoom.** Browser zoom changes how many screen pixels make one CSS pixel. Everything we
measure is in CSS pixels (like Figma's), so the numbers stay the same at any zoom.

**Good to know.** The panel can sit on top of the element you want to hover next. Move around it (or
press Option + R twice) — hover is frozen while the mouse is on the panel.

**Try it yourself.** Open http://localhost:3000/edge, Option + R, hover the scaled card, scroll and
hover the sticky header, open the popover and hover it. Try Cmd + / Cmd − to zoom.

## Step 10 — React wrapper, instructions, Agentation, speed

**What we built.**
- `src/react.tsx` — `<Inspector />` for React/Next. Renders nothing; starts the tool in development,
  does nothing in production builds.
- `packages/inspector/README.md` — install and usage instructions.
- Both React examples now use `<Inspector />`; the Next one runs it next to `<Agentation />`.

**New idea 1 — NODE_ENV.** When a site is built for production, the build tool replaces
`process.env.NODE_ENV` with `"production"`. The wrapper checks it and stays off. We confirmed it:
in a production build of the Next site the tool is absent, even when pressing Option + R.

**New idea 2 — two tools, one page.** Clicks go to Agentation (its comment box opens), Option goes to
us (red lines). One clash found and fixed: our panel covered Agentation's comment box. Now the panel
hides while you're typing anywhere — including inside Agentation's sealed box (we look inside other
tools' shadow roots to find what's focused).

**New idea 3 — measuring speed.** We compared the page with the tool off vs on while moving the mouse
fast, on a normal CPU and a 4× slower one (like a mid-range phone):
- No dropped frames and no slow moments ("long tasks") in any case.
- The tool adds ~9 KB (gzipped) to the page in development, and nothing in production.

**Try it yourself.**
1. On http://localhost:3000, open Agentation (bottom-right), turn on the inspector (Option + R).
2. Hold Option over a card → red lines. Click the card → Agentation's comment box opens, our panel hides.
3. Type a comment → our panel stays out of the way.

## Change — Pin is now Option + P (was S)

**Why.** P for **P**in is easier to remember. And Agentation uses plain single keys when it's open
(C, F, H, L, **P** = freeze the page, **S** = send notes), so plain P or S could clash.

**Why Option + P is safe with Agentation.**
- Key presses travel from the outside in: `window` → `document` → page elements. Our tool listens on
  `window`, Agentation on `document`, so **we always hear the key first** and stop it there.
- Tested with Agentation open: with the inspector on, Option + P pins and the page never freezes, on both
  Mac (the key types "π") and Windows (Alt + P types "p"). With the inspector off, Agentation ignores
  Option/Alt + P as well, so nothing happens.

**New idea — testing assumptions.** I predicted a small gap on Windows. The test showed it doesn't exist.
Checking beats guessing.

**Update — Option + P also unpins.** Option + P on the pinned element unpins it; on any other element
the pin moves there. Esc still unpins too.

## Change — text is measured from its box (not the words)

You checked Figma: for a text box that's Fill or fixed width, Figma measures from the **box**, not from
where the words end. So the red lines now start at the element's box (the solid blue outline) — the right
gap on a card's description is **32** (the padding), not 113 (from the end of the words).

Measuring from the words is still useful sometimes (auto-width text in Figma, centred text, the visual gap
your eye sees), so it may come back later as an optional mode.

## Change — switch text measuring while holding Option

While holding **Option**: press **[** to measure text from where its words end ("hug"), and **]** to go back
to its box (the default). Each time you let go of Option, it resets to the box.

On a card's description: box mode shows **32** on the right (the padding); hug mode shows **113** (from the
end of the words to the card's edge).

**New idea — the same key, two jobs.** Without Option, **[** and **]** step to the parent/child. With Option
held they had no job, so we gave them one. The tool checks whether Option is down to decide which.

## Change — the panel shows the font you actually see

**Why.** CSS gives a *list* of fonts: "use the first one available". The panel used to show the first name in
the list, even if it wasn't available — and some entries aren't fonts at all: `-apple-system` is a keyword
meaning "the Mac's system font" (SF Pro).

**Now.**
- System keywords become real names: **SF Pro (system)** on Mac, **Segoe UI (system)** on Windows.
- Fonts that aren't installed or loaded are skipped. E.g. `"Brand Font", Georgia, serif` → **Georgia**.
- Generic families show as e.g. **Default sans-serif**.

**New idea — detecting a font.** Web pages can't ask "which font did you draw with?". So we draw a test word
on a hidden canvas twice: in "Brand Font, monospace" and in plain "monospace". Same width → Brand Font isn't
there (the browser fell back). Different width → it's there.

**Found along the way.** The plain HTML and React test sites ask for `Inter`, but it isn't installed or loaded
— the old panel wrongly said "Inter". Chrome confirms it actually draws SF Pro, which the panel now shows.


## Change: walking the red lines with arrow keys, and showing zeros

**What changed.** Holding Option now always shows four red lines, one per side, even when a distance is 0
(Card one's top, bottom and left touch the grid, so they show 0). While holding Option, the arrow keys move
a line from edge to edge: ← moves the side-to-side line leftwards, → back; ↑ / ↓ do the same up and down.

**How it picks the edges.** It starts from the container (the same box as before). It collects the edges
of the container, plus the edges of the other elements inside that container that are *in line* with the
hovered one (for ← →: they share some of its height; for ↑ ↓: some of its width). It lines them up in the
order you'd sweep past them, so each press goes to the next one. The element you've reached gets a dashed
red outline, so you can see what you're measuring to.

**Reset.** Letting go of Option, or moving to another element, takes the lines back to the container.


## Change: removed Option + arrows and Option + [ ]

These made measuring confusing. Holding Option now does one thing: four red lines from the hovered element
to its container, with 0 shown where they touch. To measure between two specific elements, pin one
(Option + P) and hover the other. Plain [ and ] (parent / child while hovering) are unchanged.

## Change: zeros hidden again when measuring to the container

Holding Option with nothing pinned hides any side that is 0, the same as pin + hover already did.
Card one now shows only 672 (its right side); top, left and bottom touch the grid, so nothing is drawn there.
New tests cover: two separate cards (only the 16 gap), a pinned title with its card hovered and the reverse
(four distances to the card's edges), hovering the pinned element itself, and hidden zero sides.

## Change: new properties panel design ("Pin only, side lines")

Picked from the mockups in docs/panel-variations.html (Round 5). What changed in the real panel:
- Header: the tag on the left ("h3"), its plain name on the right ("Heading 3").
- Sections (Typography, Spacing, Layout, Appearance) are grey bands; each property is a row with a thin column line.
- Typography: Font, Weight, Size (just the number, e.g. "15"), Color. Line height is no longer shown.
- Spacing is always shown, Margin first. All sides 0 → "0". Otherwise all four numbers in CSS order (top, right,
  bottom, left), each with a short line on the side it belongs to.
- Footer: only "Pin ⌥ P" (shows "Alt P" on Windows). [ and ] still work, they're just not listed.
- One mono font, 12px; only three text colours (values, labels, quiet text).

## Change: panel order follows what's most often off vs Figma

Spacing (Padding, Margin, Gap) → Typography (Font, Size, Weight, Color, Letter spacing) → Layout (Direction,
Align, Justify) → Appearance (Background, Radius, Border, Shadow, Opacity). Gap moved from Layout into Spacing,
like Figma's auto-layout gap sits next to padding.

## Change: pinning measures on its own

Once something is pinned (Option + P), the red lines show wherever you hover — no need to hold Option. The
properties panel stays hidden while pinned so it never covers the lines. Esc (or Option + P on the pin) unpins
and the panel comes back. With nothing pinned, holding Option still measures to the container.

## Change: Option + Shift measures to the nearest neighbour

Option alone: element → container (as before). Option + Shift: element → the closest sibling on each side
that's in line with it (no diagonals). Neighbours get a thin red outline. Full rules and edge cases:
docs/option-shift-rules.md; live cases on the Next site.

## Change: panel is read-only

Removed click-to-copy and the hover highlight on values. The mouse can still move onto the panel (hover stays
frozen there, so it doesn't jump away and long panels can scroll), but nothing in it reacts.

## Removed the Layout section (15 Dec)
- The panel no longer shows Direction, Align or Justify. Gap still shows in Spacing.
- Why: redlines checks "does it match the design?". Layout answers "how is it built?", which DevTools already covers.
- Rule of thumb for new rows: would a designer comparing the page to Figma check this?

## Design tokens in the panel (16 Dec)
- When a value comes from a design token, the panel shows `token (value)`, e.g. `ink (#18181B)`. Otherwise it shows just the value.
- How: redlines reads the page's stylesheets once and builds an index. On hover it finds the rule that wins for that element (like CSS does) and checks whether it wrote `var(--name)`.
- Only an exact `var(--name)` counts. `#fff` or `calc(var(--spacing) * 4)` count as "no token".
- Inherited values (colour, font) come from the parent that set them.
- Speed: roughly the same as before; far lighter than Scootch per element (see the chat report).

## Tailwind classes (17 Dec)
- One rule: show the name the developer typed, then the value.
  - Tailwind sites show the class (`font-bold (700)`).
  - Design-system sites show the token (`ink (#18181B)`).
  - Otherwise just the value.
- A site counts as Tailwind if its CSS contains Tailwind's internal `--tw-` variables or its banner comment.
- A class is shown only if the winning rule is that single class AND the element really has it. Otherwise it falls back to the token, then to the value.
- Padding/margin: one shared name shows `p-6 (24)`. Different names show the numbers plus a quieter second line (`py-6 px-8`).

## Removed the example sites (17 Dec)
- Deleted `examples/` (plain-html on 5173, vite-react on 5174, next-tailwind on 3000, including /edge). They were getting confusing.
- Testing now happens in `~/redlines-playground` (Tailwind v4, Tailwind v3, plain + tokens, plain with no tokens).
- The old examples are still in git history (last commit 184cfa1) if we need them again.

## On/off shortcut is now Option + R (23 Dec)
- Redlines turns on and off with **Option + R** (R for redlines). Option + I no longer does anything.
- Why: it matches the other shortcuts (Option + S for Styles, Option + P for Pin), and it's no longer one key away from Chrome's ⌘ ⌥ I (open DevTools).
- Earlier notes in this file have been updated to say Option + R.
- Safe while typing: Option + R types "®" in a text field, and redlines ignores its shortcuts while you type.

## Option + P is a simple switch (23 Dec)
- Option + P pins the hovered element. Option + P again unpins it, wherever the mouse is.
- The pin no longer jumps to another element. Before, pressing Option + P on a different element moved the pin there, which got annoying in use.
- Esc still unpins too.
- Update (later the same day): Esc no longer unpins at all. Only Option + P pins and unpins, and Esc always goes to the website (so dialogs and menus close as normal). The "Unpin · Esc" row is gone from the shortcuts list, and the pin row now says "Pin/unpin element".
