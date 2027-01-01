# cut.py OUT PAGE: the page's clips: each mix (and the drums alone), its ringing end cut to 1.5 s and faded, as PAGE/audio/*.mp3
import sys, json, os, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
import solve as s
PAGE = sys.argv[2]; os.makedirs(f'{PAGE}/audio', exist_ok=True); C = json.load(open(f'{s.OUT}/clips.json'))
def one(c):
    st, sr = s.stems(c['id']); d = json.load(open(f"{s.OUT}/{c['id']}.json"))['data']; p = d['patterns']; bars = sum(r for x, r in zip(p['chain'], p['chainRepeats']) if x is not None)
    for part, name in (('mix', c['id']), ('drum', c['id'] + '-alone')):
        x = next((v for n, v in st.items() if part in n.lower()), None)
        if x is None: continue
        n = min(len(x), int((bars * 240 / d['transport']['tempo'] + 1.5) * sr)); x = x[:n].copy(); k = int(1.4 * sr); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k' if part == 'mix' else '128k', f'{PAGE}/audio/{name}.mp3'], input=np.clip(x, -1, 1).astype('<f4').tobytes(), check=True)
    return f"{c['id']} {n / sr:.0f}s"
with ThreadPoolExecutor(4) as ex: print('; '.join(ex.map(one, [c for c in C if len(sys.argv) < 4 or c['id'].startswith(sys.argv[3])])))
