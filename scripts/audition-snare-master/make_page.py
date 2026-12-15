# Item 68's audition, the page: every clip as an MP3 with its waveform (the bar lines marked) and
# its loudness (LUFS, measured with ffmpeg's ebur128): the picks, as the app has them, beside
# what was there before.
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

# What the maintainer picked, as the app has it (the audition's other candidates are in git
# history, item 68)
SOUNDS = [
    {'id': 'snare', 'name': 'A snappy snare',
     'what': 'The Crack (\'kit:crack\'), the kit\'s new snare beside today\'s, heard alone (beats 2 and 4, the second softer), then in three songs as their style rolled them, in the snare\'s slot with the slot\'s Tune, Decay and Level.',
     'label': 'Its level:', 'where': 'rendered 4.5 dB under the kit\'s −1 dBFS peak, so it\'s as loud as the Snare (−28 LUFS alone).',
     'refs': [{'title': 'Today\'s Snare', 'note': 'The kit\'s Snare: mostly hiss, little crack.', 'files': files(['alone--ref'] + [f'{s}--ref' for s in SNARE_SONGS])},
              {'title': 'Today\'s Clap', 'note': 'The kit\'s Clap, the other sound in a snare\'s slot.', 'files': files(['alone--clap'])}],
     'cands': [{'k': 'A', 'title': 'A · Crack', 'note': 'A tight body falling from 330 to 190 Hz, a strong crack round 3.2 kHz and bright wires. 176 ms.', 'files': files(['alone--crack'] + [f'{s}--crack' for s in SNARE_SONGS])}]},
    {'id': 'snap', 'name': 'The Snap switch',
     'what': 'SNAP on a Drums slot sharpens the start of whatever it plays: the hit\'s own first moment louder (+9.5 dB at its start, back to the sound in about 6 ms). On today\'s Snare and Clap alone, then on the songs\' snare slot.',
     'label': 'Nothing added:', 'where': 'the start sharpened, not a click laid on top.',
     'refs': [{'title': 'Without Snap', 'note': 'Today\'s Snare, today\'s Clap, then the songs as they are.', 'files': files(['alone--ref', 'alone--clap'] + [f'{s}--ref' for s in SNARE_SONGS])}],
     'cands': [{'k': 'A', 'title': 'A · Its own attack', 'note': 'Snap on the snare\'s slot.', 'files': files(['alone--ref-snap', 'alone--clap-snap'] + [f'{s}--snap' for s in SNARE_SONGS])}]},
    {'id': 'master', 'name': 'The master switch',
     'what': 'MASTER, before the limiter: a low cut at 30 Hz, a slow 2:1 compressor from −20 dB (30 ms attack, 300 ms release, a soft knee), +2 dB of air above 10 kHz, then +6 dB into the limiter. Five songs; each clip\'s loudness is under it.',
     'label': 'Louder sounds better:', 'where': 'turn on Match loudness (top) to hear each song\'s clips at the same loudness. The gains are worked out on the mix and put on every stem, as the limiter\'s are, so the stems still add up.',
     'refs': [{'title': 'Off', 'note': 'The limiter at −1 dBFS and nothing else.', 'files': files([f'{s}--master-off' for s in MASTER_SONGS])}],
     'cands': [{'k': 'A', 'title': 'A · Glue, to about −14', 'note': 'MASTER on.', 'files': files([f'{s}--master' for s in MASTER_SONGS])}]},
]

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
for f, c in clips.items(): print(f'{f:42s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s')
