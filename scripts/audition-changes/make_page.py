# Item 82's audition, the page: every clip as an MP3, its waveform, its loudness (LUFS, ffmpeg's
# ebur128) and what changes in each bar. python3 make_page.py DIR PAGE_DIR (DIR: make.cjs's,
# render.cjs's and ambience.py's; PAGE_DIR gets index.html and audio/). The versions of a song are
# cut to one length, so the page can switch between them at the same spot.
import json, os, re, struct, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
D, OUT = sys.argv[1:3]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
CL = {c['id']: c for c in json.load(open(os.path.join(D, 'clips.json')))}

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
    return float(m[0]) if m else None

# One gain a song, for all its versions: every song at about -16 LUFS (they differ by 11 dB in the
# app), less where a version would clip
def level(song):
    ids = [i for i in todo if i.split('~')[1] == song]
    first = next(i for i in ids if 'now' in i or i.startswith('amb~'))
    peak = max(float(np.max(np.abs(read(os.path.join(D, 'wav', i + '.wav'))[0]))) for i in ids)
    return song, min(10 ** ((-16 - lufs(os.path.join(D, 'wav', first + '.wav'))) / 20), 0.97 / peak)
todo = {}
def clip(id, meta=None): todo[id] = meta or id; return id
def make(id, meta):
    c = CL[meta]
    x, sr = read(os.path.join(D, 'wav', id + '.wav'))
    bar = 4 * 60 / c['tempo']; secs = c['bars'] * bar + 1.5  # the last bar, then its tail fading
    x = x[:int(secs * sr)] * GAIN[id.split('~')[1]]; k = int(1.4 * sr); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    wav = os.path.join(OUT, id + '.tmp.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    f = id.replace('~', '-').replace('@', '') + '.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '128k' if c['bars'] > 20 else '160k', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(wav); os.remove(wav)
    a = np.max(np.abs(x[:int(c['bars'] * bar * sr)]), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 240)])
    return {'f': f, 'secs': round(len(x) / sr, 2), 'music': round(c['bars'] * bar, 3), 'lufs': loud, 'letters': ''.join(c['letters']),
                 'changes': c['changes'], 'peaks': [round(float(v), 2) for v in p / max(0.9, p.max())]}

VERSIONS = ['now', 'beat', 'layer', 'ending', 'short', 'mix']
SONGS = [('any@1', 'No style (Any)', ''), ('any@5', 'No style, another', ''), ('synthwave-night@1', 'Synthwave (Night drive)', ''),
         ('lofi-lofi@1', 'Lo-fi', ''), ('beach-reggae@1', 'Beach (Reggae)', ''), ('game-boss@1', 'Boss battle (Boss)', '')]
songs = [{'id': s, 'name': n, 'bpm': CL['now~' + s]['tempo'], 'v': {v: clip(f'{v}~{s}') for v in VERSIONS}} for s, n, _ in SONGS]
whole = [{'id': s, 'name': n, 'bpm': CL['now~' + s]['tempo'], 'v': {v: clip(f'whole-{v}~{s}') for v in ('now', 'mix')}} for s, n in
         (('any@5', 'No style, another'), ('synthwave-night@1', 'Synthwave (Night drive)'), ('lofi-lofi@1', 'Lo-fi'))]
AMB = [('rain', 'lofi-lofi@1', 'Rain', 'Lo-fi'), ('waves', 'beach-reggae@1', 'Waves', 'Beach (Reggae)'), ('crickets', 'synthwave-night@1', 'Crickets', 'Synthwave (Night drive)'),
       ('wind', 'ambient-float@1', 'Wind', 'Ambient (Float)'), ('thunder', 'horror-haunted@1', 'Thunder, with rain', 'Horror (Haunted)')]
amb = [{'id': a, 'name': n, 'song': sn, 'bpm': CL['amb~' + s]['tempo'], 'v': {'without': clip('amb~' + s), 'with': clip(f'amb-{a}~{s}', 'amb~' + s)}} for a, s, n, sn in AMB]
with ThreadPoolExecutor(4) as pool:
    GAIN = dict(pool.map(level, sorted({i.split('~')[1] for i in todo})))
    clips = dict(zip(todo, pool.map(lambda i: make(*i), todo.items())))
tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl
for k, v in (('CLIPS', clips), ('SONGS', songs), ('WHOLE', whole), ('AMB', amb)): page = page.replace(f'/*{k}*/', json.dumps(v, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print({k: round(20 * float(np.log10(v)), 1) for k, v in GAIN.items()})
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', f)) for f in os.listdir(os.path.join(OUT, 'audio'))) // 1024, 'kB')
for i, c in clips.items(): print(f'{i:34s} {c["lufs"]:6.1f} LUFS {c["secs"]:6.1f} s')
