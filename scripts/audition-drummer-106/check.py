# check.py KITS: how close the code-made hits come to the real ones. For each drum at its loudest, a middle and its softest
# hits: the tone in six bands (dB, code minus real), how long it rings (ms to -30 dB), its peak over its loudness (dB),
# and how much two hits alike in loudness differ (dB over the bands: 0 = the same hit twice).
import sys, numpy as np
from realkit import SR
K = sys.argv[1]; kits = {n: dict(np.load(f'{K}/{n}.npz')) for n in ('real', 'code')}
B = [(40, 150), (150, 400), (400, 1200), (1200, 3500), (3500, 8000), (8000, 18000)]
def tone(x):
    s = (np.abs(np.fft.rfft(x, 1 << 16, axis=0)) ** 2).sum(1); f = np.fft.rfftfreq(1 << 16, 1 / SR); return np.array([10 * np.log10(s[(f >= a) & (f < b)].sum() + 1e-12) for a, b in B])
def t30(x): e = np.cumsum((x[::-1] ** 2).sum(1))[::-1]; return np.argmax(10 * np.log10(e / e[0] + 1e-12) < -30) / 48
pk = lambda x: 20 * np.log10(np.abs(x).max())
for d in ('kick', 'snare', 'rimshot', 'rim', 'closed', 'open', 'half', 'ride', 'tom', 'hitom'):
    for part in ('close', 'room'):
        o = []
        for name, at in (('hard', 0), ('mid', -11), ('soft', -22)):
            g = {}
            for k, z in kits.items():
                ids = sorted({i.split('/')[1] for i in z if i.startswith(d + '/')}, key=lambda i: abs(z[f'{d}/{i}/hard'] - at))[:4]; xs = [z[f'{d}/{i}/{part}'] for i in ids]
                t = np.array([tone(x) for x in xs]); g[k] = (t.mean(0), np.mean([t30(x) for x in xs]), np.mean([pk(x) for x in xs]), np.abs(np.diff(t, axis=0)).mean())
            r, c = g['real'], g['code']; o.append(f"{name}: {' '.join(f'{v:+.0f}' for v in c[0] - r[0])} | {r[1]:.0f}>{c[1]:.0f}ms | {r[2]:.0f}>{c[2]:.0f} | {r[3]:.1f}>{c[3]:.1f}")
        print(f'{d:8}{part:6}', '   '.join(o))
