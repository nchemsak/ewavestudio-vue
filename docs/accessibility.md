# Works for everyone

How the app is used without a mouse or a finger on the pads, or without seeing them: every kind of
press, the keyboard, what's spoken, zoom and high contrast. New with item 86 (PR 209), from what the
accessibility reviewer found; what was left as it is, and why, is in docs/plan.md ("Decided in item
86"). Read it before adding a key, a sheet, a list, a message or a layout for a small window, and
update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

For something new, in short:
- It acts as the pointer goes down? Then a click with no press before it has to do it too
  (`isPlainClick()`).
- It opens over the page? `useLayer()`.
- It's one of a row of alike keys? One Tab stop, the arrows inside (`arrowTo()`), each with a name of
  its own ("Step 3 settings", not "Settings").
- It has a focus ring of its own? `var(--pt-ring)`.
- It's on, chosen or lit? `aria-pressed`, `aria-checked` or `aria-selected` says so: high contrast draws
  it from there.
- A press changes something elsewhere on the page? `say()`. Something the person has to know? `tell()`.

## Every kind of press
- **A click with no press before it is a press** (`isPlainClick()` in `src/lib/press.ts`,
  unit-tested). The pads, the drum steps, the rows under them, TAP and the tempo's − / + act as the
  finger or the mouse button goes down (so a drag paints and a tap lands in time) and leave out the
  click that follows. A screen reader, a switch or voice control often sends that click alone, so
  until item 86 none of the three views let them turn a pad on. One listener on the window tells the
  two apart: a click within 700 ms of a pointer going down or up ends a press (an old iPad waits 350);
  any other one is a press. The keyboard's Enter on a button sends such a click as well.
- **A row is one Tab stop** (`arrowTo()`): the key used last. Left and Right, Home and End go along
  it. The Synth's pads were (PR 127); now each drum row, the Accent, Slide and Noise rows, and the
  Simple view's and the phone's pads are too. The ⋮ of the pad that is the stop is one beside it.
  Enter presses; Up and Down set a lit pad's velocity, in the small views too.
- **Space always plays** (docs/midi-and-keys.md, "Keyboard shortcuts"), also on a key, so it's Enter
  that presses one. The About panel's Keys page says so.
- In the Simple view and on a phone, what a hold opens (a pad's repeats) opens with a right-click or
  the keyboard's menu key too.
- Browser test: "item 86: the pads, the drum steps, the rows under them and TAP take a plain click, in
  every view"; `plainClick(el)` sends one.

## Where the keyboard is
- **What opens takes the keyboard with it** (`useLayer(open, el, close, { list })`,
  `src/composables/useLayer.ts`): the File menu, the gear's panel, a pad's ⋮, the preset, style, Chop,
  drum sound and Melody Maker lists, Export audio, About, the tempo dial, and the small views' menu
  and sheets. Until item 86 each had its own way, or none: in the Simple view and on a phone the focus
  stayed on the page behind and Escape did nothing, and in Export audio Tab went out of the dialog.
  - Opened, the focus goes to the sheet itself, so nothing is ringed and a phone doesn't bring up its
    keyboard; in a list, to the row that's chosen, with ↑ and ↓ through the rows. A list that would open out of sight goes to the other side of its key (`intoSight()`, item 120:
    docs/conventions.md, "Layout").
  - Tab stays inside, round its ends. Escape closes the one on top, wherever the focus is (a finger
    leaves it on the page).
  - Closed, the focus goes back to the key that opened it, unless something else has it by then. That
    key is `lastPress.on` (press.ts) where the browser gives a clicked button no focus, as Safari does.
  - One sheet that gives way to another (the phone's Edit to its Patterns) is one layer.
  - **The guitar helper's window in the Full and Simple views is not one** (items 111, 116 and 119; docs/guitar.md): it's used beside the page, so it takes the
    keyboard as it opens but doesn't keep it. Its top edge and its corner are buttons, for the arrow keys. Escape closes it from inside it, and the focus goes back to its key.
- **The ring** is one colour, `--pt-ring` (`_themes.scss`: the theme's accent, darker on Sunrise's
  paper); a control with no rule of its own keeps the browser's. 140 controls had none until item 86:
  their rule named `--pt-accent`, which holds a number, so the browser dropped it. Where the accent
  was lost it's another colour: on the pedals their dark ink, and on the page itself (the four boxes,
  the Flip tab), which is lavender in Synthwave and brown in Analog, a white line in a dark one. The Melody Maker's keys
  touch, so theirs is inside the key. It shows for the keyboard only (`:focus-visible`).
- Browser tests: "item 86: a sheet takes the keyboard in, Tab stays in it, Escape closes it…"; "item
  86: a song rolled, changed, saved and exported with the keyboard alone, in the Full view and the Simple
  view", which is part of what "done" means for v2 (docs/plan.md).

## What happened, in words
- **`say(text)`** (`src/lib/say.ts`): a screen reader reads it out once it has finished what it's
  saying. One line for the whole app, at `App.vue`'s root in every view, since a status line inside a
  part that's hidden isn't read. It's for what a press changes somewhere else on the page, not for
  what a control says itself (a switch's on and off, a knob's value).
  - It says: a song rolled (its style, form, chords, bars and patterns), a pattern rolled again, a sound
    or pattern picked or rolled ("Drums sound: Boom"), Undone and Redone, a project saved or opened, a
    take's steps, and an export's start, end or cancelling.
  - Until item 86 only a rolled song was said, and only while the Full view's Song part was open.
- **`tell(text)`**: something anyone has to know. It stays at the foot of the page until it's closed
  (`ShareNotice.vue`; which message shows when: docs/conventions.md, "Messages"), and it's spoken: that saving is off (docs/projects.md), that a part of the app
  couldn't be fetched (docs/deploy.md).
- **The quick tour** (item 57; docs/conventions.md, "The quick tour") says each step as it lights it ("Step 2
  of 5: Tap a pad…"; of nine when the help's Show me asked for it), and that Escape ends it. It isn't a layer: it never takes the focus, which would take
  the keyboard off the page it's about. Its Skip and Next are the page's first two Tab stops, and Tab onto
  anything else brings the lights up.
- **Names**: a key that's a sign has words ("Tempo −1"), one of many says which ("Step 3 settings",
  "Delete Night drive"), and a switch is named for the thing, not for what the next press does ("Bass
  on", "Sine in Random"), as its state is read after it. A drum step says its loudness, repeats, chance
  and bars after its name (`aria-description`). The Sound part is called Pedals while the Pedals tab
  shows. The page has a main part and a heading, neither seen.
- **The words on the screen** that changed with it: "Reset" over the pads is **Clear pads** (it sounded
  like the whole app), File's "Export file" and "Import file" became Save to a file and Open a file… (**Download this song** and **Open a song file…** since item 110)
  ("Export" was in the menu twice), "Export audio…" is **Export audio or MIDI…**, and in its dialog
  "Effects stems" are **Pedal stems**, "Loop" is **To loop** and "With tail" **As a song**. The
  instruments' switches say "Turn Bass off" where they said "Mute Bass" (they turn it on again, too).
- Browser tests: "item 86: what happened is spoken…" (`spoken(page)` reads the line); "item 86: a song's
  export starts As a song…", which checks the names too.

## Zoom and high contrast
- **Zoomed in, the Simple view stays** (`FITS`, `usePlayView.ts`). At 200 % on a full-size screen a
  window is about 960 × 470 px, and the app went to the Full view, with no way back. Now a window at
  least 870 px wide keeps the Simple view however low it is, and under 560 px of height it scrolls
  (`PhoneLayout.vue`, "A short window"). A narrower one still needs 600 × 560: its pads would be slivers.
- **High contrast** (Windows' contrast themes; `_hardware.scss`, "High contrast"): the browser drops every
  fill and shadow there, which is where the pads, steps and lamps have their edges and their light. So
  every key gets a line round it, and what's on, chosen or lit is filled with the system's own colour
  for that, read from the attributes a screen reader reads. Pattern Tools' screen (item 96) keeps its own
  colours there, as its bars are nothing but fills.
- **Reduced motion**: the pads' noise stands still too, as the cords and the lights did (docs/cables.md), and
  the quick tour's light neither pulses nor slides.
- **Flashing**: the reviewer measured the fastest pads at 300 BPM and the screens: under the limit of three
  a second, or too small to count. Nothing big may blink on the beat: 180 BPM is three a second.
- Browser tests: "item 86: zoomed in, the Simple view stays…", "item 86: in Windows' high contrast…".
