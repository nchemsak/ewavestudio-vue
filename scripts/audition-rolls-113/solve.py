# solve.py OUT LEVELS.json [set]: how loud each version's own instrument is (the drums, the bass, the chords), K-weighted and gated as
# BS.1770, against today's, and against the rest of its song; the bass over 180 Hz too (what a small speaker plays). `set` writes the Level
# each needs: the drums and the chords as loud as today's; a moving bass as loud as today's against the rest of its song, but between 2.5 and 9 dB
# under it (the two bosses' is 12 and 15 under today: hardly heard, whatever it does), and over 180 Hz no louder than 2 dB over that
import sys, json, zipfile, io, struct, os, glob, numpy as np
from scipy.signal import lfilter, butter, sosfilt
from concurrent.futures import ProcessPoolExecutor
def rd(b):
    p = 12
    while p < len(b):
        t, n = b[p:p+4], struct.unpack('<I', b[p+4:p+8])[0]
        if t == b'fmt ': fmt = struct.unpack('<HHIIHH', b[p+8:p+24])
        if t == b'data': d = b[p+8:p+8+n]; break
        p += 8 + n + (n & 1)
    x = np.frombuffer(d, '<f4' if fmt[5] == 32 else '<i2').astype(float); return (x if fmt[5] == 32 else x / 32768).reshape(-1, fmt[1]), fmt[2]
def stems(OUT, id):
    if os.path.exists(f'{OUT}/wav/{id}.wav') and not os.path.exists(f'{OUT}/wav/{id}.zip'): x, sr = rd(open(f'{OUT}/wav/{id}.wav', 'rb').read()); return {'mix': x}, sr
    z = zipfile.ZipFile(f'{OUT}/wav/{id}.zip'); o = {}
    for n in z.namelist():
        if not n.endswith('.wav'): continue
        k = next((k for k in ('mix', 'synth', 'bass', 'drums', 'drift') if k in n.rsplit('/', 1)[-1].lower().rsplit('_', 1)[-1]), n); o[k], sr = rd(z.read(n))
    return o, sr
def lufs(x, sr):
    def bi(f, g, q, hs):
        w = 2 * np.pi * f / sr; c, a = np.cos(w), np.sin(w) / 2 / q
        if not hs: b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; A = [1 + a, -2 * c, 1 - a]
        else: G = 10 ** (g / 40); r = 2 * np.sqrt(G) * a; b = [G * ((G + 1) + (G - 1) * c + r), -2 * G * ((G - 1) + (G + 1) * c), G * ((G + 1) + (G - 1) * c - r)]; A = [(G + 1) - (G - 1) * c + r, 2 * ((G - 1) - (G + 1) * c), (G + 1) - (G - 1) * c - r]
        return np.array(b) / A[0], np.array(A) / A[0]
    y = lfilter(*bi(1682, 4, .7072, True), x, axis=0); y = lfilter(*bi(38.1, 0, .5, False), y, axis=0); n = int(.4 * sr); h = n // 4; c = np.vstack([[0, 0], np.cumsum(y ** 2, 0)]); i = np.arange(0, max(1, len(x) - n), h)
    p = ((c[i + n] - c[i]) / n).sum(1); L = lambda p: -.691 + 10 * np.log10(np.maximum(p, 1e-12)); p = p[L(p) > -70]
    return float(L(p[L(p) > L(p.mean()) - 10].mean())) if len(p) else -99.
OWN = dict(d='drums', b='bass', c='drift')
def one(a):
    OUT, id = a; d = json.load(open(f'{OUT}/{id}.json'))['data']; p = d['patterns']; bars = sum(r for x, r in zip(p['chain'], p['chainRepeats']) if x is not None)
    s, sr = stems(OUT, id); n = int(bars * 240 / d['transport']['tempo'] * sr); s = {k: x[:n] for k, x in s.items()}; m = s['mix']; r = dict(mix=lufs(m, sr), peak=20 * np.log10(np.abs(m).max()))
    k = OWN.get(id[0])
    if k and k in s:
        rest = sum((x for j, x in s.items() if j not in ('mix', k)), np.zeros_like(s[k])); r['own'] = lufs(s[k], sr); r['beside'] = r['own'] - lufs(rest, sr)
        if k == 'bass': hp = butter(4, 180, 'hp', fs=sr, output='sos'); r['top'] = lufs(sosfilt(hp, s[k], axis=0), sr); r['topbeside'] = r['top'] - lufs(sosfilt(hp, rest, axis=0), sr)
    if id[0] == 's': # the sweep: this mix less today's, its loudest 400 ms before and after the song comes back
        r['_mix'] = m
    return id, r, sr, d['transport']['tempo'], bars
if __name__ == '__main__':
    OUT, LVF = sys.argv[1:3]; lv = json.load(open(LVF)) if os.path.isfile(LVF) else {}; ids = [c['id'] for c in json.load(open(f'{OUT}/clips.json')) if c['id'][0] != 'o' and glob.glob(f"{OUT}/wav/{c['id']}.*")]
    with ProcessPoolExecutor(4) as ex: G = {i: (r, sr, t, b) for i, r, sr, t, b in ex.map(one, [(OUT, i) for i in ids])}
    for i, (r, sr, t, b) in G.items():
        k, v = i.rsplit('-', 1); now = G.get(k + '-now', (None,))[0]; x = {a: y for a, y in r.items() if a[0] != '_'}
        if now and v != 'now' and 'own' in r and 'own' in now:
            x['over today'] = r['own'] - now['own']; by = -x['over today']
            if 'top' in r: x['top over today'] = r['top'] - now['top']; want = min(-2.5, max(-9, now['beside'])); by = min(want - r['beside'], want + 2 - r['topbeside'])
            if 'set' in sys.argv: d = json.load(open(f'{OUT}/{i}.json'))['data']; was = d['drums']['drummer']['parts'][0]['level'] if i[0] == 'd' else d[OWN[i[0]]]['level']; lv[i] = round(min(1, was * 10 ** (by / 20)), 3); x['level'] = lv[i]
        if now and v != 'now' and '_mix' in r:
            bar = 240 / t; d = r['_mix'][:len(now['_mix'])] - now['_mix'][:len(r['_mix'])]; at = int(4 * bar * sr); w = int(.4 * sr)
            loud = lambda y: max((lufs(y[j:j + w + 1], sr) for j in range(0, max(1, len(y) - w), w // 2)), default=-99); drop = lufs(now['_mix'][at:at + int(2 * bar * sr)], sr); x['before'] = loud(d[:at]) - drop; x['on it'] = loud(d[at:]) - drop; x['song before'] = lufs(now['_mix'][max(0, at - int(bar * sr)):at], sr) - drop
        print(i.ljust(20), f'{b * 240 / t:4.0f}s', ' '.join(f'{a} {y:+.1f}' if a != 'level' else f'-> {y}' for a, y in x.items()))
    if 'set' in sys.argv: json.dump(lv, open(LVF, 'w'), indent=0)
