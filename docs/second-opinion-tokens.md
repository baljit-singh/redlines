# Second opinion wanted: design tokens vs Tailwind classes in an inspector panel

You haven't seen this project before, so this brief explains everything you need. Please give an honest, opinionated recommendation on the questions at the end.

---

## 1. What the tool is

**redlines** is a small, dev-only npm package: an element inspector that runs on your own website while you develop it on localhost.

- **Hover** any element to see an outline, its size, and a properties panel.
- **Hold Option** to see red distance lines to the container around it, like Figma's Option-to-measure.
- **Option + Shift** shows the gaps to the nearest neighbours.
- It works with **any framework**: React, Vue, Svelte, Astro or plain HTML. It has no dependencies, renders inside a Shadow DOM, and is off in production.

**Who it's for:**
- Mainly **designers doing design QA**: "does the built page match the Figma file?"
- Also **design engineers**.
- Front-end developers get it as a side benefit, since they already have DevTools.

The guiding rule for the panel is: *show only what a designer comparing the page to Figma would check.* It is deliberately **not** a DevTools clone.

**Positioning:**
> Inspect your site while you build. Hover any element to see its size, spacing, type and colours. Hold Option to see the space between elements with red lines, like in Figma. Runs in development, on localhost.

It's designed to work **alongside Agentation** (agentation.com), a tool for leaving comments for AI agents: check with redlines, report with Agentation.

## 2. The panel today

A dark, monospaced, read-only table. Numbers are in px without the unit, like Figma.

```
h1                       Heading 1
SPACING
Padding   0
Margin    24 0 0 0        (four numbers, each with a small mark showing its side)
Gap       16              (only for flex/grid)
TYPOGRAPHY                (only for elements that hold text)
Font      Inter
Size      60
Weight    700
Color     ■ #18181B
Letter spacing  -1.5
APPEARANCE
Background ■ #4F46E5
Radius    8
Border    1 solid #E5E5E5
Shadow    #0000001A 0px 1px 3px 0px,   (one layer per line)
          #0000001A 0px 1px 2px -1px
Opacity   80%
```

## 3. What we just added: design tokens

**Rule:**
- If the value comes from a design token, show **`token (value)`**, e.g. `ink (#18181B)`, `radius-lg (8)`.
- If not, show just the value.

**How it works:**
- redlines reads the page's stylesheets **once** and builds an index.
- On hover, it works out which CSS rule **actually wins** for that element: specificity, source order, `!important`, cascade layers, active `@media` rules, and inheritance from parents for colour and font.
- It then checks whether that rule wrote exactly `var(--name)`.

**What this gets right, compared with matching by value:**
- Two tokens with the same value: it reports the one the code used.
- Unusual token names work.
- A hard-coded `#fff` is correctly shown as **not** a token, even if `--white: #fff` exists.

**What doesn't count as a token:**
- Anything that isn't a bare `var(--x)`, such as `calc(var(--spacing) * 6)`. If unsure, it shows no token, never a wrong one.

**Speed, measured:**
- The one-time stylesheet scan takes **~3 ms** on desktop.
- Each hover costs about **+0.4 ms** compared with before tokens were added.
- That's roughly **20–40× less work per element than Scootch**, though Scootch's panel does more (editable fields and comments).

### What it shows on a Tailwind v4 test page

The heading has `class="mt-6 text-5xl font-bold tracking-tight md:text-6xl"`, and the window is wider than 768px:

```
Margin   24 0 0 0                 ← no token: Tailwind writes mt-6 as calc(var(--spacing) * 6)
Font     font-sans (SF Pro (system))
Size     text-6xl (60)            ← the md: rule wins at this width, so 60px
Weight   font-weight-bold (700)
Color    color-ink (#18181B)      ← --color-ink is a custom token in @theme, inherited from a parent
Letter spacing  tracking-tight (-1.5)
```

### What it shows on a plain-CSS test page with CSS-variable tokens

```
Padding  space-6 (24 24 24 24)    ← only because all four sides use the same token
Margin   24 0 16 0                ← no token shown: written as margin: var(--space-6) 0 var(--space-4)
Size     fs-display (56)
Color    ink (#18181B)
Background  accent (#E11D48)
```

## 4. How Scootch (scootch.dev), a comparable tool, does it

