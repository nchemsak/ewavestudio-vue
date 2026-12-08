# The Play view

The Play view, the layout tablets open in and the computer's Simple (the plan's item 51), and
the design tokens it is built on. Read it before changing the Play view (`PhoneLayout.vue` with
`play`, `usePlayView.ts`), Simple | Full or the tokens, and update it in the same PR. Phone mode,
its small sibling, is in docs/phone.md. CLAUDE.md ("These notes, and docs/") lists the other
files.

## The Play view
- Picked from mockups (item 51, option C of three: "go with C, four by four, yes to the rest").
  A was phone mode grown, with the transport along the bottom and all three of the Synth's rows
  under the pads at once; B phone mode grown, with Play and Roll a song in the top bar; C the
  four machines down the side. The mockups (behind `?mock51`, photographed at 1180 × 820,
  1133 × 744, 820 × 1180, 1366 × 1024 and 1600 × 1000) were removed when C was built.
- **Part 1** (PR 168): the view, Simple | Full, its Pads page and its transport on the tokens.
  Its Sound, Mod, FX and Key pages are phone mode's, stretched; **part 2** makes them for a
  finger and leaves the advanced controls to the Full view (item 51's list: Wave ↔ particle and
  its Drops, REV's swells, Pulse's 1/32, PHONE, the XY scope, Keep as drum, MIDI learn, Strike
  and Lift, drum Chance and Every, Pattern Tools). Until then, what phone mode's pages have
  (a pad's hold, Drift's Strike and Lift rows) is there too.
- **When it shows** (`usePlayView.ts`):
  - A tablet opens in it, a computer in the **Full view** (the whole synth). A tablet is a touch
    screen more than 500 px each way (`TABLET`: `pointer: coarse`, `min-width` and `min-height`
    501 px), read once as the app opens, so a trackpad attached to an iPad later doesn't swap
    the view under the hand.
  - **Simple | Full** switches: in the Play view's top bar (`.pv-view`), in the desktop's top bar
    beside the gear (`.view-switch`, a small switch as the Melody Maker's mode, the view showing
    lit), and as the ☰ menu's **Full view** tile (phone mode's Desktop view tile, renamed
    there). The choice is remembered on the device (`localStorage` `view`, through
    `storageKey()`: `simple` or `full`) and sent to analytics as `view`.
  - Never on a phone, whichever way it's held: phone mode is its small sibling. A phone keeps
    phone mode, or the desktop view it chose (File → Phone view), whatever `view` says, and
    its desktop view has no Simple | Full.
  - Not in a window under 600 × 560 px (`FITS`, followed as the window changes; the smallest
    tablets are about 600 × 960): the Full view, and no switch (at 390 px the top bar would wrap).
