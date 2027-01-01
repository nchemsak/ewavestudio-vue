# sounds.py OUT [NAME...]: nine ambient sounds to choose from (the maintainer's note 4 after PR 233), made of noise and tones, no
# recordings, each a loop whose end is faded into its start, at -23 LUFS
import sys, os, subprocess, re, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
def rs(seed): return np.random.default_rng(seed)
def band(x, lo, hi, o=2):
    s = butter(o, [lo, hi], 'bandpass', fs=SR, output='sos') if lo and hi else butter(o, lo or hi, 'highpass' if lo else 'lowpass', fs=SR, output='sos')
    return sosfilt(s, x, axis=0)
def smooth(r, n, hz, lo=0., hi=1.):
    k = max(4, int(n / SR * hz) + 3); y = np.interp(np.linspace(0, k - 1, n), np.arange(k), r.random(k))
    w = int(SR / hz / 2) | 1; y = fftconvolve(np.pad(y, w // 2, mode='edge'), np.hanning(w) / np.hanning(w).sum(), mode='valid')[:n]
    y = (y - y.min()) / (np.ptp(y) + 1e-9); return lo + (hi - lo) * y
def pan(x, p): return np.outer(x, [np.sqrt(1 - p), np.sqrt(p)])
def put(out, x, at):
    a = int(at); m = min(len(x), len(out) - a)
    if m > 0: out[a:a + m] += x[:m]
def space(x, r, rt, wet, hi=4000, pre=0.0, echo=()):
    """A place round it: a tail of noise, darker as it dies, and echoes (s, gain)"""
    n = int(rt * 1.3 * SR); t = np.arange(n) / SR
    ir = band(r.standard_normal((n, 2)), 150, hi, 1) * np.exp(-6.9 * t / rt)[:, None]; ir /= np.sqrt((ir ** 2).sum() / 2)
    p = np.zeros((int(pre * SR) + n, 2)); p[int(pre * SR):] = ir
    y = np.stack([fftconvolve(x[:, c], p[:, c])[:len(x)] for c in (0, 1)], 1)
    for s, g in echo: d = int(s * SR); e = band(x[:-d], 200, 1500, 1); y[d:] += e[:, ::-1] * g / max(wet, 1e-3)
    return x + y * wet
def tone(f, amps):
    """A tone that follows `f` (Hz, a line), its harmonics as loud as amps(k, f)"""
    ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(len(f)); k = 1
    while k <= 40 and k * f.min() < 9000: y += np.sin(k * ph) * amps(k, f); k += 1
    return y
def line(pts, n):
    """Through (share of the length, value), rounded"""
    x, v = zip(*pts); y = np.interp(np.arange(n) / n, x, v); w = max(3, n // 14) | 1
    return fftconvolve(np.pad(y, w // 2, mode='edge'), np.hanning(w) / np.hanning(w).sum(), mode='valid')[:n]

# THE SOUNDS
def wolves(n):
    r = rs(1); out = np.zeros((n, 2))
    def howl(f0, s, far, shape):
        m = int(s * SR); f = line(shape, m) * f0 * (1 + 0.006 * np.sin(2 * np.pi * r.uniform(4.5, 5.5) * np.arange(m) / SR + r.random() * 6) * line([(0, 0), (.4, .4), (1, 1)], m)) * smooth(r, m, 2.5, .992, 1.008)
        def amps(k, f):  # the throat: strongest round 550 and 1150 Hz
            h = k * f; return (np.exp(-((h - 560) / 330) ** 2) + .33 * np.exp(-((h - 1150) / 320) ** 2) + .02 * np.exp(-((h - 2200) / 500) ** 2) + .002) / k ** .45
        y = tone(f, amps) * line([(0, 0), (.07, .55), (.25, 1), (.72, .85), (.92, .3), (1, 0)], m)
        y += band(r.standard_normal(m), 500, 2500, 1) * np.abs(y).max() * .03 * line([(0, 0), (.2, 1), (.8, .7), (1, 0)], m)
        return band(y, None, 2600 - 1700 * far, 1) * (1 - .62 * far)
    LONG, FALL, BREAK = [(0, .62), (.1, .95), (.2, 1), (.7, .97), (.9, .8), (1, .6)], [(0, .7), (.08, 1.08), (.3, 1), (1, .66)], [(0, .6), (.1, .9), (.34, .92), (.37, 1.28), (.75, 1.22), (1, .8)]
    for at, f, s, far, p, sh in [(.5, 425, 4.6, .25, .35, LONG), (3.4, 520, 4.2, .6, .78, BREAK), (5.2, 360, 5.2, .45, .18, LONG), (7.6, 470, 3.6, .8, .6, FALL), (13.2, 395, 5.4, .55, .7, BREAK), (16.4, 500, 4.4, .85, .25, LONG)]:
        put(out, pan(howl(f, s, far, sh), p), at * SR)
    out = space(out / np.abs(out).max(), r, 3.2, .5, 1800, .06, [(.42, .16), (.83, .08)])
    return out + band(r.standard_normal((n, 2)), 120, 700, 1) * .035 * smooth(r, n, .2, .5, 1)[:, None]
def coyotes(n):
    r = rs(2); out = np.zeros((n, 2))
    amps = lambda k, f: (np.exp(-((k * f - 1050) / 480) ** 2) + .3 * np.exp(-((k * f - 2100) / 600) ** 2) + .03) / k ** .3
    def yip(f, s): m = int(s * SR); return tone(line([(0, .7), (.25, 1.35), (.5, 1.2), (1, .75)], m) * f, amps) * line([(0, 0), (.12, 1), (.6, .8), (1, 0)], m)
    def wail(f, s): m = int(s * SR); return tone(line([(0, .75), (.12, 1.1), (.3, 1), (.34, 1.25), (.55, 1.1), (.6, .92), (1, .7)], m) * f * (1 + .02 * np.sin(2 * np.pi * 7.5 * np.arange(m) / SR)), amps) * line([(0, 0), (.06, 1), (.8, .7), (1, 0)], m)
    for who, (f, p, far, starts) in enumerate([(760, .3, .1, (.4, 12.6)), (900, .72, .35, (1.5, 13.9)), (680, .5, .6, (3.0, 15.2))]):
        for s in starts:
            t = s; y = []
            for k in range(r.integers(5, 8)): y.append((t, yip(f * r.uniform(.9, 1.15), r.uniform(.09, .17)) * r.uniform(.6, 1))); t += r.uniform(.16, .28) * (1 - k * .03)
            y.append((t + .05, wail(f * r.uniform(1, 1.15), r.uniform(1.3, 2.1)))); t += 2.1
            for k in range(r.integers(3, 6)): y.append((t, yip(f * r.uniform(1, 1.3), r.uniform(.07, .13)) * r.uniform(.4, .8))); t += r.uniform(.14, .24)
            for a, x in y: put(out, pan(band(x, None, 4200 - 2600 * far, 1) * (1 - .55 * far), p), a * SR)
    out = space(out / np.abs(out).max(), r, 2.2, .45, 2400, .05, [(.31, .14), (.66, .06)])
    return out + band(r.standard_normal((n, 2)), 120, 700, 1) * .03
def train(n, beat=60 / 91):
    r = rs(3); t = np.arange(n) / SR; out = np.zeros((n, 2))
    def clack(hard):  # a wheel over a joint: a thud, a knock and the rail ringing
        m = int(.28 * SR); k = np.arange(m) / SR
        y = np.sin(2 * np.pi * (62 + 40 * np.exp(-k * 50)) * k) * np.exp(-k * 26) * 1.0 + band(r.standard_normal(m), 250, 1300, 1) * np.exp(-k * 55) * 1.1 + band(r.standard_normal(m), 1500, 4200, 1) * np.exp(-k * 120) * .7
        for f, g in ((812, .09), (1390, .06), (2240, .035)): y += np.sin(2 * np.pi * f * k) * np.exp(-k * 20) * g
        return y * np.minimum(1, k / .002) * hard
    for b in range(int(n / SR / (2 * beat)) + 1):  # two bogies every two beats: da-dum, da-dum, on the beat
        for off, hard, p in ((0, 1, .4), (.25, .78, .44), (.75, .9, .56), (1.0, .7, .6)): put(out, pan(clack(hard * r.uniform(.85, 1.05)), p), (b * 2 + off) * beat * SR)
    rumble = band(r.standard_normal((n, 2)), 35, 170, 2) * 3.2 * smooth(r, n, 1.5, .7, 1)[:, None]
    roll = band(r.standard_normal((n, 2)), 300, 2200, 1) * (.35 + .12 * np.sin(2 * np.pi * t / (2 * beat)) ** 2)[:, None] * smooth(r, n, .3, .7, 1)[:, None]
    return band(space(out * 1.5, r, .5, .35, 2500) + rumble * .5 + roll * .42, None, 5000, 1)
def city(n):
    r = rs(4); t = np.arange(n) / SR
    out = band(r.standard_normal((n, 2)), 50, 260, 1) * 1.1 * smooth(r, n, .25, .7, 1)[:, None] + band(r.standard_normal((n, 2)), 260, 1400, 1) * .32 * smooth(r, n, .4, .55, 1)[:, None]
    for at, s, g, way, hz in [(2.2, 1.5, 1, 1, 96), (5.6, 2.1, .55, 0, 82), (8.6, 1.3, .8, 0, 110), (11.2, 2.4, .5, 1, 74), (14.6, 1.6, 1, 0, 92), (17.4, 1.9, .6, 1, 88), (20.6, 1.5, .85, 1, 104)]:
        x = (t - at) / s; e = np.exp(-np.abs(x) * 1.9) * (1 / (1 + x ** 2)); p = 1 / (1 + np.exp(-x * 2.2)); p = p if way else 1 - p
        dop = 1 + .05 * -np.tanh(x * 1.6)
        tyre = band(r.standard_normal(n), 450, 1900, 1) * .9 + band(r.standard_normal(n), 1900, 6000, 1) * .5 * np.clip(e * 1.2, 0, 1)
        ph = 2 * np.pi * np.cumsum(hz * dop) / SR; engine = sum(np.sin(k * ph + k) * a for k, a in ((1, .5), (2, .4), (3, .22), (4, .12), (6, .05)))
        out += np.stack([np.sqrt(1 - p), np.sqrt(p)], 1) * ((tyre + engine * .3) * e * g)[:, None]
    horn = np.zeros((n, 2))
    for at, s, g, p in ((7.1, .16, .5, .75), (7.42, .34, .5, .75), (16.3, .5, .3, .2)):
        m = int(s * SR); k = np.arange(m) / SR; y = sum(np.sin(2 * np.pi * f * h * k) / h ** 1.1 for f in (415, 523) for h in (1, 2, 3, 4)) * np.minimum(1, np.minimum(k, k[::-1]) / .015); put(horn, pan(band(y, 300, 1600, 1) * g * .35, p), at * SR)
    return out + space(horn, r, 1.6, .9, 1500, .02) * .6
def cafe(n):
    r = rs(5); sr2 = 11025; m = int(n / 4); out = np.zeros((m, 2)); V = [(730, 1090, 2440), (570, 840, 2410), (530, 1840, 2480), (390, 1990, 2550), (270, 2290, 3010), (440, 1020, 2240), (300, 870, 2240), (640, 1190, 2390), (490, 1350, 1690)]
    for v in range(17):
        woman = v % 2; f0 = r.uniform(185, 235) if woman else r.uniform(95, 135); size = 1.16 if woman else 1; rate = r.uniform(3.9, 5.4); near = r.random() ** 2
        at = -r.uniform(0, 3) * sr2; f = np.full(m, f0); F = np.zeros((3, m)) + 600; e = np.zeros(m); cons = np.zeros(m)
        while at < m:  # a sentence, then a rest
            k = int(r.integers(6, 20)); tune = r.uniform(.95, 1.2)
            for j in range(k):
                L = int(sr2 / rate * r.uniform(.6, 1.35)); a, b = int(max(at, 0)), int(min(m, at + L))
                if b > a:
                    vow = V[r.integers(len(V))]; f[a:b] = f0 * tune * (1 - .22 * j / k) * r.uniform(.93, 1.1)
                    for q in range(3): F[q, a:b] = vow[q] * size
                    x = np.linspace(0, 1, b - a); e[a:b] = np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** .7 * r.uniform(.45, 1); c = int((b - a) * .22); cons[a:a + c] = r.uniform(0, .5) ** 2
                at += L
            at += r.uniform(.4, 3.2) * sr2
        g = np.hanning(int(.05 * sr2) | 1); g /= g.sum(); f, e, cons = (np.convolve(z, g, 'same') for z in (f, e, cons)); F = np.stack([np.convolve(z, g, 'same') for z in F])
        f = np.maximum(f, 70); ph = 2 * np.pi * np.cumsum(f) / sr2; y = np.zeros(m); h = 1
        while h * f.min() < 4200:  # the voice's harmonics, as loud as the mouth lets them be
            z = h * f; a = sum(w / (1 + ((z - F[q]) / bw) ** 2) for q, (w, bw) in enumerate(((1, 75), (.55, 95), (.22, 130)))) * (z < 4600); y += np.sin(h * ph) * a / h ** .55; h += 1
        y = y * e + band(r.standard_normal(m), 1800 * SR / sr2, 4300 * SR / sr2, 1) * cons * .5
        y = sosfilt(butter(1, 1200 + 2600 * near, 'lowpass', fs=sr2, output='sos'), y) * (.35 + .65 * near); y *= .2 + 1.1 * (v in (2, 5, 9)); out += pan(y, r.uniform(.05, .95))  # (three of them at the next table)
    out = np.stack([np.interp(np.arange(n) / 4, np.arange(m), out[:, c]) for c in (0, 1)], 1); out = band(out / np.abs(out).max(), 130, 4200, 1)
    cups = np.zeros((n, 2))
    for at, g in ((2.9, 1), (3.06, .5), (7.8, .7), (11.5, .9), (11.62, .6), (11.9, .35), (17.2, .8)):  # a cup, a spoon
        k = np.arange(int(.5 * SR)) / SR; b = r.uniform(1900, 2700); put(cups, pan(sum(np.sin(2 * np.pi * b * q * k) * np.exp(-k * d) * a for q, d, a in ((1, 22, 1), (1.72, 30, .7), (2.61, 42, .5), (3.4, 60, .3))) * np.minimum(1, k / .0008) * g, r.uniform(.15, .85)), at * SR)
    return space(out + cups * .05, r, .75, .75, 3200, .012) + band(r.standard_normal((n, 2)), 90, 500, 1) * .03
def campfire(n):
    r = rs(6); out = band(r.standard_normal((n, 2)), 40, 240, 1) * .42 * (smooth(r, n, 4, .35, 1) * smooth(r, n, .5, .6, 1))[:, None] + band(r.standard_normal((n, 2)), 500, 3500, 1) * .16 * (smooth(r, n, 6, .3, 1) ** 2)[:, None]
    busy = smooth(r, n, .6, .15, 1) ** 1.5
    for _ in range(int(n / SR * 80)):  # crackles, in flurries
        at = r.integers(0, n - 4000)
        if r.random() > busy[at]: continue
        m = int(r.uniform(.002, .009) * SR) * 4; k = np.arange(m); f = r.uniform(1100, 6200); y = r.standard_normal(m) * np.exp(-k * 4.5 / m * 1.6); y = band(y, f * .6, min(f * 1.6, 15000), 1)
        put(out, pan(y * min(6, .25 / r.random() ** .75) * .55, r.uniform(.2, .8)), at)
    for at in (1.3, 4.4, 5.1, 9.0, 12.7, 13.1, 16.6, 19.3):  # a log popping
        m = int(.05 * SR); k = np.arange(m) / SR; f = r.uniform(420, 900); y = (np.sin(2 * np.pi * f * k) * .8 + r.standard_normal(m) * .8) * np.exp(-k * 130); put(out, pan(y * r.uniform(1.6, 3), r.uniform(.3, .7)), (at + r.random() * .3) * SR)
    out /= np.sqrt((out ** 2).mean()) * 9; out = np.tanh(out * 1.6) / 1.6  # (a pop no more than 15 dB over the rest)
    return space(out, r, .35, .2, 3000)
def stream(n):
    r = rs(7); out = band(r.standard_normal((n, 2)), 350, 5200, 1) * .1 * smooth(r, n, .5, .8, 1)[:, None]
    for _ in range(int(n / SR * 150)):  # bubbles: each a small ring that rises as it bursts
        f = 380 * 2 ** (r.beta(2, 2.4) * 3.3); d = .9 * 1000 / f * .022 + .004; m = int(d * 7 * SR); k = np.arange(m) / SR
        y = np.sin(2 * np.pi * f * (k + r.uniform(.0, .9) * k * k / (d * 7) * .25)) * np.exp(-k / d) * np.minimum(1, k / .0015); put(out, pan(y * r.random() ** 2.2 * (520 / f) ** .35 * .5, r.uniform(.1, .9)), r.integers(0, n - 100))
    return out
def birds(n):
    r = rs(8); out = np.zeros((n, 2))
    def whistle(pts, s, g=1): m = int(s * SR); f = line(pts, m); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .06 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * np.linspace(0, 1, m)) ** .6 * g
    def robin(at, p, far):  # phrases of a few sliding notes
        for _ in range(r.integers(3, 6)):
            for _ in range(r.integers(2, 5)): b = r.uniform(2100, 3300); s = r.uniform(.11, .24); put(out, pan(whistle([(0, b), (.4, b * r.uniform(1.05, 1.35)), (1, b * r.uniform(.8, 1.1))], s, (1 - far) * r.uniform(.6, 1)), p), at * SR); at += s + r.uniform(.02, .07)
            at += r.uniform(.25, .5)
    def tit(at, p, far):  # two notes, over and over
        for _ in range(r.integers(4, 7)):
            for f in (4300, 3350): put(out, pan(whistle([(0, f), (1, f * .98)], .12, (1 - far) * .7), p), at * SR); at += .17
            at += .06
    def trill(at, p, far):
        f = r.uniform(4200, 5200)
        for k in range(r.integers(12, 20)): put(out, pan(whistle([(0, f * 1.12), (1, f * .86)], .045, (1 - far) * .55), p), at * SR); at += .062
    def dove(at, p, far):
        for d, s, f in ((0, .28, 470), (.42, .55, 560), (1.1, .42, 490), (1.7, .42, 485)): put(out, pan(whistle([(0, f * .93), (.3, f), (1, f * .94)], s, (1 - far) * .8), p), (at + d) * SR)
    for f, at, p, far in [(robin, .3, .3, .1), (tit, 3.0, .8, .45), (dove, 4.6, .6, .5), (robin, 7.2, .68, .5), (trill, 9.6, .2, .4), (robin, 11.4, .34, .15), (tit, 14.4, .12, .6), (dove, 15.6, .6, .55), (trill, 17.9, .75, .5), (robin, 18.6, .45, .6)]: f(at, p, far)
    out = space(out, r, 1.1, .22, 5000, .03, [(.19, .05)])
    return out + band(r.standard_normal((n, 2)), 300, 2600, 1) * .03 * smooth(r, n, .3, .5, 1)[:, None]
def storm(n):
    """Thunder that never cracks: a far-off roll that comes and goes every 6 s, under steady rain"""
    r = rs(9); t = np.arange(n) / SR; out = np.zeros((n, 2)); ph = 2 * np.pi * (t / 6)
    swell = (.5 - .5 * np.cos(ph)) ** 1.6
    out += band(r.standard_normal((n, 2)), 30, 120, 2) * 5 * (swell * smooth(r, n, 3, .55, 1))[:, None] + band(r.standard_normal((n, 2)), 110, 380, 1) * .9 * (swell ** 2 * smooth(r, n, 4, .3, 1))[:, None]
    return out + band(r.standard_normal((n, 2)), 700, 6500, 1) * .17 * smooth(r, n, .3, .8, 1)[:, None]
# THE SOUNDS END
SOUNDS = {'cafe': (cafe, 20), 'city': (city, 24), 'train': (train, 32 * 60 / 91), 'wolves': (wolves, 24), 'coyotes': (coyotes, 24), 'campfire': (campfire, 20), 'stream': (stream, 16), 'birds': (birds, 22), 'storm': (storm, 24)}
def write(path, x, sr=SR):
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def lufs(path): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1])[0])
def loop(name):
    f, s = SOUNDS[name]; n, x = int(s * SR), int(1.5 * SR); y = f(n + x); a = np.linspace(0, np.pi / 2, x)[:, None]
    y[:x] = y[:x] * np.sin(a) + y[n:] * np.cos(a); return y[:n] - y[:n].mean(0)
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[2:] or SOUNDS:
        y = loop(name); p = f'{OUT}/{name}.wav'; write(p, y / np.abs(y).max() * .7); g = 10 ** ((-23 - lufs(p)) / 20) * .7 / np.abs(y).max(); y *= g; write(p, y)
        print(name, f'{len(y) / SR:.1f} s, {lufs(p):.1f} LUFS, peak {20 * np.log10(np.abs(y).max()):.1f} dB')
