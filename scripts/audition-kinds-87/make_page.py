# Item 87's audition, the page: every clip an MP3, its waveform and the pattern each bar plays.
# python3 make_page.py WORK_DIR PAGE_DIR (WORK_DIR/page: clips.py's list and the app's own exports, in
# page/wav; PAGE_DIR gets index.html and audio/). Each song set to about -16 LUFS, a pair's versions
# by one gain, so what changes between them is heard. AGAIN=1: the second page (again.html), the four kinds
# made again after the first (their new songs as song~<kind>@n1..n3, one of the old as @1).
import json, os, re, struct, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
W, OUT = sys.argv[1:3]; P = os.path.join(W, 'page'); os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
CL = {c['id']: c for c in json.load(open(os.path.join(P, 'clips.json')))}
if os.environ.get('HAVE'): CL = {k: v for k, v in CL.items() if os.path.exists(os.path.join(P, 'wav', k + '.wav'))} # (a look at what's there)

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    return (x if bits == 32 else x / 32768).reshape(-1, ch), sr
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1])
    return float(m[0]) if m else -99.0
wav_of = lambda i: os.path.join(P, 'wav', i + '.wav')
group = lambda i: i if i.startswith(('song~', 'open~')) else i.rsplit('~', 1)[0]
def level(g):
    ids = [i for i in CL if group(i) == g]
    peak = max(float(np.max(np.abs(read(wav_of(i))[0]))) for i in ids)
    return g, min(10 ** ((-16 - lufs(wav_of(ids[0]))) / 20), 0.97 / max(peak, 1e-6))
