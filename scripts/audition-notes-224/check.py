# check.py WAV...: what can be measured of a clip: loudness over time, the spectrum in bands (dB of the whole), jumps
# from one sample to the next (clicks), and with --notes TUNE.json how far each note is out of tune (cents)
import sys, json, math, wave, numpy as np
from scipy.signal import butter, sosfilt
def rd(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()) / 32768; return x, w.getframerate()
args = sys.argv[1:]; notes = None
if '--notes' in args:
    k = args.index('--notes'); d = json.load(open(args[k + 1]))['data']; args = args[:k]; step = 60 / d['transport']['tempo'] / 4; notes = []
    for b, s in enumerate(c for c in d['patterns']['chain'] if c is not None):
        t = [t for t in d['patterns']['slots'][s]['tracks'] if t['machine'] == 'rhythm'][0]; notes += [((b * 16 + i) * step, t['pitches'][i]) for i in range(16) if t['steps'][i]]
B = [(40, 120), (120, 300), (300, 900), (900, 2000), (2000, 4000), (4000, 7000), (7000, 15000)]
for p in args:
    x, sr = rd(p); m = x.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / sr); tot = S.sum()
    print(p.split('/')[-1][:-4].ljust(16), 'rms %.1f peak %.2f' % (20 * math.log10(np.sqrt((x ** 2).mean())), np.abs(x).max()), ' '.join('%d:%.0f' % (a, 10 * math.log10(S[(f >= a) & (f < b)].sum() / tot + 1e-9)) for a, b in B), 'jump %.2f' % np.abs(np.diff(m)).max(), 'width %.2f' % (np.sqrt(((x[:, 0] - x[:, 1]) ** 2).mean()) / np.sqrt(((x[:, 0] + x[:, 1]) ** 2).mean())))
    if notes:
        out = []
        for t, hz in notes[:14]:
            seg = m[int((t + .12) * sr):int((t + .34) * sr)] * np.hanning(int((t + .34) * sr) - int((t + .12) * sr)); F = np.abs(np.fft.rfft(seg, 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / sr); r = []
            for mult in (.5, 1, 2): s = (fr > hz * mult * .96) & (fr < hz * mult * 1.04); q = fr[s][F[s].argmax()]; r.append((F[s].max(), 1200 * math.log2(q / hz / mult)))
            out.append('%+.0f' % max(r)[1])
        print('    cents', ' '.join(out)); e = [20 * math.log10(np.sqrt((m[int(t * sr):int((t + .1) * sr)] ** 2).mean()) + 1e-6) for t in np.arange(0, 5, .4)]; print('    level', ' '.join('%.0f' % v for v in e))
