# balance.py DIR [HZ]: how loud the bass is against the rest of its song (LUFS, dB over it; over HZ alone, if given:
# 180 is what small speakers play), for each project balance_songs.py wrote, plain and moving, and each kind's mean.
# DIR/wav/*.zip: the instrument stems render.sh made of them
import sys, io, glob, os, zipfile, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.io import wavfile
from scipy.signal import butter, lfilter, sosfilt
HZ = float(sys.argv[2]) if len(sys.argv) > 2 else 0
def weighted(x): # K-weighting, at 48 kHz's numbers (close enough at 44.1)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0), axis=0)
def lufs(x, sr):
    c = np.concatenate([[0], np.cumsum((weighted(x) ** 2).sum(1))]); w, h = int(.4 * sr), int(.1 * sr)
    m = np.array([(c[i + w] - c[i]) / w for i in range(0, len(x) - w, h)]); dB = 10 * np.log10(m + 1e-12) - .691
    loud = m[dB > -70]; gate = 10 * np.log10(loud.mean()) - 10.691
    return 10 * np.log10(loud[10 * np.log10(loud) - .691 > gate].mean()) - .691
def one(f):
    z = zipfile.ZipFile(f); bass = rest = None
    for n in z.namelist():
        if not n.endswith('.wav') or 'mix' in n.lower(): continue
        sr, x = wavfile.read(io.BytesIO(z.read(n))); x = (x / 32768 if x.dtype == np.int16 else x).astype(float)
        if HZ: x = sosfilt(butter(4, HZ, 'hp', fs=sr, output='sos'), x, axis=0)
        if 'bass' in n.lower(): bass = x
        else: rest = x if rest is None else rest + x
    return os.path.basename(f)[:-4], lufs(bass, sr) - lufs(rest, sr)
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: got = dict(ex.map(one, sorted(glob.glob(sys.argv[1] + '/wav/*.zip'))))
    kinds = {}
    for i in sorted({k.rsplit('-', 1)[0] for k in got}):
        pair = got.get(i + '-plain'), got.get(i + '-moving')
        if None in pair: continue
        print(f'{i:26s} plain {pair[0]:6.1f}   moving {pair[1]:6.1f}'); kinds.setdefault(i.split('@')[0], []).append(pair)
    for k, v in kinds.items(): print(f'{k:26s} mean: plain {np.mean(v, 0)[0]:.1f}, moving {np.mean(v, 0)[1]:.1f}')
