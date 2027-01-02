# The plan's later lists

What comes after the December plan (v3), and every idea that is put off, a Maybe, turned down,
not for now, dropped or on hold, with why. CLAUDE.md has the plan's rules and the items to do
next. Moved here from CLAUDE.md word for word (PR 164, the plan's item 47; only a note's pointer
to text now in another file was changed). Read it before proposing an idea or starting one of
these (ask the maintainer first), and keep it up to date in the same PR. CLAUDE.md ("These
notes, and docs/") lists the other files.

## After the December plan: v3

Then the launch (the maintainer's posts), and the break. **v3** (from about November 2027),
chosen by the break's data: **A**, stay on the web and grow it; **B**, the same app in the App
Store and Google Play (Capacitor; a Trusted Web Activity for Android; Apple turns down a plain
wrapped website, guideline 4.2, so native touches: Files export, the share sheet, MIDI (iPads have
no Web MIDI), background audio; test the audio in iOS's web view first; $99 a year for Apple,
$25 once for Google); **C**, B with a kids edition of the Play view (the Kids category: no
third-party analytics or ads, parental gates; GarageBand, Chrome Music Lab and Learning Synths are
free); **D**, a native iPad app (Swift and AudioKit or JUCE, AUv3), only with clear demand from
musicians. Claude's recommendation: A now; in v3 B if tablets and return visits show up, with C a
mode and theme of the same app; D only with evidence. The engine is the asset: wrap it, don't
rewrite it. Its headline would be a **play-along page** (the review after PR 206): the song's chords in
big letters, now and next, a guitar's neck with the notes that fit, and the vocal melody maker (both
under "Maybe"), if their first tries make the maintainer want to play and sing. (The guitar's half came sooner, in
item 98: docs/guitar.md, "The guitar helper"; what it lacks is v3's.)

**Waiting for v3** (the review after PR 206; its page's list, the five reviewers' and Claude's):
- **Four chords in one pattern**, one for each of its bars: the musician's first wish. An ordinary
  four-chord song fills all 16 cells of the chain after 16 bars today.
- The play-along page, above.
- **The ten lessons** ("Lessons", under "Put off").
- **Patterns two bars long** (item 108, moved here after PR 233): it touches the pads, the saves, the export and every view.
- **A song that remembers a knob's moves**, such as a filter opening over 16 bars.
- **Notes played in** from a MIDI keyboard onto the pads.
- **Drift through the overdrive**, and the chords Drift can't spell yet. Heavy gaze needed the first ("Decided in
  the review after PR 206") until item 95 gave Drift a distorted guitar of its own (docs/guitar.md).
- **More than four drum sounds** at once.
- **An album played from start to end** (the maintainer's note 6 after PR 224; the review's page has a picture of it):
  "Play the album" over an album's songs in the Open list; each from start to end, a save that's only a loop eight times; the
  one playing named at the top with a key for the one before and the next; the work that isn't saved kept, and back when it
  stops; a very short gap between songs. **The songs in an order of their own**, dragged up and down within their album:
  the maintainer's wish; dragging one to another album isn't needed. Later, exported as a set.
- A word when one song is open in two tabs, the app's largest file
  split up, the Simple view's menu with icons drawn like the instruments, a glow only on what's
  sounding.

## Put off

Put off after PR 161 (the maintainer's call: not sure yet that 44 and 45 are worth it, and
the upgrades later too; ask before starting one):

44. **Load a sound from a file** (the Drums slots' half was item 118, done: docs/drums.md, "Your own file"; the Sample strip's is still here): a file dropped (or picked) on the Sample strip,
    trimmed and kept as a recording is (a few seconds at most: it's saved in the project); offline,
    any library. Instead of a dice that fetches random sounds from an online library (the
    maintainer's idea): Freesound needs an API key, which would sit in the page, a limit (reported
    as 2,000 requests a day a key) every visitor would share, and a server for the browser's
    cross-site rules, which the app doesn't have; Openverse needs no key but has low anonymous
    limits and mixed results (music, podcasts, word pronunciations) from other sites; only CC0 or
    public domain is safe inside an exported track; random sounds can be anything; and the
    installed app works offline. (The official API pages couldn't be read from Claude's session,
    so check them first if it comes back.)
45. **Import patterns** (File → Import patterns…): a saved project's (or a .json file's)
    patterns A–D shown as small step rows in their pads' colours, as the rail draws them, a click
    playing one on this project's sound; which go into which of this project's slots, and for
    which machines (Synth, Bass, Drums). This project's tempo, swing, sounds and pedals stay
    (patterns are steps, so they play at its tempo); **Move to this key** (on by default) moves
    the Synth's and Bass's notes to its key and scale, as a key click does; **Bring its drum kit**
    is optional (drum rows play whatever this project's Drums slots hold, so it brings the four
    sounds and the recordings they use); Drift's bars optional. No change to the saved format.
    Merging whole projects was turned down: whose sound, tempo and pedals would win, and a sound
    per pattern would change the app's core (the engines switching sounds at bar lines, presets,
    exports).
26. **Major-version upgrades** (Vite 8, Pinia 4, Vitest 5; Playwright too, see "Commands"), each as
    its own PR, last, or sooner if Vite 7 stops getting fixes or `npm audit` needs a new major.
    TypeScript 7 waits until `vue-tsc` supports it.

Put off after PR 93 (the maintainer's call: back to them after some of the items in CLAUDE.md's "Next"):
- ~~Patterns A–F and the chain on the phone~~: done in item 62 (PR 195), as A–F, a Song key
  and Roll a song, without building the chain (see "Decided in item 62").
- **Show it** (put off after PR 96, the maintainer's call: wanted, but back to them once the
  features have settled; its signature, the tape pedal, was PR 90; the screen at rest, PR 94;
  Sample a sound, PR 95). **Planned now** (the December plan, in CLAUDE.md): the Simple view as the
  Play view (item 51), the launch and its Support link (item 56), a tour (item 57, PR 211); the ten
  lessons in v3. As they were put:
  - **A Simple view on desktop.** Phone mode's layout (big pads, the Sound and Pattern
    steppers, four knobs) on a computer, as Simple | Full in the top bar, remembered; the full
    panel stays as it is.
  - **Lessons.** A Learn item in the menu: about ten short lessons that light one control at a
    time ("drag this point left: the hit gets darker"), built on the hint Generate has.
  - **Launch free and measure; a tip jar.** Mostly the maintainer's: a short video, posts where
    synth people gather and to the sites that cover free browser instruments. Claude's part: a
    Support link in the gear menu, an analytics event for a visitor who comes back within a
    week, and a first free pack of one-shots made with the app. Nothing is charged for. (Item
    56, PR 175: Support and Send feedback in the About panel, and GoatCounter's returns within
    a week and a month; the one-shot pack wasn't made, the maintainer's to decide.)

## Maybe

Maybe (the maintainer's answer in the review, or earlier; ask before starting one):
- ~~Albums~~: done in item 84 as three labels a save can have (docs/projects.md, "Albums"). As the
  maintainer first put it (6 after PR 196) an album was about ten saves dragged into an order; an
  order, playing one through and exporting one as a set are on v3's list, above.
- **A guitar's neck** (the maintainer's 5 after PR 206: "Show a diagram of a guitar that shows
  individual strings/frets for specific notes a live guitar could play along with"; for v3, with the
  vocal melody maker on one play-along page). It follows the song: the chord to strum, or the notes
  to solo with, changing as the patterns do. What helps a guitarist most is the chord now and the
  next one in big letters, changing by themselves, as they sit back from the screen with both hands
  busy; the neck comes second, with a left-handed one. It wants a page of its own and a guitarist to
  try it. (Tried out on that review's page, on any key.) **Done in item 98** (PR 224: docs/guitar.md, "The guitar
  helper"), without the singing half.
- **A bank of CC0 sounds** (after item 44; the brainstorm after PR 154): sounds by kind (vocal
  chops, nature, textures, percussion), picked by the maintainer on an audition page, shipped with
  the app and loaded on demand, a dice per kind: the random dice of the online-library idea
  without the network, keys or licences.
- **Eight pattern slots** (A–H, as many as the chain's cells were until item 53 made them 16),
  if gathering patterns from other projects (item 45) wants more room than A–D. Item 53 kept it
  a Maybe.
- **Kit export:** in Export audio, every lit pad as its own one-shot, and sixteen rolls of the
  Sounds dice as sixteen one-shots.
- **Slide and Tie per step** (a pad's ⋮ menu): Slide glides into the next note, Tie holds a
  note through the next step. The Acid preset and the Bass machine want them. (The Bass machine
  has both; the Synth's Slide is a row under its pads since item 42; its Tie was turned down:
  its notes decay, there's nothing to hold.)
- **Last step:** a pattern length of 1–16 (a marker dragged along the pads); 12 steps is 3/4.
- **Word seed:** a word typed seeds both dice, so the same word always gives the same sound and
  pattern; maybe four sliders that steer the roll (dark–bright, soft–hard, sparse–busy,
  dry–wet). (Item 64, Styles for Roll a song, PR 181, left moods for later: the sliders may be
  them, steering a style's roll. Asked again after PR 188, the maintainer's 23b, "moods later":
  a light version would bend only the scale, tempo, brightness and how busy a roll is, each
  style offering the moods that suit it, Horror dark, tense or sad, Beach happy or chill.)
  Not a way to share a song (the maintainer's 8 after PR 196 asked): a seed remakes a roll only
  while Roll a song's code stays as it is, and every round of tuning changes what a seed makes,
  so a seed link would play another song after the next update. A share link carries the song.
- **Evolve:** at each bar line one small thing changes (a note to its neighbour in the scale, a
  velocity, a hit a step along); Keep writes what's heard into the pattern, Back returns.
  (Item 63, PR 180, did the nearer half: Copy pressed twice is Evolve, a variation written
  into a slot; see "Patterns A–F".)
- **A wave that talks** ("Voice"): the saw through three vowel filters, a mini knob sweeping
  A-E-I-O-U, an LFO target. The voice of the vocal melody maker (next), if that's built.
- **A vocal melody maker** (the maintainer's 2 after PR 200: "to assist with coming up with vocal
  rhythm and melody and harmony"; for v3): a singer's line over the song's chords. A voice range
  (low, middle, high); a line rolled in it, on the chord's notes on strong beats, mostly by step,
  with room to breathe and an answer in its second half; words typed in, cut into syllables, one a
  note, the strong ones on strong beats; a harmony a third above or below; a guide to sing over,
  switched off after, with its own MIDI track and stem. It sings "ooh" and "la" ("A wave that
  talks"), not text to speech (a browser's speaking voice can't be put on a note or brought into the
  song). Beside it, **Hum it**: a hummed bar as notes on the pads, in key. Not before the break: a
  pattern is one bar and a sung line two to four, so it's a fifth part with a length of its own, in
  both engines, the export, the saves, the share links and three views; and it makes a percussion
  synth a songwriting tool, to be decided on purpose. **First, a page of clips**: about six rolled
  songs with a sung guide line, made outside the app.
- **Orbit:** the row of notes repeats every 5, 6 or 7 steps while the rhythm stays at 16.
- **Strum** (Drift; after PR 132): a new chord's notes enter one after another, low to high,
  over up to a beat. With Drift's slow fade-ins it would sound much like Attack.
- **Tilt and shake** on the phone: tilt to sweep Tone, shake to roll the dice.
- **From the quantum brainstorm (after PR 143):** sound moves per pattern for the Song dice (a
  pattern turning PHONE on, sweeping a knob: a new kind of setting, in both engines and saving;
  item 73, the pedals and the mix per pattern, PR 196, was its first part: a pattern's own
  settings, switched at the bar; a knob swept within a pattern is the rest);
  chance on the Synth's and Bass's steps; a gravity groove (the bar as a rubber-sheet grid,
  masses making nearby steps late; swing one case of it); Orbital (a pattern maker from
  hydrogen's orbitals, a cloud of dots measured into 16 pads); a Universe view (a full-screen
  visualiser for a launch video: the chain folded into a square by a Moore curve, whose
  quadrants are bars, beats and steps); Horizon (hold a button and the mix slows, drops and
  freezes; live only, so with Record a take; Chop's Stop fill, item 65, is the smaller one in
  time); half-life repeats (a roll speeding up like a
  bouncing ball); **ψ** (after the audition, the maintainer unsure: a Schrödinger packet in a
  double well, tunnelling back and forth, as a wave shape; Claude's advice was to drop it, or at
  most render it once and load it into the Sample strip as a recording, with no new wave tile).
  Dropped after the audition (item 36, the maintainer's call): **Spiral** (a frequency shift:
  heard as a phaser), **Collider** (a ring modulator between machines) and **Chirp** (a kit sound).
  Dropped: fractal melodies (Nørgård's series: no tonal goal), Coherence and
  Collapse, entangled steps, interference between two patterns, Doppler, Singularity, Geodesic,
  a Quantum section or fifth machine, a quantum theme, renaming controls, real quantum
  hardware. Names not to use for a feature: Blackhole (Eventide), Entanglement (Dillon
  Bastan's synth), Particle (Red Panda), Quantum (Waldorf).
- **Octave arrows at the edges** (the maintainer isn't sure). `octaveShiftAllSkip()` moves each
  pad on its own and skips those that would leave 100–2000 Hz, so a pattern near an edge gets
  squashed (its intervals change); it also moves `globalOctaveOffset` when pads were skipped.
  Proposed: all or nothing (if any pad can't move, none does), the arrow greyed out with a
  title saying why; the phone's Octave ↓ / ↑ too; a unit test.

## Turned down, decided, not now and dropped

Turned down in the review after PR 85 (the maintainer's No): drawing a wave (a ninth tile whose
cycle is drawn by hand); a slicer (a guitar or other live input chopped by the pattern; item 65,
a pedal chopping the app's own mix in time, is the maintainer's own idea after PR 175: Chop, PR 182); Rain
(drops falling on the pads, a way to play Drift); describing a beat to an AI (it would need a
paid server); a paid Pro unlock; a native app or a plugin (see "Not now"). Claude also advised
against, and nobody asked for: a full visual overhaul, an arranger with a timeline, ads, a
subscription, an AI model running in the browser, a webcam controller.

Decided in item 50 (the maintainer's idea after PR 162, option A of three mockups; it replaces
"Decided after PR 73", which kept the presets in the transport card "for now"): **the presets go
where they act**, each machine's Sound presets in the Sound section's header and its Pattern
presets in the Step Sequencer's, a stepper with its dice (see "Sounds and Patterns"); Step
Fills and Humanize (Loudness since item 87) stay in Pattern Tools (they edit what's there; a preset replaces it), not
gathered with them. The transport keeps what's global (Tempo, Swing, Volume) and the display;
Roll a song sits between REC and Play. **Only dice roll**: the other "Random"s became Scatter,
Shuffle, dice or tick boxes (see "The die"). The mockups' other two: B, the presets as boxes
in each header's right end with Roll a song as a bigger die in the transport; C, the steppers
with the dice under the title and a Roll a song strip across the transport.

Turned down by ear in item 68 (the maintainer's picks from its audition page, PR 185): **Shimmer**,
a reverb mode beside REV that shifted the reverb's tail up an octave (three ways: fed back so it
climbs, once through a second reverb, an octave and a twelfth fed back), dropped; the snares
Piccolo, Big and a Clap snare (the Crack was picked); Snap's crack of noise laid on a hit (its own
attack louder was picked); a master that only turned the limiter's input up, and a gentler one
(see "The master switch"). Their code is in git history (item 68's audition commit). **The master
switch on the phone and in the Simple view** waited for those views' rounds (items 62 and 72):
their FX pages are full with four pedals, and item 62 left it off the phone (see "Decided in
item 62"); it stays the Full view's.

Not now (looked into after PR 37):
- **A smart TV app with a phone as the controller.** Casting a tab already shows the app on a
  TV. A phone controlling a TV needs live messages between devices, which a static site on
  shared hosting can only get from a third-party relay; TV browsers are slow and have no MIDI.
  The same technology as the shared session ("jam", on hold below).
- **A plugin for FL Studio** (VST3, or CLAP). A plugin is compiled software, and the browser's
  Web Audio engine can't run inside FL Studio, so the engine would have to be rewritten: in C++
  with JUCE (whose screens can stay web pages), or in Faust or Cmajor, which build a plugin and
  a web version from one source. Months of work; the exports (loops, stems, MIDI, one-shots)
  already bring the sounds into FL Studio.
- **Apple's App Store.** $99 a year, a Mac (or a paid cloud build) to build it, Apple turns
  down apps that are a wrapped website, iPhones have no Web MIDI (it would need native code),
  and the silent switch mutes web audio unless handled. Google Play is the easier store
  (below).
- **Google Play** (on hold after phone mode, PR 45; moved here after PR 124, the maintainer's call, until the launch shows phone use): the PWA wrapped
  as a Trusted Web Activity (PWABuilder or Bubblewrap; Web MIDI still works), a $25 developer
  account, `/.well-known/assetlinks.json` on the main site, and for a new personal account a
  closed test with 12 testers for 14 days first. The wrapped app could open in landscape.

Dropped in PR 34 (the maintainer and Claude agreed): export stems by register (bass / top
notes) or by wave, and "arrangement variations" (sparse, half-time, build, fill, wash, reverse
swell, sub layer). One voice playing one pattern makes register stems of little use, and most
variations take a few seconds in the app (edit, export, undo) or are plain DAW work.

Dropped after PR 32 (the maintainer's call: not worth it for now): a stage view for TVs and an
audio output picker (casting a tab already shows the page on a TV; the planned version, a
visuals-only second window to cast while the sound stays local, so knob turns aren't heard
late, isn't needed), and step probability and timing humanize (ratchets, from the same item,
were built in PR 33). (Timing came back in the review after PR 206, as item 87's Feel: the app had
one instrument then, and feel is what happens between instruments.)

Dropped after PR 30 (the maintainer and Claude agreed they add little): playing the synth
from the computer keyboard (the synth is played by its sequencer, as a DFAM is, and a MIDI
keyboard already works), and a master limiter/compressor together with the drive's DC offset
fix (the limiter came back in PR 114, for the machines: see "The output limiter"). The DC
offset stays: the drive shaper's curve has an even number of points (1024), so
silence maps to about −0.011 instead of 0, which reaches the speakers through the drive wet
gain at about 0.004 with the default settings, in the live and export engines. It can't be
heard, and the presets peak well below clipping (0.2–0.5), but measurements see it: the
browser tests use `__swingOver` to ignore it. Found in PR 90: with the overdrive on, it also
keeps the export's stems from adding up exactly (see "The tape pedal"); an odd-count curve would
fix both.

Decided in the review after PR 188 (the maintainer's 26 notes; Claude's pushback, the
maintainer's answers): **Drift's Strike stays** (the maintainer's 7, "does Drift need it?"): it's
the only way to start a held chord again, so pulses need it, it's built into the bar lines, and
no feature is removed before the break; the Simple view leaves it out of Drift's page instead
(item 72), and Roll a song uses it (item 76). **No forced landscape on an iPad** (9): a phone
needs it, an iPad works both ways and often stands upright in a case; the zoom after turning it
was the name box's 15 px text (item 74). **IDM isn't merged with House, Techno and Trance**
(23): its off-grid beats would make one roll in four undanceable; those three become one style,
Club, and IDM becomes Glitch, with Hyperpop (item 76). **Trap & witch house stays as it is**
(the maintainer: one of the best), not folded into Horror. Moods: still a Maybe ("Word seed").

Decided in item 62 (the maintainer, starting it: "the phone view does NOT have to have all the
various options that the full desktop version has … Don't overload with options, make it as
simple and as musical and as fun as possible"; the picks "1B 2B 3 yes"): **the phone gets Roll a
song, the patterns A–F and a Song key, on the Pads page, and nothing else of the song**. Left
off the phone, not to be offered again as missing: building the chain (A's Song page and C's
song strip, which could build, weren't picked), Copy and Evolve, the Song dice, the pattern die,
Every on the pads (CLAUDE.md had it "coming with" item 62), Chop's controls and the chain's Chop
marks, and the master switch. A rolled song still plays all of them. (Item 112 gave the phone a way to build a song, and Copy, at the
maintainer's ask.) **The Simple view builds
songs with a brush** (B of three ways: tapping a cell through A … F, as the Full view's, and
adding to the end with a ⌫ were the others); the Song dice, Copy and Evolve and the Chop marks
stay the Full view's there too.

Decided in item 73 (a pattern's own pedals and mix; the maintainer's picks "Look Full view: B;
Look Simple view: B; Look Phone: A; Sound Intros: Light; Sound Breakdowns: Light; Sound Builds:
Light", and Bold's intro too, "a large variety of outcomes when rolling the dice"): **one switch
for the pedals and the mix together** (JUST B; A's separate ribbons for each weren't picked).
**Bold breakdowns and builds are out** (the overdrive in a build, a breakdown's echoes and
bigger reverb: "sections that were suddenly disproportionately louder"); a rolled song's
parts are none or light, an intro bold too. **Not per pattern**: Chop, MASTER, the tempo, the
key, Mute and Solo, and the instruments' sounds (turned down, item 45). On the phone, only the
FX page's SONG | JUST B (the rail's tag and the keys' dots aren't there).

Decided in the review after PR 196 (the maintainer's ten notes, "quick notes I make while
playing"; Claude's review page "Ephemeral Wave: your notes after PR 196", each checked on the
built app, 22 December 2026; the maintainer: "yes" to the four items, their order and the drop
as Claude read it; the rest as Claude recommended). **No short link from a server** (8): a link
of about 40 characters means a server keeping every shared song (strangers' songs on the web
host, spam, something to look after through the break), and the app has no backend; the link
loses what a new project already has instead (item 78, about 27 % shorter: a rolled song's
3,288 characters on average to about 2,400; packing the steps saves little more, deflate already
squeezes the repetition, so about 2,000 is the floor). **A seed isn't a share link** (8, "Word
seed" above). **Stars before albums** (6: albums a Maybe). **Snap evened in Snap itself** (5,
not a lower Level in rolled songs): so a Snap switched on by hand is even too, and Level keeps
meaning the slot's level (measured: the Snare 4.3 LU louder with it, the Crack 3.6, the Clap 1.1).
**Chop's gentler cut beside Scatter**, not Scatter changed (3): songs that use it keep their
sound, and saved names never change. **The drop in Roll a song** (7), not a separate fill tool:
a thin low end, then on beat 1 a long 808 note sliding down under a ringing sizzle or china, the
beat half-time. **Jumps in the song at the bar line** (4), from the Full view's display strip
(the chain's cells keep their clicks), not mid-bar and not a timeline; none on the phone (item
62).

Decided in item 79 (sounds by ear; the maintainer's picks on the audition page "Chop, Drop and
Snap Audition": "For A gentler Chop I like both A and C. … The drop: B; The Sizzle cymbal: A",
then Claude's suggestions for the two left, "yes, proceed"). **Skip and Spread, not Drop-out**
(a 16th or an 8th gone silent now and then). **The sizzle drop, not the china drop nor the gap
drop** (the build's last beat silent first): the build thin, the drop's 808 note under the
Sizzle. **Snap evened Matched** (each hit trimmed by its own amount, as loud as without), not a
fixed −3 dB nor half the rise: the maintainer heard no difference between them in songs, and
Matched keeps the rule exact for any sound. **The drop's cymbal on the song's cells**, not in
the kit's slots: the maintainer asked what happens when a kit has no cymbal ("If a drum kit
doesn't have a cymbol, can we just leave it off those patterns? It could drop without a
cymbol..."); a crash mark on each chain cell plays the Sizzle whatever the kit, so no slot is
given up and every drop has its cymbal (Roll a song marks the drop; anyone can mark any cell).
**Roll a song's own Chop as it was** (Hyperpop's and Cut-up's Scatter; the gentler cuts not
reached for: not asked). **A Build & drop with an intro gets a drop of two bars** where its
16 cells can't hold the split (Claude's call, so it doesn't go without one); a building intro
(E and F) leaves no room for a drop.

Decided in item 80 (the maintainer's picks on the mockup page "Ephemeral Wave: item 80 mockups":
"stairs, A · Lift on hover, A · A ▶ on each cell"). **Stairs for the Simple view's levels**, not
a big fader nor a speaker (Claude had recommended the big fader). **The Full view's jump a lift
on hover**, not a lettered ribbon (Claude's recommendation) nor a seek bar: nothing on the
display changes until the mouse is on the strip, and its label covers the numbers while it's
there. **The Simple view's jump a ▶ on each cell** of the Song sheet, not a Build | Jump switch
nor a strip over the cells. A jump waits for the bar line, playing; stopped, it's where Play
starts (as the mockup page said); a ▶ tapped while stopped doesn't start the song. None on the
phone (item 62).

Decided in Smooth playback (PR 201; it was a Maybe until the maintainer's ?perf photo: "yes, do
Smooth playback next"). **No bigger audio buffer**: Safari ignores `latencyHint` (measured), and
that's where the crackle is; the longer look-ahead isn't needed, the scheduler was on time. **No
switch, and nothing that changes the sound**: what's off is taken out of the graph, Pulse and
Drift are worked out another way with the same result, and a slow screen draws less by itself.
A lower sample rate, a lighter reverb or fewer voices on slow devices wait for that iPad's
numbers after PR 201 (`?perf`, `?perf=32k`, `?perf=plain`), and would start with an audition.

Decided in the review after PR 200 (the maintainer's six notes, numbered 1, 2, 3, 5, 6 and 7;
Claude's review page "Ephemeral Wave: your notes after PR 200", 22 December 2026; the maintainer:
"yes" to items 81–83 in that order; the rest is what Claude recommended there):
- **Note 1, too many loops the same**: right. Of 96 songs rolled in the app (eight a style, eight
  with none), leaving out Club, 85 of 88 play the same bar three times or more in a row, 73 four
  or more, 12 for 8 to 15 bars (a form's ×8 then ×4 of one pattern); 29 % of the bars are at
  least the third the same (notes only: pedals, Chop and crashes not counted). Ghosts and chance
  already vary Beach, Drum and bass, Lo-fi, Trap and Synthwave, quietly. Item 82, with Every rather
  than a new control. **No fill or layer button**: not needed if Roll a song does it by itself.
  **Ambient sounds** don't break up a loop (the rain repeats too), and add controls just as note 7
  finds the Full view too full: heard in item 82's audition, then now or v3. City traffic, a jungle
  and whales need recordings ("A bank of CC0 sounds", under Maybe).
- **Note 2, a vocal melody maker**: v3, its headline (under "Maybe", "A vocal melody maker").
- **Note 3, what to bring back**: item 44 first, if 81–83 go quickly, or first in v3 (a recording is
  one second at most, so a drum or a vocal chop, not a rain loop). Item 45 waits; moods, the word
  seed and albums wait for the break's numbers; item 26 not before the break.
- **Note 5, where saves live**: only in the browser they were made in. Clearing the site's data
  deletes them (in Chrome, not history or cached images alone); another browser or device starts
  empty; Safari may delete a site's data after seven days of use without a visit, an app on the
  Home Screen counting its own days. A backup could be made but not put back whole: item 81 (PR 203).
- **Note 6, the share link is long**: it's the song itself. The other way today is File → Export
  file. **No short link from a server** (strangers' songs, spam, upkeep through the break): v3, if
  the counter's `share/made` and `share/opened` say so.
- **Note 7, the Full view in pieces**: item 83. Splitting makes it tidier, but takes nothing away
  (about 300 controls on show, the Simple view about 80), so one mockup has lids.
- **The last round before the launch**: Claude's advice; new notes go to v3.

Decided in item 82 (the maintainer, after the audition page, 23 December 2026: "Beat: Keep. Layers:
Keep. Endings: Keep. Shorter: In some songs. How often: Two songs in three. Ambient sounds: Add now",
with a level of their own, softer than the audition's, and each on or off for a pattern). Claude's,
in building it: **the Song dice alone adds no changes** (the pattern it starts from is the user's);
**no switch for it** (the changes are steps, taken out by hand); **no 8 bars of one pattern in one
go** for every song, the Song dice's too. City traffic, a jungle and whales still need recordings
("A bank of CC0 sounds", under Maybe). **Where the ambient sounds go** (two mockups; the maintainer:
"A above the patterns"): a row of the rail over the pattern keys, not a strip under the lo-fi pedal;
the Simple view's on its FX page; a phone plays them without keys for them. Claude's, in building
them: **about 16 dB under a song by default** (10 in the audition), one Level for all five, not one
each; silent while an instrument is soloed; which styles have one, and that it's mostly in the intro
and the breakdown.

Decided in item 83 (PR 206; three rounds of mockups, eight looks; what the maintainer said of each is in
docs/cables.md, "The Full view in pieces"). **H with G's overview**: the pads and Play across the page,
four boxes (Song, Compose, Sound, Pedals) with one part open at a time, each with a back of its own, and
a key that turns all four round at once with the cables between them. **Not kept**: today's layout in
separate pieces, all open (A); cables lying on the front (B, "I don't like your implementation"); lids
(C), as one part at a time does it better; long cords at the pieces' sides (D). **The cables are the
front's own switches**, not a new way to patch (Claude's advice: free patching, any sound to any pedal
or the LFO to two places, would change both engines and the saved project, for something a newcomer
can't read). Claude's too, in building it: Sound open at first, not remembered from visit to visit; no
cables in a window under 1200 px, the Simple view or the phone (they have no room behind them); a cable
pulled out by dropping its plug anywhere, but not one that has to be somewhere (the key, Melody or
Arpeggio); Bass's back has one real switch, its wave, as its sound has no other.

Decided in the review after PR 206 (the maintainer's notes 1, 2, 4 to 8, and five reviewers they
asked for: a graphic designer, a UX designer, security and code, a musician, and one for
accessibility, what looks made by AI and the big picture; Claude's review page "Ephemeral Wave: your
notes after PR 206", 24 December 2026; the maintainer: "Yes, start item 84"). **The plan and its
order**: 84, 85, 86, 87, then 57 (the tour) and 58, each in CLAUDE.md, "Planned work" (84 was PR 207,
85 PR 208, 86 PR 209, 87 PR 210, 57 PR 211). Note by note:
- **Note 1, three albums**: yes, as labels, in item 84. Three of the reviewers would have waited until
  after the launch, as a new visitor has nothing to sort; it changes the same lists as the lost-save
  fix, and the maintainer is the one with the saves.
- **Note 2, quieter ambient sounds**: 30 % by default (item 85). Measured on eight rolled songs, at 50 %
  the crickets and the waves are louder than the music around their own pitch, at 30 % all five
  usually sit under it; at 25 % the thunder might vanish on a phone's speaker. The crickets and the
  thunder evened by ear in item 87.
- **Note 4, Roll a song**: still **eleven styles**, as the list is one long column that nearly fills a
  small phone, so each newcomer takes a leaver's place. The renames and removals in item 85, the new
  kinds by ear in item 87. **Lofi** (was Lo-fi hip-hop & trip hop), **Daydream** (new, in Beach's place),
  **Nightmare** (was Horror) and **Experimental** (was Glitch). Gone: Beach (its Dub is in
  Ambient since item 87) and the kinds Chillhop, Dark trap, Industrial and Neuro. Songs saved with one
  open as they are, and a kind that moves takes its songs along.
  - **Glitch isn't folded into Synthwave** (4d), only its Hyperpop is: Synthwave is steady, clean and
    nostalgic, and a broken beat there would sound like a fault. Its others: Warm to Daydream, Wonky
    to Lofi, Cut-up and Clockwork stay as Experimental.
  - **No Digicore** (4i): it's built around an autotuned voice, which the app doesn't have; without it,
    it's Hyperpop. **Botanica, Sigilkore and Deconstructed club come as cousins under names of their
    own** (Garden, Sigil, Deconstructed): their mood, not the thing itself.
  - **No heavy gaze or grungegaze yet** (4j): walls of distorted guitar chords, and Drift, the only
    instrument that plays chords, doesn't go through the overdrive. That's on v3's list. Gaze, the soft
    end of shoegaze, is one of item 87's. (The heavy end came in item 95, Fuzz, on a guitar of the app's own.)
- **Note 5, a guitar's neck**: v3, on the play-along page (under "Maybe").
- **Note 6, more human**: one knob beside Swing, **Feel**, from Tight (today's sound, where every older
  song stays) to Loose: the kick never moves, the snare a touch late, the hats between the beats
  softer, no two hits quite alike, the same every time so an export is what was heard. Not a random
  Humanize. Heard in item 87's audition first. Pattern Tools' Humanize becomes Loudness, as that's
  what it sets.
- **Note 7, an edge around the Simple view's menu**: a sheet with a lilac edge over the dimmed app, not
  a border on a page as bright as the one behind it (item 85).
- **Note 8, the reviewers**: ready for the launch but for the lost save (item 84), small print and slips
  (item 85) and people who don't use a mouse (item 86). Nothing big should go, as nobody has used the
  app yet. The page behind the app is the maintainer's to pick (three pictures on that page; no answer
  leaves it as it is, so item 85 did: A, as it was; B was one flat mauve, C a dark room with one lamp).

Decided in the review after PR 211 (the maintainer's ten notes, "quick notes I make while playing with the
app"; each checked on the built app; Claude's review page "Ephemeral Wave: your notes after PR 211", 25
December 2026; the maintainer: "Yes, start item 88. Cords: A. Bass: A. Drums: A. Drift: C. The drop's
bass: B."). **Three items before 58**: 88 (faults and quick fixes: PR 212), 89 (cables and Analog: PR 213), 90 (songs,
by ear), each in CLAUDE.md, "Planned work". Note by note:
- **Note 1**, the pads' numbers through Roll a song's list: mended in PR 208 already; item 88 made it hold
  in a browser without `:has()`, an older iPad's.
- **Note 2, cords that look made by a person**: look A of three, **rubber**: matte, moulded plugs, deeper
  colours, each hanging its own way, its shadow further off where it stands off the metal (item 89).
- **Note 3, the backs**: only All cables stays; a part's own back, "See the back" and the magnifiers go (item
  89). Its rules, so a cable always does something: a key with a lamp turns something on, a cable says where
  something goes; the coloured cables are yours to move, the black ones stay; the pedals get a key and a
  lamp each, joined by short black cables; Song, Chop, Master and Snap leave the back; the plates in the
  order the sound travels; each cable keeps its own length; in hand, only the sockets it fits are lit, a wrong one
  swings it back, and on bare metal it hangs loose with a label.
- **Note 4, messages**: one place, one at a time (item 88: docs/conventions.md, "Messages").
- **Note 5, drums made from the song's own Synth**: a new kind in Experimental, in 3s, 5s and 7s, by ear
  first (item 90). How each hit is made is saved, so a link keeps it, and none lands on the person's own shelf
  of eight. If it doesn't win by ear it goes to v3. **It won** (PR 214: Homemade), with three other odd uses of
  the app: Cascade, Marbles and Phase.
- **Note 6, one height for the four parts**: 379 px, Sound's (item 88).
- **Note 7, Analog first**: yes, once its leftover violet is gone (item 89): the Full view, phone mode, the
  upright page, a link's picture and the installed app's colours. The Simple view keeps opening in Sunrise,
  and whoever has picked a theme keeps it.
- **Note 8, a longer tour**: in two halves, four more after the five (item 88).
- **Note 9, the pictures**: smaller, and three drawn again (item 88: docs/play-view.md).
- **Note 10, the drop's bass**: as loud as the bars around it (item 88: docs/patterns.md, "The drop"). **E and F
  are patterns like any other** for a person already; the dice use them only for an intro and a drop, so item
  90 has them write a bridge, a key change, a fill or an ending there too, in place of a repeat. The maintainer,
  starting it: "no pattern … is confined to only … this one thing"; so no letter has a job at all since PR 214.

**Softer witch house** (item 91, in PR 214 with item 90, whose picks asked for it). Six kinds heard; Swoon and Slow
rave kept. **Left out by ear**, so not to be offered again as new: Velvet (today's with its edges off, a short
soft tune), Séance (an organ's chant over a heartbeat), Cocoon (warm round echoes, hand drums), Murmur (a voice
in cut-up breaths). Their recipes stay in `scripts/audition-witch-91/witch.ts`.

Decided in the review after PR 214 (the maintainer's twelve notes, "quick notes I make while playing with the app
and things I've noticed"; each checked on the built app; Claude's review page "Ephemeral Wave: your notes after PR
214", 26 December 2026, nine choices with Claude's pick marked: "anything you skip, I'll go with mine, except the
name"; the maintainer: "Start item 92", none changed). **Four items before 58**: 92 (fixes and the Song switch: PR
215), 93 (the new look: PR 216), 94 (new sounds: PR 217), 95 (the shoegaze guitar), each in CLAUDE.md, "Planned work"; 94 and 95
may wait until after the launch. Note by note:
- **Note 1, help over the whole screen in the Simple view**: a sheet no larger than the app (item 92).
- **Notes 2 and 2b, a name and a logo**: a new logo in each theme's own colours, the sun going down into a wave (item
  93; an eclipse with a wave for its edge and Roll a song's die were the others). **The name stays Ephemeral Wave** unless the maintainer
  picks another: Wavicle (Claude's pick: a real word for what is both wave and particle, spelled as it sounds),
  Spooky Action or Superposition; Event Horizon and Redshift are music products already. With a new name,
  Ephemeral Wave would be the maker's; the web address, the saves and the share links would not change.
- **Note 2, a kids' app?** Not yet: launch for everyone, see who comes, and decide on a smaller kids' edition in
  v3. No rewrite is needed for a store: the Windows store takes web apps and signing up is free, Google Play is
  $25 once and wants 12 testers for 14 days from a new account, Apple $99 a year and iPad extras (see "After the
  December plan: v3").
- **Note 3, a guitar assist**: v3, with the play-along page (under "Maybe", "A guitar's neck"). Not a hidden
  feature, which nobody would find: a switch in the settings, off at first.
- **Note 4, a vocal builder**: v3, its headline (under "Maybe", "A vocal melody maker").
- **Note 5, a shoegaze guitar**: yes (item 95), but not as a fifth instrument: Wall (blurred strummed chords) a
  sound of Drift's, Ring (one note that hangs and feeds back) a sound of the Synth's, so a song can have both, and
  a heavy shoegaze kind in Roll a song. While Drift plays the guitar it can't play its strings. Swell (chords that
  fade in) was the third heard.
- **Note 6, what was rolled**: under KEY in the display, and it stays (item 92).
- **Note 7, knobs for the ambient sounds**: two, on all five sounds: Near–Far (from right around you to behind a
  closed window) and Breathe (swells and dips with the beat), in the Full and Simple views (item 94).
- **Note 8, one more Chop fill**: Climb, the one that builds up (item 94). Heard with it: Rewind, Half speed (kept in item
  101), Gap, Triplets.
- **Note 9, the Song button**: Loop | Song beside Play (item 92; B left it where it was).
- **Note 10, the Drums' picture**: drawn from the pose in the maintainer's photo, close up (item 93). The photo
  itself isn't used: this repo and the app are public.
- **Note 11, Experimental**: both of the maintainer's ideas as kinds of their own, by ear first (item 94):
  Slipstream (a fast smooth arpeggio, long strings, slow spread-out kicks) and Undertow (the opposite: a fast
  chaotic beat, slow bass and strings). Not a Mash-up, which throws four styles together. Cut-up goes, as asked;
  Undertow takes Deconstructed's place; Clockwork goes (two clocks that don't agree, which Phase, Marbles and
  Homemade do better now). Songs made with any of them still open. **Three versions of each heard, all six kept**: two names
  in the list, Roll a song picking one of the versions (docs/patterns.md, "Styles").
- **Note 12, the painting message**: under the pads (item 92).

Decided in the review after PR 217 (the maintainer's seven notes, sent with "Start item 95. also consider working in the
following possible improvements before we do 58"; each checked on the built app; Claude's review page "Ephemeral Wave:
your notes after PR 217", private to the maintainer, 27 December 2026, eight choices; the maintainer: "Guitars: Guitar 1
and Guitar 2 and Guitar 3. Drums picture: Keep today's. Bass picture: Lowrider. Order: Song last. Pattern Tools: B. Drums on
Pads: A. Mod page: A. Keep the name for now. Build item 95", "It's ok to add more before launch" and "Do the guitar
helper. Make it as a "secret" option that has to be turned on in settings"). **Item 95 was PR 218; three items before 58**:
96 (the Full view, tidied: PR 219), 97 (the Simple view, tidied: PR 220), 98 (the guitar helper: PR 224), each in CLAUDE.md, "Planned work". Note
by note (the mockups: `scripts/mockups-217/`):
- **Note 1, other pictures for Drums and Bass**: Bass gets the **Lowrider**, a car up on its hydraulics with the bass coming
  out of the back (a speaker-filled trunk and a dancing speaker were the others). Drums keeps today's shouting drummer (an
  octopus, headphones and red hair were the others), with its faults put right: the sleeves don't look like sleeves, and
  the cymbals have no stands. Three variations were drawn as mockups: the maintainer likes the **T-shirt** most, with his
  arms shorter and straight up in excitement, not bent at the elbow, redrawn so in two versions. **Picked: "1: Straight up"** (`A2`, `cheer()` as it is, in
  `scripts/mockups-217/drummer.cjs`); "2: Up and out" (`A3`) spread them wider (item 97).
- **Note 2a, the parts' order**: one order for the front and the back, **Compose, Sound, Pedals, Song**: you write it, shape
  it, send it through the pedals, then mix it into a song (item 96). The app still opens on Sound.
- **Note 2b, the parts' tops differ**: one top line for all four, their names in one place; Sound loses its coloured edge
  and small picture, the extra frames go. The instrument's name keeps its colour (item 96).
- **Note 2c, words on thin strips in the Song part**: proper top lines for Mixer and Song, and taller rows for Chop and the
  ambient sounds, with room for Cut, Fill, Every and Depth; the height comes out of the A–F blocks (item 96).
- **Note 3, the words under KEY move with a long key's name**: a fault: the smaller letters' line is 4 px shorter. One height
  for both, and a test with every key (item 96).
- **Note 4, Pattern Tools**: **B, a live screen**: the pattern's 16 steps on a screen, which shows what a key will do while
  it's pointed at, before it's pressed; a small picture on every key; Earlier and Later under the screen, Octave and Note
  beside it. Every key stays. A (a picture on every key) and C (the pattern as a wheel you turn) were the others (item 96).
- **Note 5a and 5c, the Simple view's Pads page**: bigger wave keys with names, and the four knobs one size in one place
  on the Synth, Bass and Drums; Bass's Saw, Square and Sub in the space that was empty (item 97).
- **Note 5b, its Mod page**: **A, five tiles**, all the LFO can move in front of you, each with its dial; Drift's page filled
  the same way. B, one big screen and one dial, hid four of them (item 97).
- **Note 5d, one place for loudness**: **it's always the little stairs next to a name**. Each drum gets its own under its name;
  the Level knobs leave Bass and Drums rather than come to the Synth and Drift, so knobs are for the sound. The Pedals
  knobs go to the FX page, each beside its instrument. Drums on Pads: **A, four drum keys**, the knobs below taking the
  drum's colour, so it's plain that one is picked first; B, all four at once, had knobs too small for a finger (item 97).
- **Note 6, a new name**: it **stays Ephemeral Wave for now**. One of Claude's ideas pleased the maintainer, but its web
  address costs too much; none of the others with one at a fair price did, and the maintainer will come back to it. Before a
  name is settled: the trademark register and the address.
- **Note 7, a guitar helper or a vocal builder**: **the guitar helper before the launch** (item 98), off until it's turned on in
  the settings, the maintainer's "secret option". The vocal builder stays v3's headline.
- **The guitars** (item 95): all three kept by ear (docs/guitar.md).

Decided in the review after PR 220 (the maintainer's twelve notes, 28 December 2026: "Here's the next round of changes to
consider. Please review, make recommendations, and push back on any updates you disagree with"; each checked on the built
app and in the code; Claude's review page "Ephemeral Wave: your notes after PR 220", private to the maintainer, six
choices, the answers in CLAUDE.md, "Planned work"). **Three items before 98 and 58**: 99 (the views: PR 221), 100
(album pictures and the cables' sand: PR 222), 101 (songs by ear). Note by note (the mockups: `scripts/mockups-220/`):
- **Note 1, are the newer sounds used in Roll a song?** Counted over every kind: not enough. Never used: the ambient sounds'
  Near–Far and Breathe, Chop's Spread. In one kind only: Climb and the slow LFO (Slipstream), Skip (Jersey), all six
  guitars (Fuzz), drums made with the Synth (Homemade), Sizzle (Soundtrack). Item 101, in some songs of a kind, never all: rain far away in Lofi and
  Trip hop, waves that breathe in Night drive and Dub, a guitar in Dream pop, Sunset, Trip hop, Outrun and Drag, Climb
  before a drop in Trance, Driving and Hyperpop. (Night drive turned out to have no waves; Sunset's breathe instead.)
- **Note 2, a pad's settings blend in**: **C, the rest goes dark** (item 99). A was a lighter plate with a glow, B a cream one.
- **Note 3, the Full view in the middle of the window**: yes, from 1200 px (item 99).
- **Note 4, a new project at 90 BPM**: yes; saves and links keep their tempo (item 99).
- **Notes 5 and 6, the Melody Maker's space, and the piano under the melody**: **B, the melody over a two-octave piano that
  lights**, with **C, falling notes, as a switch** (item 99). A kept today's parts with a longer screen.
- **Note 7, the Simple view's Play**: **B, solid green and as wide as the cards** (item 99). A was today's size in green, C a
  round key standing out of the bar.
- **Note 8, no ▶ in Build the song**: yes (item 99). The Full view's display still jumps.
- **Note 9, more album pictures, and any album's can be changed**: eleven of sixteen: Swirl, Night drive, City by day, Beach, Fire, Planet, Cassette, Jellyfish, Moon,
  City at night, Blossom. Two faces, Autumn, Snow, Storm and Cat were left out (item 100).
- **Note 10, what travels along a cable**: **Sand**, of the ball of light, sand, electrons, dashes, a glow and nothing (item 100).
- **Note 11, Roll a song**: a Soundtrack-like kind in Ambient, bright, by ear (11a); Bells out (11b); Garden's Drift isn't always
  Glass, nor are Sunset's, Synth-pop's, Arp storm's, Drag's and Final boss's always the same (11c); Trance never left: it's
  called Uplifting, so its name goes back (11d), and Dubstep, UK garage, Disco house and Electro are the genres Club hasn't,
  to hear; Homemade stays as it is, with two or three relatives (11e); Phase, Marbles, Wonky and Dungeon out (11f to 11i); a
  second Underwater kind (11j). A kind that leaves the list keeps its songs (item 101).
- **What was kept by ear** (item 101: PR 223; docs/patterns.md, "Styles", "Songs by ear"): Cinematic, Dubstep, Kitchen and
  Machine room in both versions, one UK garage and one Chase. **Left out by ear**, so not to be offered again as new: Disco
  house, Electro, Toy box (music boxes and squeaks made of the Synth), Coral reef (so Underwater still has two kinds: another one is
  for the maintainer to ask for), the bright UK garage and the running Chase. **Newer sounds**: Haze and Strings in Garden, Strum in
  Outrun, Haze in Sunset, Pump in Synth-pop, Tide and Reverse in Drag; left as they were: Dream pop, Arp storm and Final boss's
  chords, and a guitar for Trip hop's or Sunset's tune. Lofi's rain far away, Sunset's waves in and out.
- **Note 12, a new fill for Chop**: two of four kept by ear, Echo out and Half speed (item 101: PR 223). Freeze (one moment held
  still) and Triplets were left out.
- **A list to choose a kind yourself** (Claude's idea, for 11d's "I don't see it come up"): **no**.

Decided in the review after PR 224 (the maintainer's fifteen notes, 31 December 2026, "The new stop date for work on this
version of the app is the end of January instead of the end of December"; Claude's review page "Ephemeral Wave: your notes
after PR 224", private to the maintainer, eleven choices, some to hear; the answers in CLAUDE.md, "Planned work"). Each
note was checked on the built app. **Items 102 to 108 before 58**, the last week of January for faults only. Note by note (the
mockups: `scripts/mockups-224/`; how the page's sounds were made: `scripts/audition-notes-224/`):
- **Note 1A, the screen shakes**: scroll bars, from the sand's canvas and the turning plates (item 102: docs/cables.md, "The
  shaking screen").
- **Note 1, a bass (the fish) for Bass**: **Boom**, of five (Phones, Plaque, Player and Speaker the others), **without the
  red inside its mouth** (item 103: docs/play-view.md, "The pictures").
- **Note 2, the Mod page in the Simple view**: **A**, of three: no false knobs, and a screen of its own for Noise. **No words
  under the pictures** ("slides up and down", "louder, softer"); a greyed-out key keeps its reason ("No Pulse pads",
  "FM off") (item 103).
- **Note 3, the settings menu**: as it is, with the flat theme beside Dark: two by two (item 103).
- **Note 4, the drum pads in the Simple view**: **A**, of three: the four drums told apart while their pads are off (item 103).
- **Note 5, comparing patterns in Pedals**: **B** (item 102: docs/effects.md, "A pattern's own pedals and mix").
- **Note 6, an album played from start to end**: **version 3** (above), with an order within the album.
- **Note 7, a flat theme**: **Ink**, dark with solid colours, rather than Paper, a light one (Claude's pick) (item 103:
  docs/conventions.md, "Themes and colours"). In the menus it's called Flat, the maintainer's word.
- **Note 8, the names under KEY**: always both, or on a narrow display always the second (item 102).
- **Note 9, the piano's two octaves**: each key a place (item 102: docs/melody-maker.md).
- **Note 10, the Synth's guitars**: **only Sing stays**. Howl and Clear go, and with them two of Fuzz's versions
  (`daydream-fuzz-heavy`, `daydream-fuzz-bright`); songs saved with them still play, so their ids and sounds stay in the
  code. Three made with a string, a pick and a speaker (Velvet, Glide, Stack) were heard and turned down, so there's no other
  guitar for the Synth. Drift's Strum, Reverse and Shimmer weren't in the note and stay (item 104: docs/guitar.md).
- **Note 11, a calmer Lofi**: **Downtempo**, both versions: Dusty break (86 to 94 BPM) and Desk lamp (72 to 80, with rain)
  (item 104: docs/patterns.md, "Styles").
- **Note 12, the song's crash**: **Backwards** beside Sizzle, one crash for the whole song, with Level and Tune, on a key beside
  SONG. It starts before the place that's marked. Gong, Water gong and Trash were turned down (item 104: docs/patterns.md,
  "The song's crash").
- **Note 13, "a tribal type"**: Claude's name for it was Drum circle. **Dance floor and Slow ritual** stay, Fire circle doesn't. **Not in
  Experimental** (the maintainer: "they might be better suited for other genres … what do you think?"): Dance floor goes to Club as **Afro
  house**, which is what it is (120 to 124 BPM, a steady kick under congas and toms), Slow ritual to Ambient as **Ritual**.
  Claude's names; the maintainer may change them (item 104: docs/patterns.md, "Styles").
- **Note 14, what the genres lack**: all six that were offered, after measuring the rolled songs (in Drum and bass and Dubstep the bass is almost
  only a low hum that never moves): **a bass that moves**, **Pump** (everything dips on the kick), **a real drummer** (a break
  that's never quite the same, in a room), **sweeps** into the drop, **chopped voices**, and **patterns two bars long**
  (Claude had put that one in v3: it touches the pads, the saves, the export and every view, and it would give an ordinary
  four-chord song its room). Each is heard first on a listening page made in the app itself (items 105 to 108).

Decided on item 105's listening page (the maintainer, 1 January 2027; `scripts/audition-bass-105/`):
- **A bass that moves**: Churn, Growl and Wobble; **Talk** (a bass that says a vowel) turned down. Liquid, Minimal and UK garage get
  Churn, Jungle Wobble, Dubstep Growl; **Halftime and Trap stay as they are**.
- **Pump**: **Steady**; Late and Snappy turned down. A lot in Deep and Slow rave, a little in Driving, none in Dream pop; Trance too, asked after
  ("Pump in Trance"), between the two.
- **Where**: a tile for each on Bass's page (rather than a switch beside Saw | Square), and a fifth pedal (rather than a switch on
  the rail's mixer).
- **The loudness**: "a lot of the new ones in the examples provided were too loud compared to the rest of the music": set lower,
  and measured against each song (docs/bass.md, "Three sounds that move").
- **Chop's Skip, Spread and Scatter** ("I know some definitely do not like SKIP SPREAD and SCATTER") went out of the Cut list and
  out of Roll a song, and 1/16, 1/8 and Trance stayed beside Pump. **The wrong way round**: Claude had misread it; item 115 brought the
  three back and took 1/16 and 1/8 off the list (docs/effects.md, "Chop").

Decided on item 106's listening page (the maintainer, 1 January 2027; `scripts/audition-drummer-106/`; asked before it "where are the drum
sounds come from?", then "Both, side by side"):
- **The drummer**: **Recorded** in Jungle, Liquid, Trip hop, Downtempo and Fuzz, **Made** in Dream pop, so both kits are in the app
  (docs/drums.md, "The drummer"). Only the kinds that were heard have one in Roll a song; any song can be given one.
- **The sweeps**: **Boom** in Trance, Halftime and Driving, **Wind and boom** in Heavy dubstep. **Climb** (a note of the key sliding up two
  octaves) and **Thin** (no new sound: the song loses its lows, then its middle, and it's all back on the drop) picked nowhere, so they aren't in the app (docs/patterns.md, "The song's sweep").
- **Where**: the drummer as **Machine | Drummer** in Drums' Sound header, with a card of its own; the sweep as **a third mark on each
  cell** and a key beside the crash's.

Decided in the review after PR 229 (the maintainer's nineteen notes, 1 January 2027: "push back on any updates you disagree
with"; Claude's review page "Ephemeral Wave: your notes after PR 229", private to the maintainer, eleven choices; the answers in
CLAUDE.md, "Planned work"). Each note was checked on the built app. **Items 109 to 114, before 107, 108 and 58.** Note by note (the
mockups, drawn in the app itself: `scripts/mockups-229/`):
- **Note 1, the guitar helper is too large, and Solo**: **along the bottom** (a strip, rather than a small window you drag). Solo
  showed every note of the key on twelve frets, about 47 dots. It becomes **Play along**: one place for the hand and five notes
  that always fit, the ones that fit best now in green, a little house on the one that sounds like home (item 111: docs/guitar.md, "The guitar helper"). Claude's, in building it: four
  frets, not the mockup's five, so each finger has one.
- **Note 2, the spectrogram after New**: a fault (item 109: docs/rail.md).
- **Note 3, pattern presets on a phone**: they had moved into Edit as A to F came. Sound and Pattern share a row, each half as
  wide; a tap on the name opens the list, the little arrows go (item 112).
- **Notes 4 and 5, the cables**: no sand, slightly lighter on a note; **Amber, Violet, Blue** (of three a theme), Flat's orange stays
  (item 109: docs/cables.md).
- **Note 6, the phone's LFO and Noise page**: **B**, the LFO over Noise, each across the page (item 112).
- **Note 7, the labels under the pads**: under both rows, and the rows as wide as the pads (item 109: docs/synth.md).
- **Note 8, help, and a game**: both. Help behind the ? key: about 50 short answers found by everyday words, each with a **Show me**
  that lights the real control, as the tour does. **The Quest**: eight levels in the Simple view (Heartbeat, Backbeat, Low end, Your own
  sound, A tune, A to B, Space, A whole song) that build one real song by hand, the player's to keep; each earns a dice or a
  feature, Roll a song last. **Pushed back, and agreed**: nothing is locked outside the Quest, as Roll a song is a new visitor's best
  first minute. **Both secret levels**: Underwater level (the song starts muffled, each right thing opens the filter) and Boss battle
  (the boss plays a riff on the bass, the drums answer) (item 114, after the others, so it teaches the app as it will be).
- **Note 9, Roll a song caught up**: of its 66 kinds the drummer is in 6, a moving bass in 6, sweeps in 4, Pump in 4. To try, each heard
  before and after: the drummer in Noir, Gaze, Chase; Pump in Progressive, Night drive, Sunset, Synth-pop, Hyperpop, Afro house;
  sweeps in Progressive, Outrun, Jersey, Final boss, Jungle; a moving bass in Boss, Final boss, Hyperpop (item 113).
- **Note 10, what the phone lacks**: only a way to build a song by hand, so **a smaller version of the Simple view's Song sheet**: patterns
  in order, how often each plays, copy, rain and waves. Chop, the crash and the sweeps are left out there; they still play (item 112).
- **Note 11, the kind in the style's list**: out of it, but on a phone, the only place that says it there (item 109: docs/patterns.md,
  "What was rolled").
- **Note 12, SONG'S and MASTER**: SONG, and one size (item 109: docs/effects.md).
- **Notes 13, 14, 15 and 17, the song's name, Save and the File menu**: **menu A**, as Roll a song's list but larger, over a page gone
  dark; fewer rows, the rarer ones in a second list ("Save to a file" becomes "Download this song"). The name is plain text with
  room for about 50 letters, a click renames it, and a new song says "Unnamed song" in italics (its box was empty after New, a
  fault Claude found). Save goes into the menu with its Ctrl S. **Pushed back, and agreed**: the dot gets a word, Saved or Not
  saved, as green and yellow look alike to some, and a click on it saves (item 110: docs/projects.md, "The top bar and the
  File menu"). Claude's, in building it: a song nobody has saved says Not saved, a first visit's beat too (it read Saved).
- **Note 16, Pattern Tools**: **A**, of two: the five rare keys small, Octave large; the keys that turn pads on show little pads, the ones
  for loudness bars (item 111: docs/patterns.md, "Tap tempo and Move").
- **Note 18, Tie**: a fault (item 109: docs/bass.md, "How loud a tied note is").
- **Note 19, Drift's picture**: **A**, of two: in, held, out, from edge to edge whatever they are, its two rings still dragged (item 111: docs/drift.md).
- **The order**: patterns two bars long last but one, and the one to leave for v3 if January gets short: help and the Quest matter more to
  a first visitor.

Decided in the review after PR 232 (the maintainer's eight notes, 1 January 2027: "push back on any updates you disagree with"; Claude's
review page "Ephemeral Wave: your notes after PR 232", private to the maintainer, five choices: "Cut list: Trance only. Dot: A. Rename: In
the File menu. Drums: Bigger drums. Sub: B. Start item 115."; the mockups, drawn in the app itself: `scripts/mockups-232/`). **All eight in
one PR, item 115, before 112.** Note by note:
- **Note 1, Chop's Cut list**: Skip, Spread and Scatter back, first in the list, and **of the other three only Trance stays** (not all
  six, nor none of the three: 1/16 and 1/8 are near what Pump and Trance do). Songs saved with any of them were never touched (docs/effects.md, "Chop").
- **Note 2, Sub under Churn, Growl and Wobble**: it was heard and not drawn. **B**, a blue line of its own (A was the wave getting thicker) (docs/bass.md).
- **Note 3, the dot**: **A**, the dot then the name, at the left after Redo (B had them in the middle, C the dot at the name's far side): an
  indicator, not a word, not a key; the name isn't a box. Claude's word beside it in item 110 was against their note. **Rename in the File
  menu**, rather than only by Save a copy…, as a typo shouldn't need a copy (docs/projects.md, "The top bar and the File menu").
- **Note 4, All's heading** and **note 5, the list opens where it was left**: as asked (docs/projects.md, "Albums").
- **Note 6, ten songs an album**: as asked. **Pushed back, and agreed**: it never gets in the way of Save, and an album that has more keeps them.
- **Note 7, the Sounds shelf**: asked for a reason to keep it. There were two, hearing a sound without putting it in a slot and deleting a
  kept one; neither worth half the card. **Out, and the four drums larger** in its place (rather than as they were with the room left
  empty); a sound picked is heard, the kept ones have a ✕ in the list (docs/drums.md, "The Drums machine").
- **Note 8, "8 kicks" and the milliseconds**: how many recordings the drummer picks from, by how hard a hit is, so nothing to choose: out, with
  the lengths.

Decided in the review after PR 233 (the maintainer's nine notes, 1 January 2027: "push back on any updates you disagree with"; Claude's review
page "Ephemeral Wave: your notes after PR 233", private to the maintainer, nine choices: "Guitar window: A. Capo: Off at first. New ambient
sounds: Coyotes, Stream, Morning birds, Train tracks. Thunder: Take it out. Your files: Drums. Reverse: Once a bar. Synth sound: A. Two-bar
patterns: Version 3. Your picks for the rest."; the mockups: `scripts/mockups-233/`; the sounds: `scripts/audition-ambience-233/`). **Items 116,
117 and 118, before 112.** Note by note:
- **Note 1, the guitar helper moves the page**: it was a strip along the foot by their own pick after PR 229. **A, a small window** (B was wide
  and low) that's dragged by its top edge and pulled larger by its corner, and opens where it was left; nothing behind it moves, and all of it
  still works. The small views keep the whole screen (item 116).
- **Note 2, its words**: no note needs a capo; "G sounds as A" was a G shape with one on, "Am7, for Am9" a plainer chord that fits. All such words
  go, with "Your hand" and "counted from the neck's end"; "Frets 4 to 7" stays. **The capo off until it's turned on** (rather than gone).
- **Note 3, the drummer's words**: "Your beat, plus fills", and a small ring on the kit's key while its drums are fetched, the first time only
  (a kit already fetched said "Fetching its drums…" too).
- **Note 4, more ambient sounds**: nine made in code, since Claude couldn't fetch free recordings in that session. **Picked: Coyotes, Stream, Morning
  birds and Train tracks** (in time with the song), as they're heard on the page; turned down: a café's crowd, a city street, wolves, a campfire and a
  steadier storm. **Thunder out** of the row (its two claps in 24 s follow nothing); a song saved with it still plays it. Eight keys fill the row (item 118).
- **Note 5, a sound of one's own** (item 44, back from "Put off"): in **any of the four Drums slots**, "Your own file" at the top of a slot's list, or a
  file dropped on the slot; what the browser can play, up to 10 MB, the first 5 s kept in the song; it never leaves the computer; a share link
  leaves it out. Not the Synth's Sample key now (item 118).
- **Note 6, Drift's presets in Roll a song**: counted over 4,400 rolled songs. Haze 27 %, Strings 25 %, Tide 20 %, Glass 6 %, Pump 3 %, Strum 2 %, Trance
  2 %, Reverse 0.5 % (one of Drag's three), Shimmer never. Shimmer, Reverse, Strum and Trance get more in item 113.
- **Note 7, Reverse**: it worked as it was made, two swells a bar. **Once a bar**, rising into the next; a saved song keeps its two.
- **Note 8, the settings dim the page**, as the File menu does: as asked.
- **Note 9a, the Synth's Sound**: **A, all on one page**: the waves, Sing, Sample and Random one set of larger keys, twelve even places; then two
  straight rows; Pitch, FM and Unison without their screens, with all their knobs. (B had the waves along the top; C two pages.) The Noise card's six
  keys: see the follow-up below.
- **Note 9b, Pattern Tools**: the two dice out (Roll a song never used them). Both mockups turned down (A, everything but the pads behind a
  More key; B, Claude's pick, three tabs): "show all pads, loudness, and octave up and octave down in 1 view and then the More to contain the other
  move tools". Drawn again so, C and D.
- **Note 9c, Falling notes** show the next pattern's own notes in Song mode: as asked.
- **Note 9d, lo-fi and pump** as tall together as the other three, the same gap between. Then, on the mockup: their names halfway between ON/OFF and
  the foot, and Pump's picture filling its display (its depth is Amount, so a low one left the lower half empty: now it dips further, filled under it).
- **Two-bar patterns (108) to v3**, as these are three more PRs in January.

The follow-up ("Ephemeral Wave: three things, drawn again", 1 January 2027, two choices): "Pattern Tools: D. Noise presets: On the Noise
row." **Pattern Tools D** (item 117): the pads, the loudness and Octave in one view, Octave and More beside the screen, the other five moves behind
More (C had the two along the foot). **The Noise card's six keys** (item 117), which layout A had taken out, go behind a small key at the Noise row's name
under the pads. With it, a rename: "something more like "quick-draw" and "loudness" … rather than sentences": **Quick draw** and **Loudness** over Pattern
Tools' two rows (done in item 116).

Decided in the review after PR 234 (the maintainer's six notes, 1 January 2027; Claude's review page "Ephemeral Wave: your notes after PR 234",
private to the maintainer, seven choices: "for the easier guitar chords step, i like the small shapes most. I like when there are the "x" on the left
side indicating don't play those strings. Can you also indicate visually by dimming the strings that shouldn't be played? Top cord: E. Drum solo:
A, C. Small window: B. Tablet: A. Telephone: B. Guitar chords: Small shapes. Plan: Your order."; the mockups, drawn in the app itself, and the solos:
`scripts/mockups-234/`). **No new item: each note joined one already on the list.** Note by note:
- **Note 1, a cord from the top bar to the middle**: **E, the middle's own cord**, from a socket on the bar's face into the pads' top edge. Turned
  down: A, a flat lead lying in the gap; B, a ribbon cable, a strand for each instrument; C, a curly cord; D, hinges (item 117; docs/cables.md).
- **Note 2, how the drummer works**: answered (docs/drums.md, "The drummer"). **2b, a drum solo**: **A, the groove opens up, the bass staying, and C, round
  the kit, the other instruments stopping**; B, question and answer, turned down. Four bars, in about one song in three, in the kinds with
  the recorded drummer only, written by hand as the fills are, a crash as the song comes back (item 113).
- **Note 3, the order in a small window**: **B, the four instruments always at the foot** (A had them over the pads). The top bar, the transport, the pads,
  then the tabs; the rail is a fourth tab, Song, so the page is 15 % shorter; Play joins the instruments once the big one is out of sight (item 112).
- **Note 4, the tablet's top left**: **A, two even rows of keys**, Play the widest, under a larger display with the song's parts lettered along its foot and
  the knobs two by two, 1.42 times as large, each with its name and number beside it. B had the keys down the right, C four in a row (item 112).
- **Note 5, the lo-fi pedal's telephone**: **B, the red telephone by itself** (A, Claude's pick, had it on a key's cap; C was a candlestick one). It has to
  look like something to press: docs/effects.md, "The tape pedal" (item 117).
- **Note 6, bar chords are hard**: **small shapes** (three or four strings) wherever the usual chord is a hard one, the easy ones as they are; the capo stays
  behind ⋯. Of 1,920 rolled songs none has a hard chord left that way; 47 % with a capo, 11 % as it is. **With the maintainer's own addition: the × at the left of a string
  that isn't played stays, and that string is dimmed along the neck.** **6b: fret numbers** under the neck, in Chords and in Play along, the neck's
  real ones behind a capo too, those with a dot on a guitar brighter (item 118).

Decided in item 117 (Claude's, in building it): **the Sound layout is the same one at every width of the Full view**, not only on a computer's; **More closes again**
on the next visit, as the five moves are the ones used least; **Noise's list stays open** until it's pressed away from, so two layouts can be
compared; the cord **makes way for a long song's name**, which keeps its 50 letters.

Decided in item 118 (Claude's, in building it): **thunder's key shows only in a song that has it**, so an old song can turn it off; **in a narrow Simple view the strip's knobs and level are behind "⋯"**,
so each of the eight keys stays as large as a finger; **Roll a song uses the four new sounds** where they were heard to fit (Float, Trip hop, Dream, Garden), and no thunder; **the train's
wheels go half as often over 130 BPM**; **a file is no louder than the kit's Kick**, as the maintainer asked of new sounds before, and the one it replaces in a slot stays in the list until it's deleted
there; **the capo is still worked out from the usual shapes**, as the small ones leave nothing for it to make easier.

Decided in item 112 (Claude's, in building it): **the phone's Song sheet has one row of letters**, for the brush and for where a copy goes (the mockup had two);
**it opens from SONG pressed again and from Edit**; **copying a pattern doesn't change what plays**; **its ambient sounds are all eight** (the mockup was from before item 118, with
five); **the Simple view's sheet stays as it is**. In a small window **Play is at the foot only while the transport's is out of sight**, and **it still opens on the Sound tab**.
On a tablet **the song's strip keeps its room with no song**, so rolling one moves nothing.

Decided in item 113, by ear (the listening page "Roll a song, caught up", private to the maintainer, 2 January 2027; `scripts/audition-rolls-113/`; the maintainer: "Drummer in Noir: Dusty.
Drummer in Gaze: Heavy. Drummer in Chase: Today. Pump in Progressive: Pump. Pump in Afro house: Pump. Pump in Night drive: Pump. Pump in Sunset: Today. Pump in Synth-pop: Today. Pump in
Hyperpop: Today. Sweep in Progressive: Both, Boom. Sweep in Jersey: Boom. Sweep in Outrun: Boom. Sweep in Jungle: Both, Boom. Sweep in Final boss: Both, Boom. Bass in Boss: Churn. Bass in Final
boss: Today. Bass in Hyperpop: Today. Chords in Gaze: Strum. Chords in Slipstream: Today. Chords in Cinematic: Today. Chords in Trip hop: Today. Chords in Haunted: Today. Chords in Witch house:
Today. Chords in Night drive: Today. Chords in Liquid: Today. Solo in Trip hop: A, C. Solo in Fuzz: A. Solo in Jungle: A, C. Solo in Liquid: A. Finish item 113."). **Turned down**: a drummer in Chase;
Pump in Sunset, Synth-pop and Hyperpop; the Wind by itself in any of the five; Growl, Wobble and a moving bass in Final boss and Hyperpop; Shimmer, Reverse, Strum and Trance in the seven other kinds they were tried in, and Shimmer in Gaze;
the solo round the kit in Fuzz and Liquid. **Claude's, in building it**: a solo is **a pattern of its own**, so it's seen and can be moved, copied or taken out; **Drum solo is a key on the drummer's card**, so a
song built by hand can have one; **a pad changed ends it**; Noir and Gaze, new to the drummer, have solos as Trip hop and Fuzz do; Dream pop, whose kit is the made one, has none.

Decided in the review after PR 238 (the maintainer's seven notes, 2 January 2027; Claude's review page "Ephemeral Wave: your notes after PR 238", private to the
maintainer, two choices: "for the phone redesign, I think I like B the most, but I don't like the button and metal nut that surrounds the phone. Can we try that phone logo just
flat on the pedal without the circle and nut border? Flip tab: A. Telephone: B. Start item 119."; the mockups, drawn in the app itself: `scripts/mockups-238/`). **All of it is one item, 119**, before
Help and the Quest. Note by note:
- **Note 1, a tab at the side instead of All cables**: **A, a tab made like the other keys**, called Flip: the shortest, and still right for turning back. Turned down: B, a studio rack's
  metal handle; C, a pull of stitched cloth in the cable's color (docs/cables.md).
- **Note 2, the numbers beside the albums' names**: out, and All's with them, so the four keys match; an album's heading still says "9 of 10 songs".
- **Note 3, the patterns listed in Export audio**: out; the line with the length stays.
- **Note 4, the cable between the pads and the parts stays** while they're turned round, in the same socket. It can't be pulled.
- **Note 5, the lo-fi pedal's telephone**: B's drawing alone, printed flat, no key and no nut. Turned down: A, the handset in a slot (Claude's pick); C, the whole telephone on a screwed plate.
- **Note 5, the second one, the message over the cables**: out; its words are the Flip tab's tip.
- **Note 6, the wrong notes in Falling notes**: a fault of Claude's since item 116, and a test for it (docs/melody-maker.md).

Two more came with the picks: "the guitar helper is too large on simple view" (it's the small window there too, in the corner over the transport: docs/guitar.md), and "some sort of bass pattern
that shows up in jungle songs that sounds silly": the walk, gone from drum and bass, which has two long lines of its own (docs/patterns.md, "The Song dice"). **The walk stays in the
other styles' songs** (asked in PR 239, as they had named only jungle; the maintainer: "Keep the walk").

Decided in the review after PR 239 (the maintainer's six notes, 2 January 2027; Claude's review page "Ephemeral Wave: your notes after PR 239", private to the
maintainer: "FX page: B. Instead of Into the pedals: Synth FX. Phone view key: A. Room: After the Quest. Rooms: Cozy studio. Smaller synth setting: Yes. Start item 120."; the
mockups, drawn in the app itself: `scripts/mockups-239/`). **Notes 1 to 5 are one item, 120** (PR 240); note 6 is item 121, after the Quest. Note by note:
- **Note 1, the Simple view's FX page**: **B, six boxes alike**, the ambient sounds one of them, and **Synth FX** in place of "Into the pedals" (docs/play-view.md). Turned down: A, the
  pedals as they were with wider bands (Claude's pick); C, one pedal large at a time; the words FX level and Effects.
- **Note 2, the flash on Drums' Sound page**: a fault, and a test for it; no other page of the Simple view does it (watched frame by frame).
- **Note 3, the Scale list cut off on a phone**: a fault; every list keeps clear of the foot now.
- **Note 4, Play in the bottom row for good** in the Full view under 720 px.
- **Note 5, the Phone view button**: **A, a small key in the top bar** with a phone on it. Turned down: B, in the File menu alone.
- **Note 6, a room behind the app** ("like it's a piece of hardware sitting on a desk in a moody, cozy room"): yes, **after the Quest** (item 121), and it can wait for v3 if January runs short. One room, the
  cozy studio with its window: the rain, the wind, the birds and the train that are playing are seen in it. Computers' Full view only, off until it's picked, a row of its own in the gear beside the themes, and a
  setting under it that makes the synth smaller, so more of the room shows. Not now: the dungeon and the beach.

Three came with the picks: **the top bar cleaned up** on a phone's Full view (Undo and Redo in the File menu, the guitar helper a show and hide in the gear: docs/conventions.md, "Layout");
**"not the song's" gone** from under the pedals (docs/effects.md); and **the four knobs, Volume, Tempo, Swing and Feel** ("I don't like the spacing and arrangement of the 4 knobs … I
also don't like their labels"): item 122, before the Quest; three looks at each of a computer's, a tablet's and a phone's width (`scripts/mockups-240/`), not picked yet.

Decided in item 120 (Claude's, in building it): the FX page is **three across and two down upright too**; **a phone has the short top bar whichever way it's held**, and with no foot sideways its Play stays at the
top there; **JUST B's tip still names the pedals that aren't the song's**, as it shows only when it's pointed at.

**What "done" means for v2** (the page after PR 206's list; until it's met only faults get in, and new ideas go to
v3): a song can be rolled, changed, saved and exported with the keyboard alone, in the Full view and
the Simple view; no words too small or too faint to read; the tour runs in all three views and can be
skipped (since PR 211); a test visit shows in the counter and a test message reaches the feedback address; an old
save, an old share link and a backup still open; the maintainer has tried it by hand on their Pixel,
the old iPad and a Windows laptop, and an iPhone if they can borrow one; they have made three songs in
it that they'd post, whose links are the launch; the notes for coming back have been followed once, by
someone starting fresh.

Decided in item 84 (Claude's, in building it): **"My song 1"** filled in at a first Save, so OK is
enough, rather than a silent name or an empty box; **the safety copy opens by itself**, marked as not
saved, rather than asking "Restore?"; it's no save, so no list or backup shows it; **a save is in one
album or in none**, not in several; the album's covers are drawn (a sun, a sea, hills), not picked from
pictures (since item 100, any of fourteen drawn ones); Clear all is the Full view's only.

Decided in item 85 (Claude's, in building it): **one typeface in two cuts**, Recursive, which Sunrise
had already, rather than a second family; the letters grew inside the lines they had, so **no card is a
pixel larger**; **a style that leaves the list keeps its songs**, their name and their dice, until
another is picked; the menu's edge is **the same lilac in every theme**; Play with nothing to play still
starts, so a pad tapped is heard; the second Play in a low window lost its word, for the "↑ Pads" key
beside it. Left for item 86, whose subject they are: the names of File's rows, "Reset", the export's
"Effects stems" and where the keyboard is; for 87, "Humanize".

Decided in item 88 (Claude's, in building it): the messages are **at the foot, in the middle**, in every view,
rather than a corner, which a phone's key and the Simple view's bar have; the four parts meet at **Sound's
height**, not between the shortest and the tallest, as Sound can't be shorter without smaller knobs; the tour
**asks before its second half** on a first visit; the drop's bass is **only for new rolls**, as a saved song
is as its maker heard it.

Decided in item 89 (Claude's, in building it; docs/cables.md, docs/conventions.md, "Themes and colours"): the
**ambient sounds, the key and the range left the back** with Song, Chop, Master and Snap, as they only turn on
or go nowhere, so the drums are the one other set of keys there; Sound keeps **one bay, the instrument's on the
pads**; a socket that's in, clicked, comes out, whichever end; **Analog's Drift plates are warm** too, and the
page before the app starts is Analog's brown; the themes keep their order in the menus.

Decided in item 86 (docs/accessibility.md). The maintainer: "It doesn't have to be absolutely 100%
accessible. If there is something that is slightly too small or something a little off, and if it's more
hassle than worth it or it changes too much of the way the app functions or looks, don't worry about it."
**Left as it is, on purpose**:
- **Space always plays**, on a focused key too, as in music apps. Enter presses the key, and the help
  says so.
- **Small targets in the Full view**: a pad's ⋮ (22 × 14 px), the song cells' ×N, Chop and Crash (25 × 8 the
  smallest), the tempo's − and +. They have names, the keyboard reaches them, and the Simple view and the
  phone have the sizes for fingers. One key a cell that opens a small window (×N, Chop, Crash, Play from
  here) is for v3.
- **The Song part's cells and the backs' sockets are a Tab stop each**; the pads, drum steps, rows and
  tabs are one a row.
- **In high contrast** the screens, the knobs' arcs and the backs are drawn as they always are: it's the
  keys, pads and lamps that had vanished.
- **A window less than 870 px wide and 560 tall** gets the Full view, as before: the Simple view's pads
  would be slivers.

Claude's choices in building it: a damaged number is held to its knob's range rather than the file
refused; the songs-as-files page stands alone, none of the app's code in it, rather than a safe mode in the
app; an export is built a bar at a time in the engine it had, rather than in a new one.

Decided in item 87, by ear (the listening page "New kinds of song"; the maintainer): sixteen new kinds
kept, three of them made again first: Drill and Sigil ("too metallic and/or bell like") and Gaze ("not a
blurred wall of sound as described"). **Dub isn't a Lofi**: made again with a hip-hop beat, as they asked, it
was turned down for the one before ("I like the before better"), which is in Ambient. **Of three opening
beats, Groove (a club beat) was left out**. Two bars a chord in slow songs, Drift softer in a new project, crickets
and thunder evened.

Claude's choices in building it: Feel is **the same each time**, worked out from the bar, the instrument and
the step, not rolled; the Simple view and the phone have **no second number beside Swing's**: tapped, it opens
a sheet with both; **the sixteen kinds are in styles that were there**, still eleven; presets, dice and Any
style leave Feel alone; a kind's songs that hold one chord a pattern (Drag, Sigil, Jersey…) keep doing so, as it's
their sound; the octave keys stay beside the new Note keys, not one instead of the other.

Decided in item 57 (the pick page "Quick tour looks"; the maintainer: "B spotlight"): the page goes dark and
one thing is lit. **Not kept**: a small note beside the control (A); a paper tag tied to it with string (C,
Claude's pick). Agreed before it, in the review after PR 206: five steps, each done for real or passed by
Next; once, on a first visit; never over a friend's link; nothing played by itself.

Claude's choices in building it: the lights **come up after each step**, so the app is seen and heard between
them (the look's one drawback was that it hides the app); every control works in the dark, and one that isn't
the step's brings the lights up rather than being refused; **the help's Start here lists the same five steps**,
with Show me over them; a visitor who came by a friend's link **gets the tour the next time**, with a beat; it
isn't shown to people who had the app before it, nor used for what's new; it doesn't lead into the Full view's
boxes, as Compose, the cables and Chop are for the v3 lessons.

## On hold

On hold (ask the maintainer before starting; put on hold after PR 33, "not now"):
- **ESLint** (put off after PR 52, the maintainer's call), once ESLint and typescript-eslint
  move to `minimatch` 11 (see "No linter yet"). Checked after PR 37: ESLint 10.14 and
  typescript-eslint 8.72 still need `minimatch` 10, and `npm audit` reports 10 moderate
  advisories for them.
- **A second oscillator (VCO 2)** (put off after PR 52): as on the DFAM and Edge, its own
  interval (a fifth, an octave, detuned) and level, maybe hard sync or VCO 1 → 2 FM; a card,
  both engines, presets, the dice, saving. It must sound unlike the FM card's modulator, which
  is already a second oscillator.
- (A second 16-pad lane, put off after PR 52, is planned now as the machines, items 3–6.)
- ~~**Patch cables**~~: done in item 83 (PR 206), on the parts' backs (docs/cables.md), so none lies
  over a control. As it was put (after PR 49: the maintainer wanted to tweak the layout more first): animated cables from the LFO to what it moves (Cutoff, the Pulse tile, the pads), swaying a
  little, never over a control, still with `prefers-reduced-motion`. They depend on where
  things sit.
- ~~**The logo**~~: done in item 93 (PR 216; docs/conventions.md, "The logo"). It was put off after PR 42, the
  last part of the layout project (PR 41).
- **MIDI keyboard latency** (put on hold after PR 37). The maintainer hears a delay between a
  key on a MIDI keyboard and the sound (wired), even with Attack at its 1 ms minimum. Measured
  after PR 37: the page handles a MIDI message within about 1 ms (2 ms at worst, while the
  screen views draw), builds the note in about 0.3 ms and plays it 3 ms ahead. The rest is the
  sound output. On the maintainer's Windows PC, Chrome reported a 10 ms buffer and 64 ms for
  the sound device (`baseLatency`, `outputLatency`); asking for the smallest buffer
  (`latencyHint: 0`) left the buffer at 10 ms (Chrome's minimum there) and the device at 56 ms,
  8 ms less. So the output (the device, HDMI or a monitor's speakers, audio enhancements,
  spatial sound, a maker's sound app) is the place to look; if it ever comes back: a Low
  latency switch for the 8 ms (it takes effect after a reload, as Chrome sets its buffer when
  audio starts) and a readout of the delay and of glitches (`AudioContext.playbackStats`). The
  amp envelope's attack is an exponential ramp from −80 dB, so the 20 ms default sounds about
  15 ms late; a linear or higher-starting ramp would sound at once.
- **User-saved presets, and more built-in sounds** (the maintainer isn't sure they're needed,
  after PR 37). A user preset could be the sound part of a snapshot (`soundKey()`'s parts) in
  IndexedDB next to the projects; more built-in sounds as new sound features arrive (toms,
  hats, organ and hollow sounds). Built-in patterns came with the layout (PR 41).
- **MIDI clock sync and MIDI out** (from the "More MIDI" item, whose MIDI learn came in PR 36;
  the maintainer isn't sure they're worth it). Clock sync would follow a DAW's or drum
  machine's tempo and start/stop (the 25 ms scheduler would have to follow incoming clock
  ticks, 24 a quarter note, which jitter); MIDI out would send the pattern's notes to another
  synth, timed against the audio clock.
- (Several patterns chained into a song: planned now, item 2.)
- **32 steps, or per-lane lengths** (the export code's types already allow 32; "Last step", a
  Maybe above, is the smaller version).
- **Per-step parameter locks** (for example a different filter cutoff on each step). Each
  note is built from scratch, so per-note settings (FM, unison, filter, envelopes, noise) can
  vary per step. Delay and reverb are shared by every note, so per step they become send
  amounts, not per-step effect settings; per-step drive would mean moving drive into each
  note. UI idea: select a step with its settings dot, then the knobs you turn change that
  step only. Build on velocity routing (PR 28).
- **More sound sources, part 2:** plucked string (Karplus–Strong, which needs an
  AudioWorklet: a `DelayNode` in a feedback loop can't be shorter than one render quantum, 128
  samples, which caps the pitch around the F above middle C; AudioWorklets also run in the
  `OfflineAudioContext` used for export), metallic (several square waves at odd ratios, as the
  808 makes cymbals and cowbell) and struck (a click ringing tuned resonant filters).
- The old drum-lane items (lanes through the pedals with pitch, decay and pan; custom samples
  stored in the browser; drum kits; the export rendering only the synth lane; the sample paths
  that depend on the trailing slash) are overtaken by the Drums machine (item 5), a send and a
  stem per machine (item 4) and Sample a sound (PR 95). Still on hold from them: samples
  loaded by drag-and-drop (planned now, item 44), and drum slots played by MIDI notes.
- **Shared session ("jam"):** several people on one URL, for example one phone playing the
  drum lanes and another the synth. It needs a realtime relay between devices; the site is
  static files on shared hosting, so that means a third-party service (not decided yet).
  Design: one device (a laptop, perhaps plugged into a TV) makes all the sound, and the
  phones are remote controls that each show their own part, so network lag only delays when a
  change takes effect, never the beat. Phones that each made the sound would drift apart and
  flam. Also to decide: who can join (a room code), and what undo means with several people.
  Share links (planned, above) would build part of it (the project packed into a compact
  message).