- **How**: `PhoneLayout.vue` with the `play` prop (its root gets `.pv`). In `DrumSequencer.vue`,
  `phoneActive` means "the layout covers the page" (phone mode or the Play view), so all that
  phone mode does applies: the desktop grid hidden with `v-show` (its canvases and panels stay
  mounted, the pages' slots show them), the top bar the ☰ menu, no hit renders, the simple
  Export audio. `App.vue` puts `phone-mode` on `<html>` for either, so the page doesn't scroll
  under it. No machine keys and no Play in its top bar; it adds the rack and the transport.
- **Sideways**: a grid, "top top" / "rack pages" / "foot foot", the rack 210 px wide.
  - The top bar: ☰, the scope (the mini pads on the other pages), the tabs with their words
    (only their icons under 460 px, a container query), Simple | Full, Undo and Redo.
  - **The machines** (`.pv-rack`, a radio group "Machine"): four cards, each its LED ("Synth
    on", mutes it, as the rail's), its name and its 16 steps in its notes' colours (a tap shows
    the machine on the pads; Drums' steps are each step's first row that's on, Drift's its bars
    across the 16) and a Level slider ("Bass level", the rail's Level). The one shown is lit in
    the LEDs' colour. One undo step each, as the rail's.
  - **The Pads page**: the 16 pads four by four, a beat a row, each row over its strip, the
    machine's rows' switch beside them (item 42); then the machine's column, 320 px: its
    channel strip (the same LED and Level as its card, with its meter), the Sound and Pattern
    steppers with their dice, Edit, and the four knobs two by two (76 px; 100 px from 940 px
    tall; a row of four at 52 px under 700 px tall). Drums keeps phone mode's rows of 16, Drift
    its plates, bars and X/Y pad. Tempo and swing are in the transport instead of the column.
  - **The transport** (`.pv-transport`, on every page): Play (the accent's key), **Roll a song**
    (the big die and its words, ringed in the accent; the die alone where the bar is under
    1120 px wide), tempo and swing (− / +, as phone mode's), the patterns A–D (a radio group; a
    tap while playing waits for the bar, as the rail's) and the song's chain (its eight cells,
    the one playing lit; "Song: A A B C" or "Song off" to a screen reader). Under 1040 px the
    two captions go.
- **Upright** (`orientation: portrait`): "top" / "rack" / "pages" / "foot". The tabs in a row of
  their own; the machines in a row of four; the pads over the column (the strip and the
  steppers on the left; the knobs in a row of four, 64 px, with Edit under them, on the right);
  the transport in two rows. Under 1000 px tall the strips are 28 px, so the pads stay 44 px or
  more; under 640 px across, Roll a song is its die.
- **For every beginner**: a pad (or a drum cell) tapped on while stopped plays its sound, as the
  pattern will (`phoneCtx.tapStep`: the Synth through `auditionPad`, its wave, noise and repeats;
  Bass `auditionBass`; Drums `auditionDrumStep`, its repeats and velocity), not when the tap
  turns it off, not while its machine or slot is muted, and while playing the pattern plays it.
  Drift's plates played when toggled already. Undo and Redo are always in the top bar; icons
  carry their words only where there's room.
- **Sizes**: checked at 1180 × 820 (an iPad Air sideways), 1133 × 744 (an iPad mini),
  820 × 1180, 1366 × 1024 (an iPad Pro), 1024 × 768, 768 × 1024, 960 × 600 and 600 × 960 (small
  Android tablets), and the computer's Simple at 1600 × 1000, 1280 × 800 and 1024 × 768: no
  scrolling, the top bar on one line, pads at least 44 px, the song's cells at least 16 px, no
  text under 10 px in the top bar, the machines, the Pads page and the transport. The desktop's
  top bar with Simple | Full is as tall as `main`'s at 1600, 1280, 1024 and 820 (81 px).
- Tests: "The Play view" (five tests: what a tablet opens, Full and back, the machines, a tap's
  sound, the transport and Roll a song's one undo, the sizes) and "Simple | Full on a computer"
  in `e2e/app.spec.ts`; phone mode's first test and its menu test check a phone stays in phone
  mode.

## Design tokens
- The Play view is built on tokens from its first line (`.pv` in `PhoneLayout.vue`'s styles);
  the Full view comes onto them in v3. Why: the desktop has 26 text sizes, 114 of its 255
  pieces of text under 10 px (the review page, 7 December 2026).
  - **Type**: `--fs-1` to `--fs-6`, 10, 12, 14, 16, 20 and 28 px (captions, keys' words, names
    and values, Play and the steppers, numbers, the largest). Nothing under 10 px: Drift's
    phone pads' 7–9 px captions, the drum steps' numbers and repeat marks are raised to 10 in
    `.pv`.
  - **Spacing**: `--sp-1` to `--sp-5`, 4, 8, 12, 16 and 24 px.
  - **Radii**: `--r-1` 6 px (keys and cells), `--r-2` 12 px (pads and controls), `--r-3` 20 px
    (panels).
  - **Elevations**: `--e-1` a key raised, `--e-2` a panel, `--e-3` a sheet.
  - **Colours**: from the theme's variables, mixed in OKLCH with `color-mix()`: `--c-accent`
    (the theme's accent) and `--c-accent-soft`, `--c-led` and `--c-led-soft` (the LEDs' mint),
    `--c-panel`, `--c-well`, `--c-key`, `--c-line`, `--c-text`, `--c-muted`. One accent, one job
    still: the accent for Play, Roll a song's ring and the page showing; the LEDs' colour for
    what's lit or chosen (the machine shown, the pattern, Simple).
  - **Sizes**: `--touch` 44 px (every key a finger presses), `--row` 56 px, `--knob`.
