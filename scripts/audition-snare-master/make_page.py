# Item 68's audition, the page: every clip as an MP3 with its waveform (the bar lines marked) and
# its loudness (LUFS, measured with ffmpeg's ebur128), and the questions.
# python3 make_page.py WAV_DIR PAGE_DIR (WAV_DIR: render.cjs's clips; PAGE_DIR gets index.html and
# audio/). The clips are as loud as the app plays them; the page's "Match loudness" switch turns
# each song's louder clips down to its quietest, so a candidate can be heard apart from its level.
import json, os, re, struct, subprocess, sys, wave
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

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1])
    return float(m[0]) if m else None

SONGS = {
    'alone': ('Alone, 100 BPM', 100, 2),
    'pop-synthpop': ('Synth-pop, 121 BPM', 121, 4),
    'dnb-liquid': ('Drum and bass (Liquid), 171 BPM', 171, 4),
    'trap-trap': ('Trap, 132 BPM', 132, 4),
    'synthwave-outrun': ('Synthwave (Outrun), 102 BPM', 102, 4),
    'house-deep': ('House (Deep), 122 BPM, swung', 122, 4),
    'trance-uplifting': ('Trance (Uplifting), 138 BPM', 138, 4),
    'lofi-lofi': ('Lo-fi hip-hop, 85 BPM, swung', 85, 4),
    'ambient-float': ('Ambient (Float), 74 BPM', 74, 4),
}
clips = {}
def clip(name):
    f = name + '.mp3'
    if f in clips: return f
    song = name.split('--')[0]
    label, bpm, nbars = SONGS[song]
    src = os.path.join(RAW, name + '.wav')
    x, sr = read(src)
    wav = os.path.join(OUT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '192k', os.path.join(OUT, 'audio', f)], check=True)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 220)])
    secs = len(x) / sr
    bar = 4 * 60 / bpm
    clips[f] = {'song': song, 'label': label, 'secs': round(secs, 1), 'lufs': lufs(src),
                'bars': [round(k * bar / secs, 4) for k in range(1, nbars + 1) if k * bar < secs],
                'peaks': [round(float(v), 2) for v in p / 0.9]}
    return f

def files(names): return [clip(n) for n in names]
SNARE_SONGS = ['pop-synthpop', 'dnb-liquid', 'trap-trap']
MASTER_SONGS = ['synthwave-outrun', 'house-deep', 'trance-uplifting', 'lofi-lofi', 'trap-trap']
SHIMMER_SONGS = ['ambient-float', 'trance-uplifting', 'synthwave-outrun']

SNARES = {
    'A': ('crack', 'A · Crack', 'A tight body falling from 330 to 190 Hz, a strong crack round 3.2 kHz and bright wires: the sharp one. 176 ms.'),
    'B': ('piccolo', 'B · Piccolo', 'Higher and shorter: the body from 480 to 290 Hz, the crack at 4.5 kHz, short wires. 121 ms.'),
    'C': ('big', 'C · Big', 'A deep body (360 to 175 Hz), the crack at 2.4 kHz and long bright wires: an 80s snare. 288 ms.'),
    'D': ('clapsnare', 'D · Clap snare', 'A short body with a clap on top (three bursts, 9 ms apart) and wires: between the two. 193 ms.'),
}
SNAP = {
    'A': ('snap-a', 'A · Its own attack', 'The hit\'s first moment louder: +9.5 dB at its start, back to the sound in about 6 ms. Nothing added, the start sharpened.'),
    'B': ('snap-b', 'B · A crack on top', 'A 40 ms burst of noise round 3 kHz, gone in about 5 ms, laid on the hit\'s start: a click any sound can take.'),
}
MASTER = {
    'A': ('master-a', 'A · Glue, to about −14', 'A low cut at 30 Hz, a slow 2:1 compressor from −20 dB (30 ms attack, 300 ms release, a soft knee), +2 dB of air above 10 kHz, then +6 dB into the limiter.'),
    'B': ('master-b', 'B · Louder only', 'No EQ and no compressor: +2.5 dB into the limiter, which does all the work.'),
    'C': ('master-c', 'C · Gentler, to about −16', 'As A with less of everything: the compressor from −18 dB, +1 dB of air, +3 dB into the limiter.'),
}
SHIMMER = {
    'A': ('shimmer-a', 'A · An octave, fed back', 'The reverb\'s tail shifted up an octave and fed back into the reverb: each time round it climbs again, so the tail rises and sparkles as it fades.'),
    'B': ('shimmer-b', 'B · An octave, once', 'The tail shifted up an octave once, through a second reverb: an octave halo over the plain tail, without climbing.'),
    'C': ('shimmer-c', 'C · An octave and a twelfth', 'As A, with a second voice an octave and a fifth up fed back as well: richer, more like an organ, and stronger.'),
}

