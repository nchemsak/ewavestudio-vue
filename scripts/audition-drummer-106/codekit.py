# codekit.py OUT: the code-made kit's takes. Nothing recorded is in them: each hit is made new, from a drum's partials (sines
# that ring and die) and 26 bands of noise, each band with a loudness that moves. Those numbers (codekit.json, a few kB a
# drum) were measured from the real kit's hits (OUT/real.npz, realkit.py), so a snare falls away as a snare does; the
# noise, and how the partials are struck, are drawn again for every hit. The room is made too: early echoes, then a
# tail of noise whose highs die first, squashed as the real one is. OUT/code.npz, the shape of real.npz.
import sys, json, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, find_peaks
from realkit import squash, kw, hp, SR
OUT = sys.argv[1]; real = dict(np.load(f'{OUT}/real.npz'))
EDGES = np.geomspace(45, 19000, 27); MID = np.sqrt(EDGES[1:] * EDGES[:-1]); T = np.concatenate([[0], np.geomspace(.0015, 1, 15)]) # (of the hit's length)
def bands(n): # raised-cosine windows over the spectrum, adding up to 1
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1); lf = np.log(f); c = np.log(MID); w = []
    for b in range(len(MID)):
        lo = c[b - 1] if b else -9; hi = c[b + 1] if b + 1 < len(c) else 20
        up = np.clip((lf - lo) / (c[b] - lo), 0, 1) if b else np.ones_like(lf); dn = np.clip((hi - lf) / (hi - c[b]), 0, 1) if b + 1 < len(c) else np.ones_like(lf)
        w.append(np.sin(np.pi / 2 * up) * np.sin(np.pi / 2 * dn) if b else np.sin(np.pi / 2 * dn))
    return np.array(w)
def envelopes(x): # each band's loudness at the times T
    n = len(x); X = np.fft.rfft(x); t = T * n / SR; out = []
    for w in bands(n):
        y = np.fft.irfft(X * w, n) ** 2; c = np.concatenate([[0], np.cumsum(y)]); e = []
        for i, s in enumerate(t):
            a = 0 if i == 0 else int((t[i - 1] + s) / 2 * SR); b = int((s + t[i + 1]) / 2 * SR) if i + 1 < len(t) else n; b = max(b, a + 24)
            e.append(np.sqrt((c[min(b, n)] - c[min(a, n - 1)]) / (b - a)))
        out.append(e)
    return np.array(out)
def shape(e, n): # those, as a curve a sample
    t = np.arange(n) / n; k = np.log(np.maximum(e, 1e-7)); return np.exp(np.interp(np.log(t + 8e-4), np.log(T + 8e-4), k))
def partials(x, most, top, at=(.012, .2)): # the strongest lines of its ringing: pitch, loudness, how fast each dies
    a, b = int(at[0] * SR), min(len(x), int(at[1] * SR)); s = np.abs(np.fft.rfft(x[a:b] * np.hanning(b - a), 1 << 17)) * 2 / ((b - a) / 2); f = np.fft.rfftfreq(1 << 17, 1 / SR)
    ok = f < top; s, f = s[ok], f[ok]; pk, pr = find_peaks(20 * np.log10(s + 1e-9), prominence=7, distance=20); pk = pk[f[pk] > 40]; pk = pk[np.argsort(-s[pk])[:most]]; out = []
    for p in pk:
        z = x * np.exp(-2j * np.pi * f[p] * np.arange(len(x)) / SR); m = max(200, int(3 * SR / max(f[p], 120))); z = np.abs(np.convolve(z, np.ones(m) / m, 'same')) * 2
        i0, i1 = int(.01 * SR), min(len(x), int(.3 * SR)); y = np.log(np.maximum(z[i0:i1:48], 1e-8)); good = y > y[0] - 5; k = np.polyfit(np.arange(len(y))[good] / 1000, y[good], 1) if good.sum() > 8 else (-30, y[0])
        out.append([round(float(f[p]), 1), float(np.exp(k[1])), float(min(-1.2, k[0]))])
    return out
