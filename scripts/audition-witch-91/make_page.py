# Item 91's listening page: python3 make_page.py WORK_DIR OUT_DIR
# WORK_DIR/page: clips.json, the songs (proj/) and the app's own exports (wav/), rendered by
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

# Each kind: id, its clips' name, its name, what it is, which two songs
TODAY = [('today', 'witch', 'Witch house, today', 'Slow, low and murky, with a crash cymbal and long low notes.', (1, 2))]
KINDS = [
    ('velvet', 'velvet', 'Velvet', 'The one you have, with its edges off. The same slow beat and worn tape, but a soft voice sings one short tune over it and the crash is gone.', (1, 2)),
    ('seance', 'seance', 'Séance', 'A small church organ chanting in the dark over a heartbeat, with wind outside. The spooky one, hardly any beat.', (1, 2)),
    ('swoon', 'swoon', 'Swoon', 'A love song slowed right down. A wide, sighing voice slides from note to note, and the chords breathe with the kick.', (1, 2)),
    ('cocoon', 'cocoon', 'Cocoon', 'The warm one. Small round notes echo from side to side as if under water, over soft hand drums, in a hopeful key.', (1, 2)),
    ('slowrave', 'slowrave', 'Slow rave', 'A club anthem played at half speed. Its running notes are low and blurred, with big soft chords and a heavy beat. The one that keeps moving.', (1, 2)),
    ('murmur', 'murmur', 'Murmur', 'A voice cut into short breaths that stutter and fall away, a sliding bass, and soft rolling shakers.', (1, 2)),
]
have = {}
for d in ('page',):
    for c in json.load(open(os.path.join(W, d, 'clips.json'))): have[c['id']] = (os.path.join(W, d, c['proj']), os.path.join(W, d, 'wav', c['id'] + '.wav'))
want = [f'{k[1]}@{n}' for k in TODAY + KINDS for n in k[4]]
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
decks = lambda list: [{'id': k, 'name': n, 'tag': '', 'line': l, 'v': [{'clip': f'{c}@{x}', 'name': f'Song {q}', 'small': f"{clips[f'{c}@{x}']['bpm']} BPM, {small(f'{c}@{x}')}"} for q, x in enumerate(ns, 1)]} for k, c, n, l, ns in list]
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
for k, v in (('CLIPS', clips), ('TODAY', decks(TODAY)), ('KINDS', decks(KINDS))): page = page.replace(f'/*{k}*/', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips,', sum(os.path.getsize(os.path.join(OUT, 'audio', c['f'])) for c in clips.values()) // 1024 // 1024, 'MB')
for i, c, loud in done: print(f"{i:28s} {loud:6.1f} LUFS")
