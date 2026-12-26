# Item 90's listening page: python3 make_page.py WORK_DIR OUT_DIR
# WORK_DIR/page and WORK_DIR/kinds: clips.json, the songs (proj/) and the app's own exports (wav/), rendered by
# ../audition-kinds-87/render-all.sh; OUT_DIR gets index.html and audio/. Each song at about -18 LUFS (the peaky ones a little under).
import json, os, re, struct, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
W, OUT = sys.argv[1:3]; os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
def read(path):
    b = open(path, 'rb').read(); ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]; off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    return (x if bits == 32 else x / 32768).reshape(-1, ch), sr
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1]); return float(m[0]) if m else -99.0

# The two versions of a song: id, title, the style, what's new, the new part's names (by letter)
WAYS = [
    ('synthwave-night@4', 'A verse and a chorus', 'Night drive', 'A to D are the verse. E and F are a chorus, with chords of its own.', {'E': 'Chorus', 'F': 'Chorus'}),
    ('pop-synthpop@3', 'A bridge, then a higher last round', 'Synth-pop', 'E goes somewhere new for a moment. F is the main tune again, one step higher, to finish.', {'E': 'Bridge', 'F': 'Higher'}),
    ('game-boss@1', 'The whole song climbs', 'Boss battle', 'After two rounds the song jumps to a higher key and stays there. E and F are that higher part.', {'E': 'Higher', 'F': 'Higher'}),
    ('dnb-liquid@4', 'A sudden stop, and a real ending', 'Drum and bass', 'E is one bar where everything stops and the Synth runs up alone. F ends the song on one held chord.', {'E': 'Stop', 'F': 'End'}),
    ('daydream-pop@1', 'A quiet middle, and a real ending', 'Dream pop', 'E leaves the Synth playing alone in the middle of the song. F ends it on one held chord.', {'E': 'Quiet', 'F': 'End'}),
    ('trap-trap@1', 'The second time ends differently', 'Trap', 'The second round starts the same, then E and F take it somewhere else.', {'E': 'New turn', 'F': 'New turn'}),
    ('trance-uplifting@1', 'A second tune', 'Uplifting', 'C is a new tune over the same bass, before the big drop. Today that spot is just a repeat.', {'C': 'New tune'}),
]
KINDS = [
    ('homemade', 'homemade-b', 'Homemade', 'Your idea. All four drums are hits of the Synth, kept as drums. The beat moves between threes, fives and sevens.', (1, 8)),
    ('cascade', 'cascade', 'Cascade', 'Every pad is on, and nearly every one is four quick notes, going up the chord and then down it. Slow underneath, like water.', (3, 4)),
    ('marbles', 'marbles', 'Marbles', 'Each note is dropped and bounces faster and faster until it settles. In some patterns it runs backwards.', (3, 6)),
    ('phase', 'phase', 'Phase', 'The Synth and the Bass play the same line together. In each pattern the Bass slips further behind, until they meet again.', (3, 4)),
]
have = {}
for d in ('page', 'kinds'):
    for c in json.load(open(os.path.join(W, d, 'clips.json'))): have[c['id']] = (os.path.join(W, d, c['proj']), os.path.join(W, d, 'wav', c['id'] + '.wav'))
want = [f'{w[0]}~{v}' for w in WAYS for v in ('old', 'new')] + [f'{k[1]}@{n}' for k in KINDS for n in k[4]]
def make(i):
    j = json.load(open(have[i][0]))['data']; pt = j['patterns']; tempo = j['transport']['tempo']
    letters = ''.join('ABCDEF'[s] * (pt['chainRepeats'][k] or 1) for k, s in enumerate(pt['chain']) if s is not None)
    x, sr = read(have[i][1]); music = len(letters) * 240 / tempo
    x = x * min(10 ** ((-18 - lufs(have[i][1])) / 20), 0.97 / np.abs(x).max())
    f = re.sub('[~@]', '-', i) + '.mp3'; tmp = os.path.join(OUT, f + '.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-q:a', '5', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(tmp); os.remove(tmp)
    p = np.array([b.max() for b in np.array_split(np.max(np.abs(x[:int(music * sr)]), axis=1), 240)])
    return i, {'f': f, 'music': round(music, 3), 'letters': letters, 'bpm': tempo, 'peaks': [round(float(v), 2) for v in p / p.max()]}, loud
with ThreadPoolExecutor(4) as pool: done = list(pool.map(make, want))
clips = {i: c for i, c, _ in done}
mmss = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
small = lambda i: mmss(clips[i]['music'])
ways = [{'id': i.split('@')[0], 'name': n, 'tag': f"{t}, {clips[i + '~new']['bpm']} BPM", 'line': l, 'names': names,
         'v': [{'clip': i + '~old', 'name': 'Today', 'small': small(i + '~old')}, {'clip': i + '~new', 'name': 'New', 'small': small(i + '~new'), 'new': 1}]} for i, n, t, l, names in WAYS]
kinds = [{'id': k, 'name': n, 'tag': '', 'line': l, 'v': [{'clip': f'{c}@{x}', 'name': f'Song {q}', 'small': f"{clips[f'{c}@{x}']['bpm']} BPM, {small(f'{c}@{x}')}"} for q, x in enumerate(ns, 1)]} for k, c, n, l, ns in KINDS]
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
for k, v in (('CLIPS', clips), ('WAYS', ways), ('KINDS', kinds)): page = page.replace(f'/*{k}*/', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips,', sum(os.path.getsize(os.path.join(OUT, 'audio', c['f'])) for c in clips.values()) // 1024 // 1024, 'MB')
for i, c, loud in done: print(f"{i:28s} {loud:6.1f} LUFS")
