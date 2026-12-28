# Item 101's listening page: python3 make_page.py WORK_DIR OUT_DIR
# WORK_DIR/s (the new kinds' songs), /v (swaps.py's passages and the guitar songs) and /f (fills.py's): clips.json, the
# projects and the app's own exports (wav/, from render.sh; a zip's mix where stems were asked for). OUT_DIR gets
# index.html and audio/. A song at about -18 LUFS (the peaky ones a little under); a deck's versions all by its first one's gain.
import io, json, os, re, struct, subprocess, sys, wave, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
W, OUT = sys.argv[1:3]; os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
def data(path):
    if path.endswith('.wav'): return open(path, 'rb').read()
    z = zipfile.ZipFile(path); n = [x for x in z.namelist() if re.search(r'mix\.wav$', x, re.I)]; assert n, (path, z.namelist()); return z.read(n[0])
def read(b):
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]; off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    return (x if bits == 32 else x / 32768).reshape(-1, ch), sr
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1]); return float(m[0]) if m else -99.0
def put(path, x, sr):
    with wave.open(path, 'wb') as w: w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

# Each new kind: id, name, what it is, its two versions: the clip and a line about it
KINDS = [
    ('cinematic', 'Ambient: Cinematic', [('ambient-cinematic', 'A sunrise in a film. Strings grow from almost nothing under one long tune, with a drum far away. The hopeful cousin of Nightmare\'s Soundtrack.'), ('ambient-cinematic-keys', 'Soft keys play the same few notes over and over while the chords move under them. Strings open up, and big drums come late.')]),
    ('dubstep', 'Club: Dubstep', [('club-dubstep', 'The deep end. It feels half as fast as it is, with a lot of empty space, a bass you feel, and a low growl that wobbles in time.'), ('club-dubstep-heavy', 'The loud end. A snarling growl, a huge snare on the third beat, a long build and a drop.')]),
    ('garage', 'Club: UK garage', [('club-garage', 'A kick that skips, shuffling hats, short organ stabs and a bass that bounces about.'), ('club-garage-night', 'The same skipping beat late at night. Soft clicks for drums, a blurred voice, a warm low bass and rain far off.')]),
    ('disco', 'Club: Disco house', [('club-disco', 'One bright loop goes round and round while a filter slowly opens over it.'), ('club-disco-strings', 'More like a band. Strings hit with every chord, the bass jumps octaves, a scratchy little part plays on top, and toms do the fills.')]),
    ('electro', 'Club: Electro', [('club-electro', 'A robot\'s beat that never lands where you expect, a square bass and a few cold notes.'), ('club-electro-dark', 'Faster and darker. A dripping line runs through echoes over a bass that never sits still.')]),
    ('kitchen', 'Experimental: Kitchen', [('idm-kitchen', 'Every drum is made of the Synth, as in Homemade: a pot, a pan, a glass and a whisk, all in tune with the song.'), ('idm-kitchen-glass', 'Slower, and mostly glasses filled to different heights, ringing round one another.')]),
    ('machine', 'Experimental: Machine room', [('idm-machine', 'Also made of the Synth. A huge, slow press comes down, with chains, steam and a long dark chord behind.'), ('idm-machine-belt', 'A conveyor belt that won\'t stop: small, even clanks and hisses at a steady trot.')]),
    ('toybox', 'Experimental: Toy box', [('idm-toybox', 'Also made of the Synth. Tiny bleeps and boings for drums, each on its own note, so the beat is a tune too.'), ('idm-toybox-sleepy', 'The same toys running down at bedtime: slower, softer, on a wobbly old tape.')]),
    ('chase', 'Nightmare: Chase', [('horror-chase', 'Running. A low line that never stops, rolling toms, and chords that hit like a shoulder on a door.'), ('horror-chase-hide', 'Hiding. A ticking clock, little plucked footsteps, long gaps, and then something bangs.')]),
    ('reef', 'Underwater: Coral reef', [('underwater-reef', 'Bright and busy. Bubbles pop upwards over wooden taps and hand drums.'), ('underwater-reef-dolphins', 'Slower. Long, sliding calls answer each other from side to side over waves that swell in and out.')]),
]
SEED = json.load(open(W + '/seeds.json')) if os.path.exists(W + '/seeds.json') else {}
SWAPS = [
    ('garden', 'Garden, the chords', 'Until now Drift always played Glass here: the same particles you noticed in every song.', ['Glass, today', 'Haze', 'Strings'], ['now', 'haze', 'strings']),
    ('dreampop', 'Dream pop, the chords', '', ['Strings, today', 'Shimmer guitar'], ['now', 'shimmer']),
    ('outrun', 'Outrun, the chords', '', ['Haze, today', 'Strum guitar'], ['now', 'strum']),
    ('sunset', 'Sunset, the chords', '', ['Strings, today', 'Haze', 'Shimmer guitar'], ['now', 'haze', 'shimmer']),
    ('synthpop', 'Synth-pop, the chords', '', ['Strings, today', 'Pump', 'Glass'], ['now', 'pump', 'glass']),
    ('arpstorm', 'Arp storm, the chords', '', ['Glass, today', 'Strings', 'Tide'], ['now', 'strings', 'tide']),
    ('drag', 'Drag, the chords', '', ['Haze, today', 'Reverse guitar', 'Tide'], ['now', 'reverse', 'tide']),
    ('final', 'Final boss, the chords', '', ['Strings, today', 'Strum guitar'], ['now', 'strum']),
    ('rain', 'Lo-fi, the rain', 'The rain can now fall further away. It\'s turned up here so you can tell; in songs it\'s softer.', ['Close, today', 'Far away'], ['now', 'far']),
    ('waves', 'Sunset, the waves', 'The waves can now swell in and out with each bar. Turned up here too.', ['Steady, today', 'In and out'], ['now', 'swell']),
]
# (songs of their own: the guitar plays another tune than the keys do)
LEADS = [
    ('triphop', 'Trip hop, the tune', 'Whole songs here: today\'s, and one with a guitar playing the tune.', ['Synth, today', 'Howl guitar'], ['lofi-triphop@1', 'lofi-triphop-howl@1']),
    ('sunsettune', 'Sunset, the tune', 'Whole songs again.', ['Synth, today', 'Sing guitar', 'Clear guitar'], ['synthwave-sunset@1', 'synthwave-sunset-sing@1', 'synthwave-sunset-clear@1']),
]
FILLS = [
    ('echo', 'Echo out', 'The band stops on the third beat, and what it was playing echoes away over the gap. My guess for the best.'),
    ('freeze', 'Freeze', 'One moment of the last half bar is held still, like a photo, until the next bar.'),
    ('triplets', 'Triplets', 'The end of the bar repeats in threes, then twice as fast.'),
    ('half', 'Half speed', 'The whole last bar plays at half speed, an octave lower.'),
]
have = {}
for d in ('s', 'v', 'f'):
    for c in json.load(open(f'{W}/{d}/clips.json')): have[c['id']] = (f"{W}/{d}/{c['proj']}", f"{W}/{d}/wav/{c['id']}." + ('zip' if c.get('stems') else 'wav'))