def ring(ps, n, r, wild=.16):
    t = np.arange(n) / SR; y = np.zeros(n)
    for f, a, k in ps: y += a * np.exp(r.normal(0, wild)) * np.exp(k * np.exp(r.normal(0, .08)) * t) * np.sin(2 * np.pi * f * (1 + r.normal(0, .0015)) * t + r.uniform(0, 2 * np.pi))
    return y * np.minimum(1, t / .0008)
def sweep(x): # a kick's or a tom's body: its pitch and loudness as they fall
    n = len(x); sos = butter(2, 260, 'low', fs=SR, output='sos'); y = sosfilt(sos, x); X = np.fft.fft(y); h = np.zeros(n); h[0] = 1; h[1:(n + 1) // 2] = 2; z = np.fft.ifft(X * h)
    a = np.abs(z); ph = np.unwrap(np.angle(z)); f = np.gradient(ph) * SR / 2 / np.pi; t = np.geomspace(.003, n / SR * .95, 14); F, A = [], []
    for s in t:
        i, w = int(s * SR), max(60, int(s * SR * .2)); q = slice(max(0, i - w), i + w); ww = a[q] ** 2 + 1e-15; F.append(float((f[q] * ww).sum() / ww.sum())); A.append(float(np.sqrt((a[q] ** 2).mean())))
    F = np.clip(F, 40, 260); return [[round(float(s), 4), round(float(v), 1), round(float(b), 5)] for s, v, b in zip(t, F, A)]
def body(sw, n, r):
    t = np.arange(n) / SR; s, f, a = np.array(sw).T; lt = np.log(t + 1e-3); ls = np.log(s + 1e-3); F = np.exp(np.interp(lt, ls, np.log(f))) * (1 + r.normal(0, .006)); A = np.exp(np.interp(lt, ls, np.log(np.maximum(a, 1e-6))))
    return A * np.sin(2 * np.pi * np.cumsum(F) / SR) * np.minimum(1, t / .0012)
PART = {'kick': (0, 0), 'snare': (9, 1400), 'rimshot': (12, 2600), 'rim': (14, 5000), 'closed': (26, 15000), 'open': (44, 15000), 'half': (34, 15000), 'ride': (60, 14000), 'tom': (5, 900), 'hitom': (5, 900)}
SWEEP = ('kick', 'tom', 'hitom')
def measure(d, ids): # a drum at one loudness: the middle of its takes there
    xs = [real[f'{d}/{i}/close'] for i in ids]; x = xs[len(xs) // 2].mean(1); m = {'n': len(x)}
    m['sweep'] = sweep(x) if d in SWEEP else None; m['partials'] = partials(x, *PART[d]) if PART[d][0] else []
    e = np.mean([envelopes(y.mean(1)) ** 2 for y in xs], 0); r = np.random.default_rng(1); q = ring(m['partials'], len(x), r, 0) + (body(m['sweep'], len(x), r) if m['sweep'] else 0)
    m['bands'] = np.sqrt(np.maximum(e - envelopes(q) ** 2, e * .06)); return m
WB = {}
def hit(m, r, room_s=.55): # a new one
    n = m['n']; w = WB.setdefault(n, bands(n)); N = [np.fft.rfft(r.standard_normal(n)) for _ in range(2)]; E = shape_all(m, n); tone = ring(m['partials'], n, r) + (body(m['sweep'], n, r) if m['sweep'] else 0); ch = []
    mono = N[0]; wob = np.exp(r.normal(0, .09, len(MID)))
    for s in (1, -1):
        X = mono * .93 + s * N[1] * .37; y = tone.copy()
        for b in range(len(MID)): z = np.fft.irfft(X * w[b], n); y += z / np.sqrt((w[b] ** 2).mean()) * E[b] * wob[b]
        ch.append(y)
    x = np.stack(ch, 1); return x, room(x, r, room_s)
def shape_all(m, n):
    if 'E' not in m: m['E'] = np.array([shape(e, n) for e in m['bands']])
    return m['E']
ROOM = None
def room(x, r, s): # a shop's floor, walls and ceiling: first echoes, then a tail whose highs die first
    global ROOM
    if ROOM is None:
        q = np.random.default_rng(7); n = int(s * SR); t = np.arange(n) / SR; ir = []
        for side in range(2):
            y = np.zeros(n); X = np.fft.rfft(q.standard_normal(n)); w = bands(n)
            for b, f in enumerate(MID): y += np.fft.irfft(X * w[b], n) * np.exp(-6.9 * t / (.62 if f < 300 else .5 if f < 2000 else .34 if f < 6000 else .2)) * (1 if f < 5000 else .6)
            y *= np.clip((t - .006) / .02, 0, 1) * .05
            for ms, g in zip(8 + np.cumsum(q.uniform(1.2, 6, 11)), .8 * .86 ** np.arange(11)): i = int((ms + side * q.uniform(.1, .9)) / 1000 * SR); y[i:i + 2] += g * q.choice([-1, 1]) * .5
            y[int(.0078 * SR)] += 1; ir.append(y)
        ROOM = np.stack(ir, 1)
    n = len(x); y = np.stack([fftconvolve(x[:, c], ROOM[:, c])[:n] for c in (0, 1)], 1); return squash(y)
def level(x, w): X = np.abs(np.fft.rfft(x, axis=0)) ** 2; return np.sqrt((X.sum(1) * w ** 2).sum(1) + 1e-12)
def toned(rm, want): # the made room, each band as loud as the real one's was there
    n = len(rm); w = WB.setdefault(n, bands(n)); g = np.clip(want / level(rm, w), .05, 20); f = np.sqrt(sum((w[b] * g[b]) ** 2 for b in range(len(g)))) / np.sqrt((w ** 2).sum(0)); return np.fft.irfft(np.fft.rfft(rm, axis=0) * f[:, None], n, axis=0)
KEEP = {'kick': 4, 'snare': 7, 'rimshot': 3, 'rim': 4, 'closed': 4, 'open': 3, 'half': 4, 'ride': 3, 'tom': 4, 'hitom': 4}; EACH = 5 # (loudnesses measured, and hits made of each)
def drum(d):
    ids = sorted({k.split('/')[1] for k in real if k.startswith(d + '/')}); ids = [i for i in ids if real[f'{d}/{i}/hard'] > -32]; G = np.array_split(ids, KEEP[d]); out = []; nums = []
    for g, group in enumerate(G):
        m = measure(d, list(group)); w = WB.setdefault(m['n'], bands(m['n'])); want = np.mean([level(real[f'{d}/{i}/room'], w) for i in group], 0); tone = None; hard = float(np.mean([real[f'{d}/{i}/hard'] for i in group])); nums.append({'hard': round(hard, 1), 'n': m['n'], 'sweep': m['sweep'], 'partials': [[f, float(f'{a:.3g}'), round(k, 1)] for f, a, k in m['partials']], 'room': [int(round(20 * np.log10(v))) for v in want], 'bands': [[int(round(20 * np.log10(v + 1e-7))) for v in e] for e in m['bands']]})
        for j in range(EACH):
            r = np.random.default_rng([ord(d[0]), ord(d[-1]), g, j]); x, rm = hit(m, r); n = len(x); k = int(.3 * n); f = np.ones(n); f[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; x = hp(x, 30) * f[:, None]; rm = hp(rm, 60) * f[:, None]
            tone = tone if tone is not None else level(rm / kw(rm), w); rm = toned(rm / kw(rm), want * level(rm / kw(rm), w) / tone)
            out.append(((x / kw(x)).astype('f4'), (rm / kw(rm)).astype('f4'), hard))
    return d, out, nums
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    save, numbers = {}, {}
    with ProcessPoolExecutor(4) as pool:
        for d, out, nums in pool.map(drum, KEEP):
            numbers[d] = nums
            for j, (x, rm, hard) in enumerate(out): save[f'{d}/{j:02}/close'], save[f'{d}/{j:02}/room'], save[f'{d}/{j:02}/hard'] = x, rm, hard
    np.savez(f'{OUT}/code.npz', **save); json.dump(numbers, open(f'{OUT}/codekit.json', 'w'), separators=(',', ':'))
    import os; print(len(save) // 3, 'hits made; the numbers', os.path.getsize(f'{OUT}/codekit.json') // 1000, 'kB')
