# Sites to test

The same locked test page, built 12 ways. Phase 1 (1–8) is React, tested with Agentation. Phase 2 (9–12) has no Agentation (it only supports React).

| # | Framework | Styling | Status |
|---|---|---|---|
| 1 | Vite + React | Tailwind v4 + custom tokens | ✅ Done |
| 2 | Vite + React | Tailwind v3 + custom tokens (tailwind.config.js) | ✅ Done |
| 3 | Vite + React | Design tokens as CSS variables, no Tailwind | ✅ Done |
| 4 | Vite + React | Raw CSS, no tokens | ✅ Done |
| 5 | Vite + React | styled-components (styles in JavaScript) | ✅ Done |
| 6 | Vite + React | shadcn/ui (Tailwind + bg-primary, text-muted-foreground…) | ✅ Done |
| 7 | Next.js | Tailwind v4 + custom tokens | ✅ Done |
| 8 | Next.js | CSS Modules (scrambled class names) | Built · robot 53/53 · your 8 checks pending |
| 9 | Astro | Tailwind v4 + custom tokens | To do |
| 10 | Astro | Raw CSS | To do |
| 11 | Plain HTML | Tailwind v4 (from a CDN) | To do |
| 12 | Plain HTML | Raw CSS | To do |

# Testing checklist

Things to check during browser and platform testing.

## Shortcuts on Windows

- [ ] **Firefox on Windows: Alt + S.** Firefox uses it to open the History menu. Check that redlines' Styles shortcut wins and the menu doesn't open.
- [ ] **Chrome and Edge on Windows: pages with `accesskey="s"`.** On these browsers Alt + S presses a page's button that has `accesskey="s"`. Check what happens on such a page. The same applies to `accesskey="r"` (Alt + R) and `accesskey="p"` (Alt + P).

# Test page: Vite + React, Tailwind v4 + custom tokens

Page: http://localhost:5180/test.html. Hard-refresh (⌘ ⇧ R) before starting.
Mark each one ✅ works / ❌ broken (add a note or screenshot).

## A. Button and shortcuts

- [ ] A1. Hover the round button: tooltip "Redlines ⌥ R" with grey key squares, after a short delay.
- [ ] A2. Click it: redlines turns on and the bar opens (Styles, Shortcuts, Close).
- [ ] A3. Move between the bar buttons: tooltips "Styles ⌥ S", "Shortcuts", "Close" show instantly after the first.
- [ ] A4. Click Styles: the properties panel hides. Click again: it shows. Refresh: your choice is remembered.
- [ ] A5. ⌥ S does the same as A4. With redlines off, ⌥ S does nothing.
- [ ] A6. Click Shortcuts: the list has 6 rows plus Version. Esc or a click elsewhere closes it.
- [ ] A7. Click Close: redlines turns off and the bar shrinks back to the round button.
- [ ] A8. ⌥ R turns redlines on and off from the keyboard.
- [ ] A9. Drag the button into every corner: it always stops 24px from the edges. Drop it near home: it snaps back.
- [ ] A10. Clicking a bar button with the mouse shows no white focus ring. Tab to it with the keyboard: the ring shows.

## B. With Agentation

- [ ] B1. The redlines button sits just above Agentation's toolbar, lined up with it.
- [ ] B2. Drag Agentation: redlines follows.
- [ ] B3. Open Agentation's settings: they cover the redlines button (it stays visible, just behind them).
- [ ] B4. Place an Agentation comment, then hover near it with redlines on: redlines' outlines and panel stay above Agentation's markers.
- [ ] B5. Agentation's toolbar and comment box stay above redlines' panel.
- [ ] B6. Hovering Agentation's own toolbar doesn't get outlined by redlines.
- [ ] B7. Plain P and S still work for Agentation while redlines is on. ⌥ P and ⌥ S go to redlines.

## C. Basic measuring (Cards and grid)

