# MIDI and the keyboard

MIDI note input, MIDI learn, and the keyboard shortcuts. Moved here from CLAUDE.md word for word
(PR 164, the plan's item 47; only a note's pointer to text now in another file was changed).
Read it before changing MIDI, MIDI learn or a shortcut, and update it in the same PR. CLAUDE.md
("These notes, and docs/") lists the other files.

## MIDI
- `src/composables/useMidiInput.ts` handles Web MIDI (`navigator.requestMIDIAccess`): access,
  the input list, the chosen input, note-on and control change parsing (`parseNoteOn`,
  `parseControlChange`) and waking the audio engine. It doesn't know about the synth:
  `DrumSequencer.vue` calls `useMidiInput({ audioCtx, noteToPlay, onControlChange })`, and
  `noteToPlay(note, velocity)` returns what to play, or `null` to ignore the note (a muted
  synth lane), before audio is woken. Control changes go to MIDI learn (below).
- Opt-in through an "Enable MIDI" button. `MidiToolbar.vue` (button, then the input list and
  Learn) is in the top bar's **gear** (`SettingsMenu.vue`, PR 92, option A of three mockups:
  B was the gear beside File, C theme swatches and a MIDI cap in the bar; the gear's panel has
  Theme over MIDI). Until PR 92 they were a row above the frame (`App.vue`), hidden at 768 px
  and less; now MIDI is offered at every width but in phone mode (the gear isn't there). An
  LED on the gear shows a controller is chosen. A click outside or Esc closes the panel, and
  Learn closes it so the knobs under it can be armed. The panel stays mounted while closed
  (`v-show`), since `MidiToolbar` ends learn mode when it's unmounted.
- Only note-on and control change (CC) messages are handled. Each note-on plays
  `playSynthNote()` with the global waveform and current synth settings, scaled by velocity
  and the synth channel volume. Note-off, pitch bend and MIDI clock are ignored, and so are
  CC 120–127 (channel mode messages such as All Notes Off).
- The AudioContext starts suspended. Clicking "Enable MIDI" resumes it, and a note that arrives
  while it's suspended resumes it and then plays (or is dropped if resuming takes more than
  250 ms, so it's never played late). MIDI notes also start the LFO, as Play does.

## MIDI learn
- A controller's knobs turn the app's knobs. Learn (in the MIDI toolbar, once an input is
  chosen) starts learn mode: the 81 learnable knobs (the drummer's Busy, Room, Grit and Behind since item 106, which rest while the machine plays, Pump's Amount and Bass's Move depth since item 105, the ambient sounds' Near–Far and Breathe since item 94, Feel since item 87, the ambient sounds' Level since item 82, Chop's Depth since item 65; Drift's Particle since PR 154; Drift's Pulse depth since PR 138; Drift's Motion depth since PR 137; the reverb's PRE gone since PR 126; Drift's 9 since PR 122: the rail's Level and Pedals, the X/Y pad's Filter and Spread, Voices, Drift, Wave, Attack and Release; Drums' 14 since PR 119: each slot's Tune, Decay and Level, and the rail's Level and Pedals; the rail's two Pedals since PR 116, Bass's eight since PR 115; 31 after PR 77 made Unison's Voices keys, 33 with the tape pedal's two, 32 since PR 92 hid the Step Sequencer's Vol, 33 again with the sample's Length, PR 100, 34 with the reverb's PRE, PR 103, 35 with the rail's Rhythm level, PR 108, which is `synth.volume` again; the reverb's DECAY knob is SWELL while REV is on, PR 105) get a dashed outline and a badge ("CC 21",
  or "CC 7 ch 3" off channel 1) for the controller knob they follow, and a bar at the bottom of
  the screen says what to do (with Clear all and Done; a spacer under the page lets the last
  knobs scroll clear of it). Click a knob (or Enter on it) to arm it, then turn a controller
  knob: they're linked, and the app's knob jumps to where the controller's is. Delete or
  Backspace on a knob unlinks it; Done or Escape ends learn mode.
- One controller knob drives one knob, and a knob follows one controller knob: a new link
  replaces the old (`assign()` in `src/lib/midiLearn.ts`).
- A controller knob turns its knob as a drag does: `Knob.vue`'s `setPosition()` maps 0–127 to
  the knob's turn (its own taper, step and notches), and emits `knobStart`, then `knobEnd` once the
  controller knob has rested 600 ms, so the tooltip works as with the mouse. Undo, saving and the engines need nothing new: a sweep is one undo
  step. It jumps (no pickup). A greyed-out knob (its module off) ignores it, as it ignores the
  mouse; it can still be linked, and the bar says it follows once its module is on. One in a part
  that's closed (the Full view's boxes, item 83) follows as ever; to link it, open its box first.
