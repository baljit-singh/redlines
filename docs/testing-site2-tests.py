# (id, title, where, do, expect)
T = {}
T['V. Tailwind v3 specifics'] = [
('V1','Site labels','Top-left of the page, next to "Northwind".','Just look.','Two labels: "Vite + React" and "Tailwind v3 + custom tokens".'),
('V2','Custom colour tokens','Cards and grid (first section) → first card → the small purple word "LAYOUT".','Hover it.','Panel → Color: text-brand (#4F46E5).'),
('V2b','Custom muted token','Same card → grey line "Check padding and gaps against the design."','Hover it.','Panel → Color: text-muted (#71717A).'),
('V2c','Custom background token','Animated list section → the step with the light-blue background (it moves every 3 seconds).','Hover the light-blue box (not the text).','Panel → Background: bg-brand-soft (#EEF2FF).'),
('V2d','Custom radius token','Cards and grid → first card → title "Spacing that matches".','Hover the title, then press [ twice to select the whole card.','Panel → Radius: rounded-card (16).'),
('V3','Built-in classes','Dialog section → blue "Open dialog" button.','Hover it.','Panel → Padding: py-3 (12) px-5 (20) · Background: bg-brand (#4F46E5) · Radius: rounded-lg (8) · Shadow: shadow-md.'),
('V4','Colours with opacity','1) Image with glass card section → the see-through card on the right.  2) Carousel → the white line "Red lines show the distance…".','Hover each.','1) Background: bg-white/10 (#FFFFFF 10%).  2) Color: text-white/80 (#FFFFFF 80%).'),
('V5','Arbitrary values (written in [ ])','1) ASCII photos section → small blue "EP. 05" at the top-left of the first card.  2) Edge cases → right box → tiny red "NEW" badge.  3) Parallax section → the beige background box (empty area).','Hover each.','1) Size: text-[10px] (10).  2) Size: text-[9px] (9).  3) Background: bg-[#eeede8] (#EEEDE8).'),
('V6','Difference from Tailwind v4 (expected)','Cards and grid → first card. Do the same on site #1 (http://localhost:5180/test.html, start it with npm run dev in ~/redlines-playground).','Hover the title, press [ twice, look at the Shadow row on both sites.','Site #2 (v3): shadow-sm with 1 layer. Site #1 (v4): shadow-sm with 2 layers. That difference is correct: Tailwind changed shadow-sm in v4.'),
]
T['A. Button and shortcuts'] = [
('A1','Tooltip on the round button','Round black button, bottom-right corner (just above Agentation\'s toolbar).','Hover it and wait 1 second.','Tooltip "Redlines ⌥ R", with ⌥ and R in grey squares.'),
('A2','Turn on','Same button.','Click it.','It widens into a bar with 3 icons + ×. Hovering the page now shows blue outlines.'),
('A3','Bar tooltips','The open bar.','Move the mouse slowly across the icons.','Tooltips: "Styles ⌥ S", "Shortcuts", "Close". The first waits a moment, the rest appear instantly.'),
('A4','Styles button','First icon in the bar (Styles).','Click it, hover a card, click it again. Then refresh the page and turn redlines on.','Black properties panel hides, then comes back. After refreshing, your last choice is kept.'),
('A5','⌥ S shortcut','Anywhere on the page.','With redlines on, press ⌥ S twice. Then turn redlines off (⌥ R) and press ⌥ S.','While on: the panel hides, then shows. While off: nothing happens.'),
('A6','Shortcuts list','Second icon in the bar (keyboard).','Click it. Press Esc. Open it again and click somewhere on the page.','A list of 5 shortcuts (the last is "Pin/unpin element ⌥ P", no Esc row) plus a Version row. Esc closes it; clicking elsewhere closes it.'),
('A7','Close','× at the right end of the bar.','Click it.','Outlines stop. The bar shrinks back to the round button in the same spot.'),
('A8','⌥ R shortcut','Anywhere on the page.','Press ⌥ R, then ⌥ R again.','First press turns redlines on, second turns it off.'),
('A9','Dragging','The round button.','Drag it into each corner of the window. Then drag it back near Agentation\'s toolbar and let go.','It always stops 24px away from the edges. Near Agentation, it snaps back above it.'),
('A10','Focus ring','The open redlines bar, bottom-right → its 3 buttons: Styles, Shortcuts (keyboard icon) and × Close.','Click the Styles button with the mouse. Then click on an empty part of the page and press Tab several times until one of those 3 buttons gets selected.','After the mouse click: no white ring around the button. When you reach it with Tab: a white ring around it.'),
]
T['B. With Agentation (the other floating toolbar, bottom-right)'] = [
('B1','Position','Bottom-right corner.','Just look.','The redlines button sits right above Agentation\'s toolbar, right edges lined up.'),
('B2','Following','Agentation\'s toolbar.','Drag it to another spot.','Redlines moves with it and stays above it.'),
('B3','Agentation settings','Agentation\'s toolbar → settings (gear) icon.','Open the settings, then close them.','The settings cover the redlines button while open. The button is still there afterwards.'),
('B4','Above Agentation\'s markers','Cards and grid → any card.','With Agentation, click a card to leave a comment and close the box. Turn redlines on and hover next to the numbered marker.','Redlines\' black panel shows above the numbered marker.'),
('B5','Below Agentation\'s toolbar','Bottom-right area.','Hover an element near the bottom-right so redlines\' panel opens near Agentation\'s toolbar.','Agentation\'s toolbar stays on top of redlines\' panel.'),
('B6','Not measuring Agentation','Agentation\'s toolbar.','With redlines on, hover it.','No blue outline on Agentation\'s toolbar.'),
('B7','Shared keys','Anywhere on the page, redlines on.','Press P, then S on their own. Then ⌥ P and ⌥ S.','P and S do Agentation\'s actions. ⌥ P (pin) and ⌥ S (styles) go to redlines.'),
]
T['C. Basic measuring (Cards and grid, first section)'] = [
('C1','Outline and panel','First card → white text area under the purple gradient.','Hover the empty white area.','Blue outline around it, a size label under it, panel → Padding: p-6 (24).'),
('C2','Text values','First card → title "Spacing that matches".','Hover it.','Panel → Size: text-lg (18) · Weight: font-semibold (600) · Color: text-ink (#18181B).'),
('C3','Distance to parent','First card → title "Spacing that matches".','Hover it and hold ⌥.','Red lines from the title to the edges of its white box, with numbers on them.'),
('C4','Distance to siblings','First card.','Hover the title, press [ twice (selects the card), then hold ⌥ ⇧.','A red line between card 1 and card 2 showing 24.'),
('C5','Pin','First card title, then second card title.','Hover the first title, press ⌥ P, then hover the second title. Press ⌥ P again (mouse still on the second title).','First title turns purple; red lines show the distance between the two titles. The second ⌥ P removes the purple and does NOT pin the second title.'),
('C6','Responsive columns','The whole Cards section.','Drag the browser window narrower: to about 900px wide, then about 600px.','3 columns → 2 → 1. Outlines still fit the cards after each change.'),
]
T['D. Layout cases'] = [
('D1','Overlapping cards','Overlapping cards section → blue, yellow and green cards.','Hover the visible part of each.','The card you see on top gets the outline. Each one is 224 × 160.'),
('D2','Badge outside its box','Same section → small black circle "3" at the top-right corner of the dashed box.','Hover it.','Outline 32 × 32, sticking out of the dashed box.'),
('D3','Overlapping circles','Same section → row of grey circles A B C D E.','Hover B and hold ⌥ ⇧.','Red lines between B and its neighbours. Write down the number shown (they overlap by 16px).'),
('D4','Sticky header','Top header bar (Northwind).','Scroll halfway down, then hover the header.','Outline sits on the header at the top of the screen.'),
('D5','Dropdown','Header → "Account" button (top-right).','Click it, then hover "Settings" in the menu.','"Settings" gets outlined and the panel shows its values.'),
('D6','Scrollable box','Scrollable box section.','Scroll inside the box, hover a message, then hover the "#design-review" title at its top.','Outlines are in the right place after scrolling.'),
('D7','Fixed pill','Black pill "Fixed · bottom-6 left-6", bottom-left corner.','Hover a big empty part of the page first, then move to the pill.','The pill gets outlined (195 × 36). The panel never blocks you.'),
]
T['E. Movement and animation'] = [
('E1','Carousel','Carousel section.','Click the › arrow, hover the slide while it moves and after it stops.','The outline matches the slide you see.'),
('E2','Growing progress bar','Animated list → thin blue bar under the highlighted step.','Hover it while it fills.','The width in the size label grows.'),
('E3','Fade-in text','"Text appearing on scroll" (green block).','Scroll up so it\'s out of view, then slowly back. Hover where "58%" appears: before, during and after.','The outline follows the column as it slides up.'),
('E4','Tilting card','"Cards that tilt on hover" → any green card.','Hover it.','The outline is a straight box around the tilted card.'),
('E5','Parallax','Parallax section (big headphones).','Hover the orange "Host one" photo and scroll slowly.','The outline stays on the photo as it moves.'),
('E6','Pin while moving','Same orange photo.','Hover it, press ⌥ P, then keep scrolling.','The purple outline stays on the photo.'),
('E7','Loading screen','"Replay loading" button, bottom-left.','Click it, quickly press ⌥ R, hover the headphones on the loading screen.','Write down what happens (no expected result yet).'),
]
T['F. Transforms and units'] = [
('F1','Scaled boxes','"Scaled and rotated" → boxes "scale-75" and "scale-125".','Hover each.','72 × 72 and 120 × 120.'),
('F2','Rotated boxes','Same section → "rotate-12", "-rotate-45", "skew-x-12".','Hover each.','A straight rectangle around the tilted shape. "-rotate-45" shows about 136 × 136.'),
('F3','Hover animation','Same section → black "hover me" box.','Hover it.','The outline grows and turns with it.'),
('F4','Mixed units','"Mixed units and responsive classes" → first two white boxes.','Hover each.','Box 1 → Padding 24 on all sides (1.5rem). Box 2 → Padding 12 top/bottom, 32 left/right (2em).'),
('F5','Responsive padding','Same section → box "p-4 text-sm, md:p-10 md:text-lg".','Hover it with the window narrow (under 768px), then wide.','Narrow: Padding p-4 (16), Size text-sm (14). Wide: md:p-10 (40), md:text-lg (18).'),
]
T['G. Edge cases (section "Edge cases")'] = [
('G1','Long text','Left white box with the long text.','Hover it.','The outline wraps all the text; nothing sticks out.'),
('G2','Tiny elements','Right box → top row: black dot, green dot, horizontal line, vertical line.','Hover each.','4 × 4, 8 × 8, 64 × 1, 1 × 16.'),
('G3','Icons','Right box → the four magnifier icons.','Hover each.','12 × 12, 16 × 16, 20 × 20, 24 × 24.'),
('G4','Cut-off text','Right box → last line ending in "…".','Hover it.','The width is the box\'s width, not the full sentence.'),
]
T['H. Canvas, SVG and effects'] = [
('H1','ASCII photo','ASCII photos → a coloured photo inside a card.','Hover it.','Label "canvas", one box for the whole photo (expected).'),
('H2','Wire','"Wire that lights up with scroll" → the blue wavy line on the right.','Hover it.','Label "path", one tall box (expected).'),
('H3','Pixel footer','Very bottom of the page → the coloured pixels, then the "YouTube" link under them.','Hover each.','Pixels: one "canvas" box. YouTube: a normal outline.'),
('H4','Glass card','Image with glass card → the see-through card.','Hover it.','Background: bg-white/10 (#FFFFFF 10%). Write down whether the blur shows in the panel.'),
('H5','Changing height','Same section → → arrow under the card.','Hover the card, click →, hover again.','The card\'s height changes and the size label updates.'),
('H6','Small round buttons','Same section → round ← → buttons and the dots.','Hover each.','Buttons 44 × 44, dots 12 × 12.'),
]
T['I. Dialog'] = [
('I1','Inside a dialog','Dialog section → "Open dialog" button.','Click it, hover inside the white dialog, then hover the dark area.','Inside the dialog: normal outlines. On the dark area: no outline; the panel (bottom-left) shows "dialog::backdrop" with Background: backdrop:bg-black/40 (#000000 40%).'),
('I2','Button while dialog is open','Redlines bar, bottom-right.','With the dialog open, click Styles and Close.','Both work.'),
('I3','Esc goes to the dialog','Inside the open dialog → "Delete" button.','Hover it, press ⌥ P (it turns purple), then press Esc.','The dialog closes straight away. Redlines doesn\'t use Esc anymore; unpin with ⌥ P.'),
]
T['J. Zoom and feel'] = [
('J1','Browser zoom','Cards and grid → first card title.','Zoom with ⌘ + / ⌘ − to 50%, 90%, 125% and 200%. At each, hover the title and hold ⌥.','Outlines and red lines line up with the title at every zoom.'),
('J3','Smoothness','Parallax section, pixel footer, Animated list.','Move the mouse around quickly with redlines on.','No lag or stutter.'),
]
T['K. Browsers'] = [
('K1','Chrome','Everything above.','Run all groups in Chrome.','All pass.'),
('K2','Safari','Same page in Safari.','Run groups V, A, C, E and I.','All pass.'),
]
