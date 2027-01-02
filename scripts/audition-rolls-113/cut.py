# cut.py PAGE OUT [OUT2...]: the page's clips as PAGE/audio/*.mp3: each mix, its ringing end cut to 1.5 s and faded (a later OUT's takes an earlier one's place)
import sys, json, os, subprocess, numpy as np
from concurrent.futures import ProcessPoolExecutor
from solve import rd, stems, lufs
PAGE, OUTS = sys.argv[1], sys.argv[2:]; os.makedirs(f'{PAGE}/audio', exist_ok=True)
C = {c['id']: O for O in OUTS for c in json.load(open(f'{O}/clips.json')) if any(os.path.exists(f"{O}/wav/{c['id']}.{e}") for e in ('wav', 'zip'))}
def one(a):
    id, O = a; w = f'{O}/wav/{id}.wav'
    if os.path.exists(w): x, sr = rd(open(w, 'rb').read())
    else: s, sr = stems(O, id); x = s['mix']
    d = json.load(open(f'{O}/{id}.json'))['data']; p = d['patterns']; bars = sum(r for c, r in zip(p['chain'], p['chainRepeats']) if c is not None); m = int(bars * 240 / d['transport']['tempo'] * sr)
    n = min(len(x), m + int(1.5 * sr)); x = x[:n].copy(); k = int(1.4 * sr); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', f'{PAGE}/audio/{id}.mp3'], input=np.clip(x, -1, 1).astype('<f4').tobytes(), check=True)
    return f'{id} {n / sr:.0f}s {lufs(x[:m], sr):.1f}'
if __name__ == '__main__':
    with ProcessPoolExecutor(3) as ex: print('; '.join(ex.map(one, sorted(C.items()))))
