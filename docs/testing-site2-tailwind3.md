# Site #2: Vite + React · Tailwind v3 + custom tokens

Page: http://localhost:5181/ — start it with npm run dev in ~/redlines-sites/vite-react-tailwind3. Hard-refresh (⌘ ⇧ R) first.
Every test says where to go, what to do and what you should see. "Panel" means redlines' black properties panel. "[" selects the parent of what you're hovering.

## V. Tailwind v3 specifics

- [ ] **V1. Site labels**
  - Where: Top-left of the page, next to "Northwind".
  - Do: Just look.
  - Expect: Two labels: "Vite + React" and "Tailwind v3 + custom tokens".
- [ ] **V2. Custom colour tokens**
  - Where: Cards and grid (first section) → first card → the small purple word "LAYOUT".
  - Do: Hover it.
  - Expect: Panel → Color: text-brand (#4F46E5).
- [ ] **V2b. Custom muted token**
  - Where: Same card → grey line "Check padding and gaps against the design."
  - Do: Hover it.
  - Expect: Panel → Color: text-muted (#71717A).
- [ ] **V2c. Custom background token**
  - Where: Animated list section → the step with the light-blue background (it moves every 3 seconds).
  - Do: Hover the light-blue box (not the text).
  - Expect: Panel → Background: bg-brand-soft (#EEF2FF).
- [ ] **V2d. Custom radius token**
  - Where: Cards and grid → first card → title "Spacing that matches".
  - Do: Hover the title, then press [ twice to select the whole card.
  - Expect: Panel → Radius: rounded-card (16).
- [ ] **V3. Built-in classes**
  - Where: Dialog section → blue "Open dialog" button.
  - Do: Hover it.
  - Expect: Panel → Padding: py-3 (12) px-5 (20) · Background: bg-brand (#4F46E5) · Radius: rounded-lg (8) · Shadow: shadow-md.
- [ ] **V4. Colours with opacity**
  - Where: 1) Image with glass card section → the see-through card on the right.  2) Carousel → the white line "Red lines show the distance…".
  - Do: Hover each.
  - Expect: 1) Background: bg-white/10 (#FFFFFF 10%).  2) Color: text-white/80 (#FFFFFF 80%).
- [ ] **V5. Arbitrary values (written in [ ])**
  - Where: 1) ASCII photos section → small blue "EP. 05" at the top-left of the first card.  2) Edge cases → right box → tiny red "NEW" badge.  3) Parallax section → the beige background box (empty area).
  - Do: Hover each.
  - Expect: 1) Size: text-[10px] (10).  2) Size: text-[9px] (9).  3) Background: bg-[#eeede8] (#EEEDE8).
- [ ] **V6. Difference from Tailwind v4 (expected)**
  - Where: Cards and grid → first card. Do the same on site #1 (http://localhost:5180/test.html, start it with npm run dev in ~/redlines-playground).
  - Do: Hover the title, press [ twice, look at the Shadow row on both sites.
  - Expect: Site #2 (v3): shadow-sm with 1 layer. Site #1 (v4): shadow-sm with 2 layers. That difference is correct: Tailwind changed shadow-sm in v4.

## A. Button and shortcuts

- [ ] **A1. Tooltip on the round button**
  - Where: Round black button, bottom-right corner (just above Agentation's toolbar).
  - Do: Hover it and wait 1 second.
  - Expect: Tooltip "Redlines ⌥ R", with ⌥ and R in grey squares.
- [ ] **A2. Turn on**
  - Where: Same button.
  - Do: Click it.
  - Expect: It widens into a bar with 3 icons + ×. Hovering the page now shows blue outlines.
- [ ] **A3. Bar tooltips**
  - Where: The open bar.
  - Do: Move the mouse slowly across the icons.
  - Expect: Tooltips: "Styles ⌥ S", "Shortcuts", "Close". The first waits a moment, the rest appear instantly.
- [ ] **A4. Styles button**
  - Where: First icon in the bar (Styles).
  - Do: Click it, hover a card, click it again. Then refresh the page and turn redlines on.
  - Expect: Black properties panel hides, then comes back. After refreshing, your last choice is kept.
- [ ] **A5. ⌥ S shortcut**
  - Where: Anywhere on the page.
  - Do: With redlines on, press ⌥ S twice. Then turn redlines off (⌥ R) and press ⌥ S.
  - Expect: While on: the panel hides, then shows. While off: nothing happens.
- [ ] **A6. Shortcuts list**
  - Where: Second icon in the bar (keyboard).
  - Do: Click it. Press Esc. Open it again and click somewhere on the page.
  - Expect: A list of 5 shortcuts (the last is "Pin/unpin element ⌥ P", no Esc row) plus a Version row. Esc closes it; clicking elsewhere closes it.
- [ ] **A7. Close**
  - Where: × at the right end of the bar.
  - Do: Click it.
  - Expect: Outlines stop. The bar shrinks back to the round button in the same spot.
- [ ] **A8. ⌥ R shortcut**
  - Where: Anywhere on the page.
  - Do: Press ⌥ R, then ⌥ R again.
  - Expect: First press turns redlines on, second turns it off.
- [ ] **A9. Dragging**
  - Where: The round button.
  - Do: Drag it into each corner of the window. Then drag it back near Agentation's toolbar and let go.
  - Expect: It always stops 24px away from the edges. Near Agentation, it snaps back above it.
- [ ] **A10. Focus ring**
  - Where: The open redlines bar, bottom-right → its 3 buttons: Styles, Shortcuts (keyboard icon) and × Close.
  - Do: Click the Styles button with the mouse. Then click on an empty part of the page and press Tab several times until one of those 3 buttons gets selected.
  - Expect: After the mouse click: no white ring around the button. When you reach it with Tab: a white ring around it.

## B. With Agentation (the other floating toolbar, bottom-right)

- [ ] **B1. Position**
  - Where: Bottom-right corner.
  - Do: Just look.
  - Expect: The redlines button sits right above Agentation's toolbar, right edges lined up.
- [ ] **B2. Following**
  - Where: Agentation's toolbar.
  - Do: Drag it to another spot.
  - Expect: Redlines moves with it and stays above it.
- [ ] **B3. Agentation settings**
  - Where: Agentation's toolbar → settings (gear) icon.
  - Do: Open the settings, then close them.
  - Expect: The settings cover the redlines button while open. The button is still there afterwards.
- [ ] **B4. Above Agentation's markers**
  - Where: Cards and grid → any card.
  - Do: With Agentation, click a card to leave a comment and close the box. Turn redlines on and hover next to the numbered marker.
  - Expect: Redlines' black panel shows above the numbered marker.
- [ ] **B5. Below Agentation's toolbar**
  - Where: Bottom-right area.
  - Do: Hover an element near the bottom-right so redlines' panel opens near Agentation's toolbar.
  - Expect: Agentation's toolbar stays on top of redlines' panel.
- [ ] **B6. Not measuring Agentation**
  - Where: Agentation's toolbar.
  - Do: With redlines on, hover it.
  - Expect: No blue outline on Agentation's toolbar.
- [ ] **B7. Shared keys**
  - Where: Anywhere on the page, redlines on.
  - Do: Press P, then S on their own. Then ⌥ P and ⌥ S.
  - Expect: P and S do Agentation's actions. ⌥ P (pin) and ⌥ S (styles) go to redlines.

## C. Basic measuring (Cards and grid, first section)

- [ ] **C1. Outline and panel**
  - Where: First card → white text area under the purple gradient.
  - Do: Hover the empty white area.
  - Expect: Blue outline around it, a size label under it, panel → Padding: p-6 (24).
- [ ] **C2. Text values**
  - Where: First card → title "Spacing that matches".
  - Do: Hover it.
  - Expect: Panel → Size: text-lg (18) · Weight: font-semibold (600) · Color: text-ink (#18181B).
- [ ] **C3. Distance to parent**
  - Where: First card → title "Spacing that matches".
  - Do: Hover it and hold ⌥.
  - Expect: Red lines from the title to the edges of its white box, with numbers on them.
- [ ] **C4. Distance to siblings**
  - Where: First card.
  - Do: Hover the title, press [ twice (selects the card), then hold ⌥ ⇧.
  - Expect: A red line between card 1 and card 2 showing 24.
- [ ] **C5. Pin**
  - Where: First card title, then second card title.
  - Do: Hover the first title, press ⌥ P, then hover the second title. Press ⌥ P again (mouse still on the second title).
  - Expect: First title turns purple; red lines show the distance between the two titles. The second ⌥ P removes the purple and does NOT pin the second title.
- [ ] **C6. Responsive columns**
  - Where: The whole Cards section.
  - Do: Drag the browser window narrower: to about 900px wide, then about 600px.
  - Expect: 3 columns → 2 → 1. Outlines still fit the cards after each change.

## D. Layout cases

- [ ] **D1. Overlapping cards**
  - Where: Overlapping cards section → blue, yellow and green cards.
  - Do: Hover the visible part of each.
  - Expect: The card you see on top gets the outline. Each one is 224 × 160.
- [ ] **D2. Badge outside its box**
  - Where: Same section → small black circle "3" at the top-right corner of the dashed box.
  - Do: Hover it.
  - Expect: Outline 32 × 32, sticking out of the dashed box.
- [ ] **D3. Overlapping circles**
  - Where: Same section → row of grey circles A B C D E.
  - Do: Hover B and hold ⌥ ⇧.
  - Expect: Red lines between B and its neighbours. Write down the number shown (they overlap by 16px).
- [ ] **D4. Sticky header**
  - Where: Top header bar (Northwind).
  - Do: Scroll halfway down, then hover the header.
  - Expect: Outline sits on the header at the top of the screen.
- [ ] **D5. Dropdown**
  - Where: Header → "Account" button (top-right).
  - Do: Click it, then hover "Settings" in the menu.
  - Expect: "Settings" gets outlined and the panel shows its values.
- [ ] **D6. Scrollable box**
  - Where: Scrollable box section.
  - Do: Scroll inside the box, hover a message, then hover the "#design-review" title at its top.
  - Expect: Outlines are in the right place after scrolling.
- [ ] **D7. Fixed pill**
  - Where: Black pill "Fixed · bottom-6 left-6", bottom-left corner.
  - Do: Hover a big empty part of the page first, then move to the pill.
  - Expect: The pill gets outlined (195 × 36). The panel never blocks you.

## E. Movement and animation

- [ ] **E1. Carousel**
  - Where: Carousel section.
  - Do: Click the › arrow, hover the slide while it moves and after it stops.
  - Expect: The outline matches the slide you see.
- [ ] **E2. Growing progress bar**
  - Where: Animated list → thin blue bar under the highlighted step.
  - Do: Hover it while it fills.
  - Expect: The width in the size label grows.
- [ ] **E3. Fade-in text**
  - Where: "Text appearing on scroll" (green block).
  - Do: Scroll up so it's out of view, then slowly back. Hover where "58%" appears: before, during and after.
  - Expect: The outline follows the column as it slides up.
- [ ] **E4. Tilting card**
  - Where: "Cards that tilt on hover" → any green card.
  - Do: Hover it.
  - Expect: The outline is a straight box around the tilted card.
- [ ] **E5. Parallax**
  - Where: Parallax section (big headphones).
  - Do: Hover the orange "Host one" photo and scroll slowly.
  - Expect: The outline stays on the photo as it moves.
- [ ] **E6. Pin while moving**
  - Where: Same orange photo.
  - Do: Hover it, press ⌥ P, then keep scrolling.
  - Expect: The purple outline stays on the photo.
- [ ] **E7. Loading screen**
  - Where: "Replay loading" button, bottom-left.
  - Do: Click it, quickly press ⌥ R, hover the headphones on the loading screen.
  - Expect: Write down what happens (no expected result yet).

## F. Transforms and units

- [ ] **F1. Scaled boxes**
  - Where: "Scaled and rotated" → boxes "scale-75" and "scale-125".
  - Do: Hover each.
  - Expect: 72 × 72 and 120 × 120.
- [ ] **F2. Rotated boxes**
  - Where: Same section → "rotate-12", "-rotate-45", "skew-x-12".
  - Do: Hover each.
  - Expect: A straight rectangle around the tilted shape. "-rotate-45" shows about 136 × 136.
- [ ] **F3. Hover animation**
  - Where: Same section → black "hover me" box.
  - Do: Hover it.
  - Expect: The outline grows and turns with it.
- [ ] **F4. Mixed units**
  - Where: "Mixed units and responsive classes" → first two white boxes.
  - Do: Hover each.
  - Expect: Box 1 → Padding 24 on all sides (1.5rem). Box 2 → Padding 12 top/bottom, 32 left/right (2em).
- [ ] **F5. Responsive padding**
  - Where: Same section → box "p-4 text-sm, md:p-10 md:text-lg".
  - Do: Hover it with the window narrow (under 768px), then wide.
  - Expect: Narrow: Padding p-4 (16), Size text-sm (14). Wide: md:p-10 (40), md:text-lg (18).

## G. Edge cases (section "Edge cases")

- [ ] **G1. Long text**
  - Where: Left white box with the long text.
  - Do: Hover it.
  - Expect: The outline wraps all the text; nothing sticks out.
- [ ] **G2. Tiny elements**
  - Where: Right box → top row: black dot, green dot, horizontal line, vertical line.
  - Do: Hover each.
  - Expect: 4 × 4, 8 × 8, 64 × 1, 1 × 16.
- [ ] **G3. Icons**
  - Where: Right box → the four magnifier icons.
  - Do: Hover each.
  - Expect: 12 × 12, 16 × 16, 20 × 20, 24 × 24.
- [ ] **G4. Cut-off text**
  - Where: Right box → last line ending in "…".
  - Do: Hover it.
  - Expect: The width is the box's width, not the full sentence.

## H. Canvas, SVG and effects

- [ ] **H1. ASCII photo**
  - Where: ASCII photos → a coloured photo inside a card.
  - Do: Hover it.
  - Expect: Label "canvas", one box for the whole photo (expected).
- [ ] **H2. Wire**
  - Where: "Wire that lights up with scroll" → the blue wavy line on the right.
  - Do: Hover it.
  - Expect: Label "path", one tall box (expected).
- [ ] **H3. Pixel footer**
  - Where: Very bottom of the page → the coloured pixels, then the "YouTube" link under them.
  - Do: Hover each.
  - Expect: Pixels: one "canvas" box. YouTube: a normal outline.
- [ ] **H4. Glass card**
  - Where: Image with glass card → the see-through card.
  - Do: Hover it.
  - Expect: Background: bg-white/10 (#FFFFFF 10%). Write down whether the blur shows in the panel.
- [ ] **H5. Changing height**
  - Where: Same section → → arrow under the card.
  - Do: Hover the card, click →, hover again.
  - Expect: The card's height changes and the size label updates.
- [ ] **H6. Small round buttons**
  - Where: Same section → round ← → buttons and the dots.
  - Do: Hover each.
  - Expect: Buttons 44 × 44, dots 12 × 12.

## I. Dialog

- [ ] **I1. Inside a dialog**
  - Where: Dialog section → "Open dialog" button.
  - Do: Click it, hover inside the white dialog, then hover the dark area.
  - Expect: Inside the dialog: normal outlines. On the dark area: no outline; the panel (bottom-left) shows "dialog::backdrop" with Background: backdrop:bg-black/40 (#000000 40%).
- [ ] **I2. Button while dialog is open**
  - Where: Redlines bar, bottom-right.
  - Do: With the dialog open, click Styles and Close.
  - Expect: Both work.
- [ ] **I3. Esc goes to the dialog**
  - Where: Inside the open dialog → "Delete" button.
  - Do: Hover it, press ⌥ P (it turns purple), then press Esc.
  - Expect: The dialog closes straight away. Redlines doesn't use Esc anymore; unpin with ⌥ P.

## J. Zoom and feel

- [ ] **J1. Browser zoom**
  - Where: Cards and grid → first card title.
  - Do: Zoom with ⌘ + / ⌘ − to 50%, 90%, 125% and 200%. At each, hover the title and hold ⌥.
  - Expect: Outlines and red lines line up with the title at every zoom.
- [ ] **J3. Smoothness**
  - Where: Parallax section, pixel footer, Animated list.
  - Do: Move the mouse around quickly with redlines on.
  - Expect: No lag or stutter.

## K. Browsers

- [ ] **K1. Chrome**
  - Where: Everything above.
  - Do: Run all groups in Chrome.
  - Expect: All pass.
- [ ] **K2. Safari**
  - Where: Same page in Safari.
  - Do: Run groups V, A, C, E and I.
  - Expect: All pass.