- The links belong to the controller, not to a song: they're kept in this browser
  (`localStorage` `midi-map`, `{ "1:21": "filter.cutoff" }`, channel 1–16 : controller), not
  in projects, and File → New doesn't clear them.
- Learnable knobs: each `<Knob midi-id="...">` whose id is in `MIDI_KNOBS` (with the name the
  bar uses). The ids are saved, so never rename one. A knob in a pop-up wouldn't be learnable (it
  would only follow while open); there's none since item 33 took the pad's Fine away. A unit test checks every id is
  on exactly one knob.

## Keyboard shortcuts
- Space: play/stop (`onGlobalKeydown` in `DrumSequencer.vue`, ignored while typing). It does
  this everywhere, even on a focused button, knob or pad, on purpose: that's how music apps
  work. Enter presses a focused button. How a press without a pointer, the keyboard in a menu and the
  focus ring work: docs/accessibility.md.
- 1–4 picked the big screen's view until PR 108, which removed the screen (see "The views").
- Under 1200 px, the Compose / Sound / Pedals tabs are one Tab stop: Left/Right (Home/End)
  move between them (`onTabKeydown` in `DrumSequencer.vue`). From 1200 px the four boxes (Compose,
  Sound, Pedals, Song) are too; the Flip tab, the next stop, turns them round to their backs, whose
  sockets are buttons (items 83 and 89; docs/cables.md).
- Shift+click on a pattern slot (A–F; E and F since item 70): at once while playing too (PR 109).
  Shift+click on a chain cell steps it back (F, E, D, C, B, A, empty; PR 110).
- The context-menu key (or Shift+F10) on a focused Drums step: its pop-up, as a right-click (item
  34, see "Drum variations"; the step's ⋮ is the next Tab stop after it since item 86). In the Simple view
  and on a phone it opens a pad's own sheet, as a hold does (item 86).
- Shift+click on a Melody Maker key: at once, without waiting for the bar while playing (see
  "Changes at the bar"; the caption says so while a key waits).
- Ctrl/Cmd+S: save; Ctrl/Cmd+Shift+S: Save a copy… (`ProjectControls.vue`). Escape closes the menu, list or sheet on top (`useLayer.ts`), and ends MIDI
  learn mode (where Enter arms the focused knob and Delete unlinks it).
- Ctrl/Cmd+Z: undo; Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y: redo (same handler as Space). Ignored in
  a text box, which keeps its own undo (the project name).
- Knobs (`Knob.vue`, `role="slider"`): Tab to one, then arrows (Up/Right turn it up) move one
  step, or about 1% of the range on a knob with more than 300 steps; Shift+arrow and Page
  Up/Down about 10%; Home/End minimum/maximum. The first key emits `knobStart`, as a drag
  does (the value tooltip), and leaving the knob emits `knobEnd`.
- Step pads (`SynthStepGrid.vue`): one Tab stop for the grid (only the last used pad has
  `tabindex="0"`). Left/Right move between pads, Home/End to the first/last, Enter turns
  the focused pad on or off (with the Repeats brush, gives it the brush's hits; Esc puts the
  brush down), Up/Down change a lit pad's velocity by 5 % (Shift: 25 %; PR 127, Drums' steps
  too). Each pad is a toggle button named "Step 3", plus its note when on. Since item 86 each drum row,
  each of the rows under the pads, and the Simple view's and the phone's pads work the same way.
- The About panel's Keys page lists the main ones (see "The About panel"); Escape closes it, and
  Up/Down, Home/End move through its index.
- Focus rings show for keyboard focus only (`:focus-visible`), in the theme's accent (`--pt-ring`).
