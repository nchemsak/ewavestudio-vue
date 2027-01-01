# solve.py OUT LEVELS.json [set]: how loud each version is beside today's. The drummer: its drums' stem against today's drums
# (K-weighted, gated as BS.1770); `set` writes the gains that make them equal. The sweeps: the sweep itself (this mix less today's)
# against the music of the drop's first two bars, by its loudest 400 ms. Prints the mixes' loudness and peaks too.
import sys, json, zipfile, io, struct, os, numpy as np
from scipy.signal import lfilter
from concurrent.futures import ProcessPoolExecutor
OUT, LV = sys.argv[1:3]; lv = json.load(open(LV)) if os.path.isfile(LV) else {}; C = {c['id']: c for c in json.load(open(f'{OUT}/clips.json'))}
def rd(b):
    p = 12
    while p < len(b):
        t, n = b[p:p+4], struct.unpack('<I', b[p+4:p+8])[0]
        if t == b'fmt ': fmt = struct.unpack('<HHIIHH', b[p+8:p+24])
        if t == b'data': d = b[p+8:p+8+n]; break
        p += 8 + n + (n & 1)
    x = np.frombuffer(d, '<f4' if fmt[5] == 32 else '<i2').astype(float); return (x if fmt[5] == 32 else x / 32768).reshape(-1, fmt[1]), fmt[2]
WANT = dict(rush=-6, climb=-8, land=-5) # the sweep's loudest moment, dB beside the drop's first two bars
def stems(id):
    if os.path.exists(f'{OUT}/wav/{id}.wav'): x, sr = rd(open(f'{OUT}/wav/{id}.wav', 'rb').read()); return {'mix': x}, sr
    z = zipfile.ZipFile(f'{OUT}/wav/{id}.zip'); o = {}
    for n in z.namelist():
        if n.endswith('.wav'): x, sr = rd(z.read(n)); o[n.rsplit('_', 1)[-1].rsplit(' - ', 1)[-1][:-4]] = x
    return o, sr
def kw(x, sr):
    def bi(f, g, q, hs):
        w = 2 * np.pi * f / sr; c, a = np.cos(w), np.sin(w) / 2 / q
        if not hs: b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; A = [1 + a, -2 * c, 1 - a]
        else: G = 10 ** (g / 40); r = 2 * np.sqrt(G) * a; b = [G * ((G + 1) + (G - 1) * c + r), -2 * G * ((G - 1) + (G + 1) * c), G * ((G + 1) + (G - 1) * c - r)]; A = [(G + 1) - (G - 1) * c + r, 2 * ((G - 1) - (G + 1) * c), (G + 1) - (G - 1) * c - r]
        return np.array(b) / A[0], np.array(A) / A[0]
    y = lfilter(*bi(1682, 4, .7072, True), x, axis=0); y = lfilter(*bi(38.1, 0, .5, False), y, axis=0); n = int(.4 * sr); h = n // 4; c = np.vstack([[0, 0], np.cumsum(y ** 2, 0)]); i = np.arange(0, max(1, len(x) - n), h); return ((c[i + n] - c[i]) / n).sum(1), h / sr
L = lambda p: -.691 + 10 * np.log10(np.maximum(p, 1e-12))
def lufs(x, sr): p, _ = kw(x, sr); p = p[L(p) > -70]; p = p if len(p) else np.array([1e-12]); return float(L(p[L(p) > L(p.mean()) - 10].mean()))
def one(k):
    now, sr = stems(k + '-now'); bpm = json.load(open(f'{OUT}/{k}-now.json'))['data']['transport']['tempo']; bar = 240 / bpm; rows = []; mixname = next(n for n in now if 'mix' in n.lower()); drums = next((n for n in now if 'drum' in n.lower()), None)
    for id in [c for c in C if c.rsplit('-', 1)[0] == k and any(os.path.exists(f'{OUT}/wav/{c}.{e}') for e in ('zip', 'wav'))]:
        s, _ = stems(id); m = s[mixname]; r = dict(id=id, mix=lufs(m, sr), peak=20 * np.log10(np.abs(m).max()))
        if id[0] == 'd':
            r['drums'] = lufs(s[drums], sr); r['diff'] = r['drums'] - lufs(now[drums], sr); r['beside'] = r['drums'] - lufs(now[mixname] - now[drums], sr)
        elif not id.endswith('now') and not id.endswith('thin'):
            d = m - now[mixname]; p, h = kw(d, sr); q, _ = kw(now[mixname], sr); at = int(4 * bar / h); drop = L(q[at:at + int(2 * bar / h)].mean()); build = L(q[max(0, at - int(bar / h)):at - 2].mean())
            r['rise'] = float(L(p[:at - 4]).max() - drop); r['land'] = float(L(p[at:]).max() - drop); r['build'] = float(build - drop)
        rows.append(r)
    return rows
if __name__ == '__main__':
    ks = sorted({c.rsplit('-', 1)[0] for c in C}); ks = [k for k in ks if any(os.path.exists(f'{OUT}/wav/{k}-now.{e}') for e in ('zip', 'wav'))]
    with ProcessPoolExecutor(4) as ex:
        for rows in ex.map(one, ks):
            for r in rows:
                print(r['id'].ljust(20), ' '.join(f'{k} {v:+.1f}' for k, v in r.items() if k != 'id'))
                if 'set' in sys.argv and r['id'][0] == 'd' and not r['id'].endswith('now'): lv[r['id']] = round(lv.get(r['id'], 1) * 10 ** (-r['diff'] / 20), 3)
                v = r['id'].rsplit('-', 1)[1]
                if 'set' in sys.argv and v in WANT: lv[r['id']] = round(lv.get(r['id'], .25) * 10 ** ((WANT[v] - r['land' if v == 'land' else 'rise']) / 20), 3)
    if 'set' in sys.argv: json.dump(lv, open(LV, 'w'), indent=0)
