# dips.py DIR: how far each Pump version's parts dip against the same song without it, in dB, over a beat (sixteen
# points), and how well its stems add up to its mix
import sys, io, glob, os, json, zipfile, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.io import wavfile
D = sys.argv[1]; clips = {c['id']: c for c in json.load(open(f'{D}/clips.json'))}
def stems(id):
    z = zipfile.ZipFile(f'{D}/wav/{id}.zip'); o = {}
    for n in z.namelist():
        if n.endswith('.wav'): sr, x = wavfile.read(io.BytesIO(z.read(n))); o[n.split('/')[-1].lower()[:-4].split(' ')[-1].split('_')[-1].split('-')[-1]] = x.mean(1) / (32768 if x.dtype == np.int16 else 1)
    return sr, o
def one(id):
    sr, a = stems(id); _, b = stems('-'.join(id.split('-')[:2]) + '-now'); bpm = json.load(open(f"{D}/{clips[id]['proj']}"))['data']['transport']['tempo']; beat = 60 / bpm * sr; out = [f'{id} (keys {list(a)})']
    for k in a:
        if k not in b: continue
        n = min(len(a[k]), len(b[k])); e = lambda x: np.array([np.mean([np.sum(x[int((i + j / 16) * beat):int((i + (j + 1) / 16) * beat)] ** 2) for i in range(16)]) for j in range(16)])
        out.append(f'  {k:10s}' + ' '.join(f'{v:5.1f}' for v in 10 * np.log10((e(a[k][:n]) + 1e-12) / (e(b[k][:n]) + 1e-12))))
    parts = [k for k in a if k != 'mix']; 
    if 'mix' in a: s = sum(a[k] for k in parts); out.append(f'  stems - mix: {20*np.log10(np.abs(s-a["mix"]).max()+1e-9):.0f} dB, peak {20*np.log10(np.abs(a["mix"]).max()):.1f}')
    return '\n'.join(out)
with ThreadPoolExecutor(4) as ex: print('\n'.join(ex.map(one, sorted(c for c in clips if c.startswith('p-') and not c.endswith('now')))))
