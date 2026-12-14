# Item 65's audition, the page: every clip as an MP3 with its waveform (the bar lines marked), and
# the questions. python3 make_page.py WAV_DIR PAGE_DIR (WAV_DIR: render.cjs's clips; PAGE_DIR gets
# index.html and audio/). The clips are as loud as the app plays them: a gate takes level away,
# which is part of how it sounds. Since the picks were built, render.cjs no longer renders the
# candidates that weren't picked (rep-a, the chopper after the pedals, all together): their clips
# are left out of the page.
import json, os, struct, subprocess, sys, wave
import numpy as np

RAW, OUT = sys.argv[1:3]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

SONGS = {
    'house-deep': ('House (Deep), 122 BPM', 122),
    'synthwave-outrun': ('Synthwave (Outrun), 104 BPM', 104),
    'lofi-lofi': ('Lo-fi hip-hop, 82 BPM, swung', 82),
}
clips = {}
def save(clip, title, note):
    for song, (label, bpm) in SONGS.items():
        name = f'{song}--{clip}'
        if not os.path.exists(os.path.join(RAW, name + '.wav')): continue
        x, sr = read(os.path.join(RAW, name + '.wav'))
        wav = os.path.join(OUT, name + '.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '192k', os.path.join(OUT, 'audio', name + '.mp3')], check=True)
        os.remove(wav)
        a = np.max(np.abs(x), axis=1)
        p = np.array([b.max() for b in np.array_split(a, 220)])
        secs = len(x) / sr
        bar = 4 * 60 / bpm
        clips[name + '.mp3'] = {'title': title, 'note': note, 'song': label, 'secs': round(secs, 1),
                                'bars': [round(k * bar / secs, 4) for k in range(1, 5)],
                                'peaks': [round(float(v), 2) for v in p / 0.8]}

def files(clip): return [f'{s}--{clip}.mp3' for s in SONGS]

save('ref', 'The song as it is', 'No chopper')
GATE = {
    'A': ('gate-a', 'A · 1/16, half open', 'Each 16th opens for its first half, with hard edges (2 ms): a fast, mechanical chop. It follows the swing.'),
    'B': ('gate-b', 'B · 1/8, soft', 'Each 8th opens for 60 % of its length, with soft edges (12 ms): more a pulse than a chop.'),
    'C': ('gate-c', 'C · A trance pattern', 'A fixed rhythm on the 16ths, x.xx .x.x x.xx .xx. (steps next to each other open as one), 3 ms edges: the classic trance gate.'),
}
for k, (c, t, n) in GATE.items(): save(c, t, n)
save('gate-a-pre', 'Before the delay and reverb', 'Gate A where the sound goes into the pedals: the echoes and the reverb ring on through the gaps.')
REP = {
    'A': ('rep-a', 'A · Fill', 'The last beat of bars 2 and 4 is its first 16th, four times over.'),
    'B': ('rep-b', 'B · Roll', 'Bar 2\'s last 8th is its first 32nd four times. Bar 4\'s last two beats repeat the start of beat 3, faster and faster: an 8th twice, a 16th twice, a 32nd four times.'),
    'C': ('rep-c', 'C · Scatter', 'From bar 1\'s second beat, one beat in three repeats its first 16th, 32nd or 8th through the beat. Which beats is fixed by the bar\'s number, so it\'s the same live and exported, and differs from bar to bar.'),
}
for k, (c, t, n) in REP.items(): save(c, t, n)
STOP = {
    'A': ('stop-a', 'A · Stop over a beat', 'Bar 2\'s last beat slows to a halt, the speed falling evenly, silent just before the bar line; bar 3 comes back at once.'),
    'B': ('stop-b', 'B · Brake over an 8th', 'Bar 2\'s last 8th stops fast, quickest at first, like a hand on a record; bar 3 comes back at once.'),
    'C': ('stop-c', 'C · Stop, then spin up', 'As A, and bar 3\'s first 8th spins back up to speed, a little past it to catch up.'),
}
for k, (c, t, n) in STOP.items(): save(c, t, n)
save('together', 'B · A program', 'Bar 1 as it is, bar 2 ends with a fill (stutter A), bar 3 is the trance gate (C), bar 4\'s last beat stops (stop A) and the song stays stopped.')
save('gate-c-drums', 'The Drums machine\'s Pedals at 0', 'Gate C again, the Drums machine round the pedals: its beat carries on (without its reverb) while the rest is cut.')

SOUNDS = [
    {'id': 'gate', 'name': 'Gate', 'multi': True,
     'what': 'The sound cut on and off in time with the steps. A pedal could offer more than one, so keep each one you\'d like to have (or none).',
     'where': 'the gate shuts all the way here; the pedal could have a Depth knob, so it can also just dip.',
     'ref': [files('ref')], 'cands': {k: files(c) for k, (c, _, _) in GATE.items()}},
    {'id': 'where', 'name': 'Where in the chain',
     'what': 'Gate A twice: after the delay and the reverb, so their tails are cut too and the gaps are silent, or before them, where the sound goes into the pedals, so the echoes and reverb ring on through the gaps.',
     'where': 'whatever goes round the pedals (a machine\'s part that Pedals leaves out, a machine with FX off, Rhythm\'s noise layer, the lo-fi pedal\'s hiss) is never cut. The lo-fi song has no delay or reverb, so its two clips sound the same.',
     'ref': [], 'cands': {'After': files('gate-a'), 'Before': files('gate-a-pre')}},
    {'id': 'rep', 'name': 'Stutter', 'multi': True,
     'what': 'A slice of the sound repeated, in time: the start of a beat played again and again until the next. Keep each one you\'d like to have.',
     'where': 'a repeat plays back everything after it in the chain (the echoes and reverb with it), and the song carries on exactly where it would have been.',
     'ref': [files('ref')], 'cands': {k: files(c) for k, (c, _, _) in REP.items()}},
    {'id': 'stop', 'name': 'Tape stop', 'multi': True,
     'what': 'The whole sound slows down until it stops, the pitch dropping with it, as if the tape or the record stopped. Keep each one you\'d like to have (or none: it was a maybe).',
     'where': 'it happens over the end of a bar and the next bar starts in time, so nothing drifts. Near the Maybe "Horizon" (hold a button and the mix slows and freezes), but in time.',
     'ref': [files('ref')], 'cands': {k: files(c) for k, (c, _, _) in STOP.items()}},
    {'id': 'how', 'name': 'One at a time, or a program',
     'what': 'How the pedal is played. A: you choose one move (Gate, Stutter or Stop, and which) and it does that. B: it plays a cycle of moves, here over 4 bars: a fill, a gated bar, a stop.',
     'where': 'the mixer decides what is chopped: each machine\'s Pedals knob sets how much of it goes through the pedals (the last clip below, with the Drums at 0). Drift\'s held chords go through it as well while its FX is on; its Pedals only sets its reverb.',
     'ref': [], 'cands': {'A': files('gate-c'), 'B': files('together')}},
    {'id': 'pedals', 'name': 'Each machine\'s Pedals', 'info': True,
     'what': 'Not a question: how the mixer decides. Gate C with every machine through the pedals, then with the Drums machine\'s Pedals at 0.',
     'label': 'And:', 'where': 'a machine at Pedals 50 % is half cut: half goes through the chopper and half round it.',
     'ref': [files('gate-c'), files('gate-c-drums')], 'cands': {}},
    {'id': 'name', 'name': 'Its name', 'names': True,
     'what': 'The fifth pedal\'s name, on its ribbon like DELAY and REVERB. Not Particle or Quantum (other companies\' product names), and not Stutter: that\'s already one of the Synth\'s patterns.',
     'label': 'My advice:', 'where': 'Chop: plain, like the other pedals\' names, and it says what it does.',
     'ref': [], 'cands': {'Chop': [], 'Shutter': [], 'Cutter': [], 'Stammer': []},
     'notes': {'Chop': 'Plain, one syllable, like Delay and Reverb', 'Shutter': 'A camera\'s shutter cutting the light, in time', 'Cutter': 'A blade on a beat', 'Stammer': 'The sound tripping over itself: a stutter'}},
]

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
