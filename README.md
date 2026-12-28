# Ephemeral Wave Studio

A percussion synthesizer and 16-step sequencer that runs in the browser:
**https://www.ephemeralwave.com/studio2/**

It's in the spirit of analog percussion synths such as the Moog DFAM and Behringer Edge: sounds
shaped by short envelopes on pitch, filter and level, played by a step sequencer. Everything
runs on your own device with the Web Audio API. There is no server and no account, and your
projects stay in your browser.

This is version 2, a rewrite in Vue 3 and Vite. The original version stays at
https://www.ephemeralwave.com/studio/ and is never changed.

## Features

- One 16-step synth lane with per-step pitch, velocity and waveform: sine, triangle, saw,
  square, a pulse with adjustable width (and LFO pulse-width modulation), organ, hollow and glass;
  any step can repeat 2–4 times within its time (a ratchet: a roll or stutter)
- Amp envelope, a drum-style pitch envelope, a filter with its own envelope, noise, FM, unison
  and an LFO on pitch, filter, pulse width, level (tremolo) or FM, free-running or restarted
  on every note (Retrigger), whose movement shows on what it moves (the Cutoff knob, the Pulse
  tile or the step pads)
- Velocity routing: a VEL switch on the Envelope, Pitch, Filter and Noise cards lets a step's
  velocity also shape its decay, brightness, pitch sweep and noise, so soft steps sound like
  softer hits
- Sample a sound: REC records about a second from the microphone (it starts when you make a
  sound), and the pads play it at their pitch through the same envelope, filter and effects
- Delay (synced to the tempo, with a ping-pong switch), overdrive (with a bit-crusher switch), reverb and a tape pedal (wear, wow and flutter, tape hiss or vinyl crackle)
- Six built-in sounds (Kick, Snare, Metal, Pluck, Acid, Bell) that set the sound without
  touching your pattern, and six built-in patterns (Pulse, Offbeat, Gallop, Rolls, Bassline,
  Broken) that set the pattern in your key without touching the sound; each with a dice that
  rolls a random one
- A melody maker: random notes or an arpeggio in a key and scale. Its notes run over a
  piano whose keys light as they play, or fall onto it. Click a key to move the
  pattern there (and hear it); pick a scale and the notes follow
- A small scope and spectrogram beside the pads, the live spectrum behind the filter's curve,
  one hit of the sound behind the envelope's, and a tuner in the melody maker
- Play it from a MIDI keyboard, and turn its knobs with a MIDI controller's (MIDI learn; Web
  MIDI: Chrome, Edge and other Chromium browsers)
- Projects saved in the browser, with undo/redo, JSON import and export, and share links (the project packed into the link)
- Export audio for a DAW: seamless loops of 1–8 bars (or with the tail), effects stems (dry,
  delay, reverb, noise, tape noise) that add up to the mix, a MIDI file of the pattern, and a one-shot of
  the sound at any note, as one .zip
- Keyboard shortcuts: Space plays and stops, Ctrl/Cmd+S saves,
  Ctrl/Cmd+Shift+S saves as a new project (File → Save as…), Ctrl/Cmd+Z undoes
- Knobs with soft stops at common values, lit up when a knob sits on one: Tempo (60, 90, 100,
  120, 140, 160, 174 BPM; it starts at 90), Swing (including a triplet feel), the middle of
  two-way knobs
- Install it as an app (Chrome or Edge: the install button in the address bar, or File →
  Install app…): its own window and icon, and it works offline

## Running it locally

You need Node 20.19+ or 22.12+.

```bash
npm install
npm run dev        # then open http://localhost:5173/studio2/
```

Other commands:

```bash
npm run build      # production build into dist/
npm run preview    # serve the build at http://localhost:4173/studio2/
npm run typecheck  # type check (vue-tsc)
npm test           # unit tests (Vitest)
npm run test:e2e   # build, then browser tests (Playwright)
```

Before the first `npm run test:e2e`, install the test browser once with
`npx playwright install chromium`.

Only production builds include the counter's script (GoatCounter, cookieless:
`build-plugins/goatCounter.js`), so `npm run dev` counts nothing.

## Deploying

Every push to `main` runs the checks (type check, unit and browser tests) and, if they pass,
uploads the build to `/studio2/` on the website (`.github/workflows/deploy-studio2.yml`). Pull
requests run the same checks. Open copies of the app (tabs and installed apps) then show "A new
version of the app is ready"; Reload switches to it.

## Working on the code

[CLAUDE.md](CLAUDE.md) is the guide: the rules, commands, checks, deploy, a map of the code,
conventions and the planned work. Each feature's notes are in [docs/](docs/): the audio
engine, the machines, saving and undo, export, phone mode, the plan's later lists, and the
history of every PR.