- [ ] C1. Hover a card: outline, size and the properties panel show. The values match the classes (p-6, rounded-card, shadow-sm).
- [ ] C2. Custom tokens show by name: `text-brand`, `rounded-card`, `text-muted`.
- [ ] C3. Hold ⌥: the distance to the parent shows.
- [ ] C4. Hold ⌥ ⇧: the distance to neighbouring cards shows (24px gap).
- [ ] C5. ⌥ P on a card pins it, then hover another card: the distance between them shows. ⌥ P again unpins.
- [ ] C6. Make the window narrower than md and lg: 1 → 2 → 3 columns, and the measurements update.

## D. Layout cases

- [ ] D1. Overlapping cards: each card can be hovered, the front one wins, and sizes are right.
- [ ] D2. The "3" badge hanging off the corner: outline and size are correct outside its parent.
- [ ] D3. Avatars with negative margins: hold ⌥ ⇧ to check the overlap between them.
- [ ] D4. Sticky header: scroll, then hover it. The outline stays on it.
- [ ] D5. Account dropdown: open it and hover a menu item.
- [ ] D6. Scrollable box: scroll it, then hover a message and the sticky "#design-review" title inside it.
- [ ] D7. Fixed pill at the bottom left: hover it while scrolling.

## E. Movement and animation

- [ ] E1. Carousel: click the arrows, then hover a slide. Hover during the slide animation.
- [ ] E2. Animated list: hover the progress bar while it fills. Its width updates as it grows.
- [ ] E3. Text appearing on scroll: hover a number before it appears, while it fades in, and after.
- [ ] E4. Tilt cards: hover a card. The outline follows the rotated card.
- [ ] E5. Parallax: scroll slowly and hover the headphones and photos while they move.
- [ ] E6. Pin a moving element (⌥ P), then keep scrolling. The pin stays on it.
- [ ] E7. Click "Replay loading", turn redlines on during the loading screen, and hover.

## F. Transforms and units

- [ ] F1. scale-75 and scale-125: the size shown is the size on screen.
- [ ] F2. rotate-12, -rotate-45, skew-x-12: the outlines make sense.
- [ ] F3. "hover me" box: it grows and turns. The measurements follow.
- [ ] F4. Mixed units: 50%, 40vw, 1.5rem, 2em and 40ch. Check what the panel shows for each.
- [ ] F5. The p-4 / md:p-10 box: resize across md. The padding and text size change.

## G. Edge cases

- [ ] G1. Long unbroken text: the outline and size are right.
- [ ] G2. Tiny dot (4px), 1px lines, 9px "NEW" badge: each can be hovered and measured.
- [ ] G3. Icons at 12, 16, 20 and 24px: the sizes are right.
- [ ] G4. Text cut off with "…": the size is the visible box.

## H. Canvas, SVG and effects

- [ ] H1. ASCII photos: one "canvas" box per photo (expected).
- [ ] H2. Wire: shows "path" with the whole wire's box (expected).
- [ ] H3. Pixel footer: one "canvas" box (expected). The footer links below it measure normally.
- [ ] H4. Glass card: the panel shows its translucent background (bg-white/10) and blur.
- [ ] H5. Switch quotes: the card's height changes and the measurements update.
- [ ] H6. Hover the round arrow buttons and dots with see-through borders.

## I. Dialog

- [ ] I1. Open the dialog, then hover inside it. Redlines shows above the dialog and its dark backdrop.
- [ ] I2. The redlines button still works while the dialog is open.
- [ ] I3. Pin something inside the dialog (⌥ P), then press Esc: the dialog closes. Redlines no longer uses Esc.

## J. Screens, zoom and speed

- [ ] J1. Repeat a few checks at browser zoom 50%, 90%, 125% and 200%.
- [ ] J2. Phone size (Chrome DevTools device mode, e.g. iPhone 14).
- [ ] J3. Speed: hovering feels instant everywhere, especially over the parallax, the pixel footer and while animations run.
- [ ] J4. Speed numbers: compare against the current version on desktop and a throttled phone (Claude measures and reports these).

## K. Browsers

- [ ] K1. Chrome: everything above.
- [ ] K2. Safari: A, C, E and I.
- [ ] K3. Firefox: A, C, E and I.
