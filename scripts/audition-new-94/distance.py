# The ambient sounds' make-up gains for Near-Far (AT_DB in src/audio/ambience.ts): each loop through the same
# two filters at nine places of the knob, near to far, its loudness (K-weighted) brought to where the knob
# puts it: 2 dB up at Near, 5.5 down at Far, straight between. DIR holds the loops, as raw stereo floats:
# npx esbuild ambient-loops.ts --bundle --platform=node --outfile=DIR/gen.cjs && node DIR/gen.cjs DIR
# python3 distance.py DIR
import numpy as np, sys
from scipy.signal import lfilter
D = sys.argv[1]; SR = 44100
SHELF = {'rain': 2500, 'waves': 2500, 'crickets': 2500, 'wind': 1200, 'thunder': 400, 'coyotes': 1800, 'stream': 2000, 'birds': 2500, 'train': 900}
FAR = {'rain': 620, 'waves': 620, 'crickets': 2600, 'wind': 500, 'thunder': 300, 'coyotes': 900, 'stream': 900, 'birds': 2600, 'train': 400}
NEAR_DB, FAR_DB = 7.2, -12  # the shelf's, at each end
def lowpass(f, qdb=-3):
    if f >= SR / 2: return [1.], [1.]
    w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * 10 ** (qdb / 20)); c = np.cos(w); A = np.array([1 + a, -2 * c, 1 - a]); return np.array([(1 - c) / 2, 1 - c, (1 - c) / 2]) / A[0], A / A[0]
def shelf(f, db):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; c = np.cos(w); s = np.sin(w) / 2 * np.sqrt(2) * 2 * np.sqrt(A) / 1
    s = np.sin(w) * np.sqrt(2) * np.sqrt(A)  # 2 sqrt(A) alpha, S = 1
    b = np.array([A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]); a = np.array([(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]); return b / a[0], a / a[0]
def k(x):
    y = lfilter([1.53512485958697, -2.69169619938640, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    return 10 * np.log10(np.mean(lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0) ** 2))
for s in SHELF:
    raw = np.fromfile(f'{D}/{s}.f32', '<f4').reshape(-1, 2).astype(float); sr = 22050 if s in ('wind', 'thunder', 'coyotes', 'train') else 32000
    n = int(len(raw) * SR / sr); t = np.arange(n) * sr / SR; x = np.stack([np.interp(t, np.arange(len(raw)), raw[:, c]) for c in (0, 1)], 1); k0 = k(x); out = []
    for d in np.arange(-1, 1.01, .25):
        y = lfilter(*shelf(SHELF[s], NEAR_DB * -d if d < 0 else FAR_DB * d), x, axis=0)
        if d > 0: y = lfilter(*lowpass(SR / 2 * (FAR[s] / (SR / 2)) ** d), y, axis=0)
        out.append(round((-2 * d if d < 0 else -5.5 * d) - (k(y) - k0), 1))
    print(f"\t{s}: {out},")