def make(i):
    c = CL[i]; j = json.load(open(os.path.join(P, c['proj'])))['data']; pt = j['patterns']; tempo = j['transport']['tempo']
    if c['play'] == 'chain': letters = ''.join('ABCDEF'[s] * (pt['chainRepeats'][k] or 1) for k, s in enumerate(pt['chain']) if s is not None)
    else: letters = 'ABCDEF'[pt['current']] * c['bars']
    x, sr = read(wav_of(i)); x = x * GAIN[group(i)]; music = len(letters) * 4 * 60 / tempo
    if c['play'] != 'chain' or not i.startswith('song~'): # (it goes round: the tail is cut short)
        x = x[:int((music + 0.5) * sr)]; k = int(0.45 * sr); x[-k:] *= np.linspace(1, 0, k)[:, None]
    tmp = os.path.join(OUT, i + '.tmp.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    f = i.replace('~', '-').replace('@', '-') + '.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-q:a', '5', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(tmp); os.remove(tmp)
    p = np.array([b.max() if len(b) else 0 for b in np.array_split(np.max(np.abs(x[:int(music * sr)]), axis=1), 240)])
    return i, {'f': f, 'music': round(music, 3), 'letters': letters, 'bpm': tempo, 'peaks': [round(float(v), 2) for v in p / max(0.5, p.max())]}, loud, len(x) / sr

mmss = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
KINDS = [ # id, name, the style it joins, a line, how many songs
    ('horror-soundtrack', 'Soundtrack', 'joins Nightmare', 'Almost nothing, growing slowly into something huge, with wind or thunder all through.', 3),
    ('daydream-pop', 'Dream pop', 'joins Daydream', 'A steady beat under ringing arpeggios and wide strings.', 3),
    ('lofi-noir', 'Noir', 'joins Lofi', 'Trip hop at night: slower, with a deep sub, a trembling organ, and rain.', 3),
    ('trap-drag', 'Drag', 'joins Trap & witch house', 'Witch house slowed down again, like a tape running out of power.', 3),
    ('trap-drill', 'Drill', 'joins Trap & witch house', 'Low notes that slide, and a second snare that comes late.', 3),
    ('dnb-halftime', 'Halftime', 'joins Drum and bass', 'Fast hats but only one snare a bar, so it\'s huge and slow at once.', 3),
    ('dnb-minimal', 'Minimal', 'joins Drum and bass', 'A rim for a snare, a rolling sub, and a lot of empty space.', 3),
    ('club-jersey', 'Jersey', 'joins Club', 'Five kicks a bar, in a pattern nobody mistakes.', 3),
    ('idm-arpstorm', 'Arp storm', 'joins Experimental', 'The example from your notes: notes so fast they become a texture.', 3),
    ('idm-mashup', 'Mash-up', 'joins Experimental', 'Drums, bass, synth and Drift, each from a different style, in one key.', 3),
    ('horror-dungeon', 'Dungeon', 'joins Nightmare', 'A slow march and an old organ tune.', 2),
    ('daydream-gaze', 'Gaze', 'joins Daydream', 'The soft end of shoegaze: a rock beat behind a blurred wall of sound.', 2),
    ('ambient-garden', 'Garden', 'joins Ambient', 'Wood, a shaker, and short plucks that never quite repeat.', 2),
    ('trap-sigil', 'Sigil', 'joins Trap & witch house', 'Witch house\'s bells at trap speed, crushed.', 2),
    ('idm-deconstructed', 'Deconstructed', 'joins Experimental', 'Broken kicks, metal, sudden silence.', 2),
    ('beach-dub', 'Dub', 'would join Lofi', 'It was in Beach, which is gone. It\'s the one kind where the echo leads, so I\'m asking once more.', 2),
]
AGAIN = os.environ.get('AGAIN')
if AGAIN: KINDS = [
    ('trap-drill', 'Drill', 'in Trap & witch house', ['You said: too metallic and bell-like, make it smoother.', 'Now the tune is soft and round, like a flute, over low strings. The sliding bass and the late snare stay.'], 0),
    ('daydream-gaze', 'Gaze', 'in Daydream', ['You said: too strange and metallic, not a blurred wall of sound.', 'Now it strums one big open chord that never stops ringing, in a long echoing room, with the drums behind it.'], 0),
    ('trap-sigil', 'Sigil', 'in Trap & witch house', ['You said: less bell and metallic sounds.', 'Now the tune is a dark, low choir, blurred rather than crushed. The fast hats and the heavy kick stay.'], 0),
    ('beach-dub', 'Dub', 'in Lofi', ['You said: join Lofi with a more hip-hop beat.', 'Now it has a dusty hip-hop beat at Lofi\'s speed, with short notes thrown into long echoes.'], 0),
]
def songs(id, n):
    out = []
    for k, name in ([('n1', 'Song 1'), ('n2', 'Song 2'), ('n3', 'Song 3'), ('1', 'Before')] if AGAIN else [(k, f'Song {k}') for k in range(1, n + 1)]):
        i = f'song~{id}@{k}'
        if i not in clips: continue
        v = {'clip': i, 'name': name, 'small': f"{clips[i]['bpm']} BPM, {mmss(clips[i]['music'])}"}
        fr = os.path.join(W, 'songs', 'proj', f'{id}@{k}.from.txt')
        if os.path.exists(fr):
            s = json.load(open(fr)); v['note'] = f"Drums from {s['drums']}, bass from {s['bass']}, synth from {s['synth']}, Drift from {s['drift']}"
        out.append(v)
    return out
have = lambda v: [x for x in v if x['clip'] in clips]
with ThreadPoolExecutor(4) as pool:
    GAIN = dict(pool.map(level, sorted({group(i) for i in CL}))); done = list(pool.map(make, CL))
clips = {i: c for i, c, _, _ in done}
bpm = lambda i: f"{clips[i]['bpm']} BPM" if i in clips else ''
kinds = [{'id': k, 'name': n, 'joins': j, 'line': l, 'songs': songs(k, m), 'more': m == 2} for k, n, j, l, m in KINDS]
feel = [{'name': n, 'tag': bpm(f'feel~{s}~0'), 'v': have([{'clip': f'feel~{s}~{f}', 'name': a, 'small': b} for f, a, b in ((0, 'Tight', 'as now'), (50, 'Halfway', ''), (100, 'Loose', ''))])}
        for s, n in (('lofi-lofi@1', 'A lofi beat'), ('synthwave-night@1', 'A night drive'), ('house-deep@1', 'A club beat'))]
opens = [{'id': f'open-{o}', 'name': n, 'tag': bpm(f'open~{o}'), 'line': l, 'v': have([{'clip': f'open~{o}', 'name': n}])} for o, n, l in (
    ('groove', 'Groove', 'An even kick, claps, a bouncing bass, a short bright tune.'),
    ('lazy', 'Lazy', 'A soft, dusty beat on an old record, a round bass, a falling tune.'),
    ('drive', 'Drive', 'A steady beat at night, the bass running, an arpeggio, strings.'))]
pair = lambda a, b, x, y: have([{'clip': a, 'name': x, **({} if x == 'Now' else {'small': 'as now'})}, {'clip': b, 'name': y}])
small = [
    {'id': 'chords', 'name': 'Slow songs change chord sooner', 'tag': bpm('chords~four'), 'line': 'Under 90 BPM a chord can last four bars, close to twelve seconds here. This makes it two bars. Ambient keeps its long ones.',
     'v': pair('chords~four', 'chords~two', 'Four bars', 'Two bars'), 'ask': 'Slow songs\' chords', 'opts': ['Two bars', 'Leave at four']},
    {'id': 'drift', 'name': 'Drift starts softer', 'tag': bpm('drift~60'), 'line': 'In a new project Drift comes in louder than everything else. This turns its first level down, in new projects only.',
     'v': pair('drift~60', 'drift~38', 'Now', 'Softer'), 'ask': 'Drift in a new project', 'opts': ['Softer', 'Leave it loud']},
    {'id': 'ambient', 'name': 'Crickets softer, thunder louder', 'tag': '', 'line': 'The five ambient sounds on their own, one after another, louder than in a song. Crickets stick out more than the rest, and thunder less. Songs you\'ve saved keep the levels they have.',
     'v': pair('amb~now', 'amb~even', 'Now', 'Evened'), 'names': {'A': 'Rain', 'B': 'Crickets', 'C': 'Waves', 'D': 'Thunder', 'E': 'Wind'}, 'ask': 'Crickets and thunder', 'opts': ['Even them out', 'Leave them']},
]
full = lambda ds, key='v': [d for d in ds if d[key]]
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'again.html' if AGAIN else 'page.html')).read()
for k, v in (('CLIPS', clips), ('KINDS', full(kinds, 'songs')), *(() if AGAIN else (('FEEL', full(feel)), ('OPEN', full(opens)), ('SMALL', full(small))))):
    page = page.replace(f'/*{k}*/', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips,', sum(os.path.getsize(os.path.join(OUT, 'audio', c['f'])) for c in clips.values()) // 1024 // 1024, 'MB, page', len(page) // 1024, 'kB')
for i, c, loud, secs in done: print(f"{i:32s} gain {20 * np.log10(GAIN[group(i)]):5.1f} dB  {loud:6.1f} LUFS {secs:6.1f} s  {c['bpm']} BPM")