song = lambda k: f'{k}@{SEED.get(k, 1)}'
sets = [[song(v[0])] for k in KINDS for v in k[2]] + [[f'{k[0]}~{v}' for v in k[4]] for k in SWAPS] + [[c] for k in LEADS for c in k[4]] + [[f'{k[0]}~{p}'] for k in FILLS for p in ('quick', 'slow')]
def make(ids):
    out, gain = [], None
    for i in ids:
        j = json.load(open(have[i][0]))['data']; pt = j['patterns']; tempo = j['transport']['tempo']
        letters = ''.join('ABCDEF'[s] * (pt['chainRepeats'][k] or 1) for k, s in enumerate(pt['chain']) if s is not None)
        x, sr = read(data(have[i][1])); music = len(letters) * 240 / tempo; f = re.sub('[~@]', '-', i) + '.mp3'; tmp = os.path.join(OUT, f + '.wav')
        if gain is None: put(tmp, x, sr); gain = 10 ** ((-18 - lufs(tmp)) / 20)
        x = x * min(gain, 0.97 / np.abs(x).max()); put(tmp, x, sr)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-q:a', '5', os.path.join(OUT, 'audio', f)], check=True)
        loud = lufs(tmp); os.remove(tmp)
        p = np.array([b.max() for b in np.array_split(np.max(np.abs(x[:int(music * sr)]), axis=1), 240)])
        out.append((i, {'f': f, 'music': round(music, 3), 'letters': letters, 'bpm': tempo, 'peaks': [round(float(v), 2) for v in p / p.max()]}, loud))
    return out
with ThreadPoolExecutor(4) as pool: done = [x for l in pool.map(make, sets) for x in l]
clips = {i: c for i, c, _ in done}
mmss = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
small = lambda i: f"{clips[i]['bpm']} BPM, {mmss(clips[i]['music'])}"
kinds = [{'id': k, 'name': n, 'v': [{'clip': song(c), 'name': f'Version {q}', 'small': small(song(c)), 'line': l} for q, (c, l) in enumerate(v, 1)]} for k, n, v in KINDS]
swaps = [{'id': k, 'name': n, 'line': l, 'v': [{'clip': f'{k}~{c}', 'name': m} for m, c in zip(ms, cs)]} for k, n, l, ms, cs in SWAPS]
leads = [{'id': k, 'name': n, 'line': l, 'songs': True, 'v': [{'clip': c, 'name': m, 'small': small(c)} for m, c in zip(ms, cs)]} for k, n, l, ms, cs in LEADS]
fills = [{'id': k, 'name': n, 'line': l, 'v': [{'clip': f'{k}~{p}', 'name': m, 'small': small(f'{k}~{p}')} for p, m in (('quick', 'A quick song'), ('slow', 'A slow song'))]} for k, n, l in FILLS]
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
for k, v in (('CLIPS', clips), ('KINDS', kinds), ('SWAPS', swaps[:8] + leads + swaps[8:]), ('FILLS', fills)): page = page.replace(f'/*{k}*/', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips,', sum(os.path.getsize(os.path.join(OUT, 'audio', c['f'])) for c in clips.values()) // 1024 // 1024, 'MB')
for i, c, loud in done: print(f"{i:30s} {loud:6.1f} LUFS {mmss(c['music'])}")