Scootch is a React-based, dev-only inspector **and editor**: you can tweak values, then leave notes for an AI agent.

**How it finds tokens** (from its README):
- It reads every CSS custom property in the stylesheets and groups them by **name prefix**:
  - spacing: `--space-`, `--spacing-`
  - font size: `--text-`, `--font-size-`
  - radius: `--radius-`, `--rounded-`
  - weight, tracking and so on;
  - colour: any token whose value is a colour.
- **Type classes** (classes like `.text-body` that set the font) count as text styles.
- Teams with other naming pass their own prefixes as a prop.

**What we observed in its panel:**
- **Colours:** the token name **replaces** the hex (`ink`, `accent`, `color-brand`). The hex is only visible when there's no token.
- **Type:** it shows a **type class** as the text style (`.text-5xl`). On the Tailwind heading it showed `.text-5xl` even though `md:text-6xl` is what applies (the size field says 60). A broken-link icon next to it seems to mean "class present but not matching".
- **Spacing:** padding and margin are shown as a **box-model diagram of numbers**. Numbers backed by a token are coloured **purple**, but the token **name is not shown** in the panel.
- **The header** shows the element as a selector: `h1.mt-6.text-5xl`, the tag plus its first two classes.
- It showed **no token for weight** (700, greyed) even though Tailwind v4's `font-bold` uses `var(--font-weight-bold)`.
  - The reason: Scootch treats the type class as a **text style**, like a Figma text style, and greys out the values inside it.
  - A **"Detach"** button (Figma's "detach style") breaks it apart. After that, weight, size and letter spacing each show their own token.
  - Detaching records a change note for the AI agent; it is an editing tool.
- On an **inherited** colour (the h1 has no colour of its own; it inherits `text-ink` from a wrapper), a link icon says *"Use --color-ink: it has the same value"*.
  - Here Scootch **matches by value** and offers to apply the token directly, like Figma's "apply variable".
  - redlines is read-only, so there's nothing to detach or apply. But the insight behind it, "this value matches a token the code isn't using", could become a read-only QA hint.

## 5. The tension

1. **Tokens vs Tailwind classes.**
   - On Tailwind projects, people think in **class names** (`font-bold`, `text-ink`, `md:text-6xl`, `mt-6`), but redlines shows **token names** (`font-weight-bold`, `color-ink`, `text-6xl`, and nothing for `mt-6`).
   - Showing classes on Tailwind pages and tokens elsewhere would mean two vocabularies, which may confuse users.
   - **The owner currently leans towards tokens only, everywhere.**
2. **Tailwind spacing has no token.** All of Tailwind v4's spacing utilities use one `--spacing` base with `calc()`. With tokens only, Tailwind users get token names for colour, type, radius and letter spacing, but **never for padding, margin or gap**.
3. **Padding and margin layout.**
   - Each side can use a different token, or none.
   - The current rule (show a token only if all four sides share it) loses information.
   - Showing a token per side would need a different layout. Options:
     - one line per side when tokens differ;
     - tokens inside the four-side display;
     - Scootch's approach: no names, just a highlight on token-backed numbers.

## 6. Questions for you

1. **Tokens only, classes only, or both?** What would you show on a Tailwind project, and why? Is "one vocabulary everywhere" worth losing class names on Tailwind projects?
2. **Should padding and margin show token names at all?**
   - Scootch only highlights them; it doesn't name them.
   - Is a name like `space-6` useful to a designer comparing against Figma, where spacing is just a number (Figma variables do have names, though)?
   - If yes, what layout would you use when sides differ?
3. **Token first or value first?** We chose `token (value)` so the token is prominent for design-system teams. Scootch hides the hex for colours entirely. Any concerns with our order?
4. **The Tailwind spacing gap:** accept "numbers only", show something like `spacing × 6`, or something else?
5. **A "matches a token but doesn't use it" hint?** For hard-coded values that equal an existing token, e.g. `#fff` while `--white` exists.
   - Is it useful for design QA, or just noise? Real codebases mix tokens and hard-coded values a lot.
   - If useful, how loud should it be?
   - (Parked for later, but we'd value an opinion.)
6. **Anything we're missing** about how designers or design engineers actually use tokens during QA?

Please answer each question briefly with a clear recommendation, then add anything else you'd do differently.
