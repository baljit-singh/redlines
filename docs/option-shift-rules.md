# Measuring rules: Option vs Option + Shift

Try every case live on the Next + Tailwind test site (localhost:3000), section **"Option + Shift: nearest neighbour"**.
Each case there says what you should see.

## The three ways to measure

| You do | It measures | Example |
|---|---|---|
| Hold **Option** | Hovered element → its **container** (the parent, or the first ancestor bigger than it) | Card one → **672** to the grid's right edge |
| Hold **Option + Shift** | Hovered element → its **nearest neighbour** on each side | Card one → **16** to Card two |
| **Pin** something (Option + P), then hover | Pinned element ↔ hovered element (no keys held) | Card one pinned, hover Card three → **352** |

Adding or releasing Shift while Option is held switches instantly. A pin wins over Shift.

## Option + Shift, rule by rule

### 1. Neighbours are siblings
Only elements in the **same parent** count, e.g. the other cards in the grid or the subtext under a title in the
same card.

**Invisible wrappers are skipped:** if the element sits inside a wrapper that's exactly the same size (common
in React components), it steps up through it and uses the wrapper's neighbours instead (test case 9, and
Case 1's row of boxes). A wrapper that's bigger (padding, background) is a real container and stops it
(test case 7). Use a pin for those.

### 2. "In line" — no diagonals
Imagine extending the hovered element's top and bottom edges sideways across the page, like a horizontal band.
A neighbour to the **left or right** only counts if it touches that band (it shares at least some of the same
height). Same idea up and down: extend the left and right edges into a vertical band; a neighbour **above or
below** must touch it.

```
      ┌───┐  ← above: inside the vertical band ✓
      └───┘
┌───┐ ┌───┐ ┌───┐
│ L │ │ ● │ │ R │   ← L and R are inside the horizontal band ✓
└───┘ └───┘ └───┘
                  ┌───┐
                  │ D │  ← diagonal: in neither band ✗ (ignored)
                  └───┘
```

Sharing **part** of the band is enough (test case 4): the red line is drawn through the part they share.

### 3. Closest on each side
On each side (left, right, up, down) only the **closest** neighbour is measured. In a row A B C, hovering A shows
the gap to B only — C is further away on the same side (test case 1). So you see at most **four** numbers.

### 4. When a side shows nothing
- **No neighbour on that side** — nothing drawn (most elements only show one or two gaps).
- **Gap is 0** (they touch) — hidden, like every other 0 (test case 5).
- **Neighbour overlaps** the element (negative margin, stacked layers) — skipped (test case 6).
- **Neighbour has no box** (`display: contents`, or not rendered) — skipped.
- **Nothing in line at all** (test cases 3, 7) — the whole measurement is empty. Release Shift to see container
  distances, or use a pin.

### 5. What you see
- One red line + number per side that has a neighbour.
- Each neighbour being measured to gets a thin red outline.
- The properties panel hides while measuring (same as Option alone).

## Edge cases to know about

| Situation | What happens | Why |
|---|---|---|
| Wrapped row (flex-wrap) — item at the end of row 1 vs first item of row 2 | Not measured (test case 8) | They're diagonal |
| Text inside a card next to a sibling card | Not measured | Different parents — measure card to card instead, or pin |
| Absolutely positioned overlays / tooltips as siblings | Measured if in line and not overlapping | They're still siblings in the code |
| Very wide sibling far below | Measured "down" if it's the closest in the vertical band | Distance only, not "visually related" |
| Windows: **Alt + Shift** | On many Windows setups this also switches the keyboard language | Not handled yet — decide before launch (e.g. use Alt + Ctrl on Windows) |

## Open questions for you
1. Should Option + Shift fall back to container distances on sides with no neighbour, instead of showing nothing?
2. With Option + Shift available, is pinning still needed? (Kept for now: it's the only way to measure between
   elements in different parents.)
3. Windows: change the modifier, or leave it?