SOUNDS = [
    {'id': 'snare', 'name': 'A snappy snare', 'multi': True,
     'what': 'New snares for the kit, beside today\'s (which stays). Each is heard alone (beats 2 and 4, the second softer), then in three songs as their style rolled them, in the snare\'s slot with the slot\'s Tune, Decay and Level. Keep each one you\'d like in the kit, or none.',
     'label': 'To compare fairly:', 'where': 'each is turned down to today\'s Snare\'s loudness, by 3 to 8 dB, so the clips differ by the crack, not the level. Each kept one gets an id beside the old ones (A would be \'kit:snap\') and goes into the styles that roll a snare (Synthwave, Drum and bass, Pop, Trap, Lo-fi, Game and Industrial techno).',
     'refs': [{'title': 'Today\'s Snare', 'note': 'The kit\'s Snare as it is: mostly hiss, little crack.', 'files': files(['alone--ref'] + [f'{s}--ref' for s in SNARE_SONGS])},
              {'title': 'Today\'s Clap', 'note': 'The kit\'s Clap, the other sound in a snare\'s slot, for comparison.', 'files': files(['alone--clap'])}],
     'cands': [{'k': k, 'title': t, 'note': n, 'files': files([f'alone--{c}'] + [f'{s}--{c}' for s in SNARE_SONGS])} for k, (c, t, n) in SNARES.items()]},
    {'id': 'snap', 'name': 'A Snap switch',
     'what': 'A switch on any Drums slot that sharpens the start of whatever it plays, today\'s Snare and Clap included. Only worth having if a new kit sound isn\'t enough. Here on today\'s Snare and Clap alone, then on the songs\' snare slot.',
     'label': 'If none:', 'where': 'the new kit snare does the job, and there\'s no switch to explain.',
     'refs': [{'title': 'Without Snap', 'note': 'Today\'s Snare, today\'s Clap, then the songs as they are.', 'files': files(['alone--ref', 'alone--clap'] + [f'{s}--ref' for s in SNARE_SONGS])}],
     'cands': [{'k': k, 'title': t, 'note': n, 'files': files([f'alone--ref-{c}', f'alone--clap-{c}'] + [f'{s}--{c}' for s in SNARE_SONGS])} for k, (c, t, n) in SNAP.items()]
              + [{'k': 'None', 'title': 'No switch', 'note': 'A kit sound is enough.', 'files': []}]},
    {'id': 'master', 'name': 'A master switch',
     'what': 'One switch on the output, before the limiter: today the app\'s songs come out at −15 to −21 LUFS, quieter than released music (about −14 on streaming, louder in clubs). Each candidate is heard on five songs; each clip\'s loudness is under it.',
     'label': 'Louder sounds better:', 'where': 'turn on Match loudness (top) to hear each song\'s clips at the same loudness, so you judge the tone and the glue, then turn it off to hear the level. The gains are worked out on the mix and put on every stem, as the limiter\'s are, so the stems still add up.',
     'refs': [{'title': 'Off', 'note': 'As the app plays today: the limiter at −1 dBFS and nothing else.', 'files': files([f'{s}--master-off' for s in MASTER_SONGS])}],
     'cands': [{'k': k, 'title': t, 'note': n, 'files': files([f'{s}--{c}' for s in MASTER_SONGS])} for k, (c, t, n) in MASTER.items()]
              + [{'k': 'Drop', 'title': 'Drop it', 'note': 'None is better: the limiter and Normalize stay as they are.', 'files': []}]},
    {'id': 'shimmer', 'name': 'Shimmer',
     'what': 'A reverb mode beside REV (reverse): octaves up in the reverb\'s tail. Three songs with their reverb on and its mix at least 35 %, so the tail can be heard.',
     'label': 'Either way:', 'where': 'only the reverb\'s tail shimmers, not the sound going in, and it dies away as the reverb does (no runaway). The shifter works on every stem the same way, so they still add up.',
     'refs': [{'title': 'The plain reverb', 'note': 'The reverb as it is, at the same mix.', 'files': files([f'{s}--shimmer-off' for s in SHIMMER_SONGS])}],
     'cands': [{'k': k, 'title': t, 'note': n, 'files': files([f'{s}--{c}' for s in SHIMMER_SONGS])} for k, (c, t, n) in SHIMMER.items()]
              + [{'k': 'Drop', 'title': 'Drop it', 'note': 'The reverb stays as it is.', 'files': []}]},
]

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
for f, c in clips.items(): print(f'{f:42s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s')
