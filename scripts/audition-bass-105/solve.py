# solve.py DIR OUT.json: each bass version's level, so that its loudness against the rest of its song is right:
# as today's, plus LIFT (what the clips of the review page had). Reads DIR/wav/b-*.zip's stems
import sys, io, glob, os, json, zipfile, subprocess, tempfile, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.io import wavfile
D, OUT = sys.argv[1:3]
WANT = dict(liquid=2, jungle=2, halftime=3, minimal=2, dubstep=3.5, heavy=4.5, garage=2.5, trap=3) # dB over the rest
def lufs(x, sr):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, sr, x.astype('float32'))
        e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f.name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True).stderr.decode()
    return float([l for l in e.splitlines() if l.strip().startswith('I:')][-1].split()[1])
def one(f):
    z = zipfile.ZipFile(f); bass = rest = None
    for n in z.namelist():
        if not n.endswith('.wav') or 'mix' in n.lower(): continue
        sr, x = wavfile.read(io.BytesIO(z.read(n))); x = x / 32768 if x.dtype == np.int16 else x
        if 'bass' in n.lower(): bass = x
        else: rest = x if rest is None else rest + x
    return os.path.basename(f)[:-4], lufs(bass, sr), lufs(rest, sr), z.namelist()
fs = sorted(glob.glob(f'{D}/wav/b-*.zip')); clips = {c['id']: c for c in json.load(open(f'{D}/clips.json'))}; lv = {}
with ThreadPoolExecutor(4) as ex: got = list(ex.map(one, fs))
for id, b, r, names in got:
    k, v = id.split('-')[1:]; cur = json.load(open(f"{D}/{clips[id]['proj']}"))['data']['bass']['level']
    want = b - r if v == 'now' else WANT[k]; new = cur * 10 ** ((want - (b - r)) / 20)
    if v != 'now': lv[id] = round(min(1, new), 2)
    print(f'{id:18s} bass {b:6.1f} rest {r:6.1f} over {b-r:5.1f}  level {cur:.2f} -> {new:.2f}' + ('  CAPPED' if new > 1 else ''))
json.dump(lv, open(OUT, 'w')); print(names)
