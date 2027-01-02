# mix.py OUT: the two solos' clips, from the app's stems: the band goes as the solo starts and is back on the bar (A keeps the bass), as
# scripts/mockups-234/solo/mix.py had them; each as OUT/wav/ID.wav
import sys, json, glob, os, wave, numpy as np
from solve import stems
from concurrent.futures import ProcessPoolExecutor
OUT = sys.argv[1]
def one(id):
    d = json.load(open(f'{OUT}/{id}.json'))['data']; r = d['patterns']['chainRepeats']; bar = 240 / d['transport']['tempo']; s, sr = stems(OUT, id); s.pop('mix'); L = max(map(len, s.values())); t = np.arange(L) / sr; a, b = r[0] * bar, (r[0] + r[1]) * bar; mix = np.zeros((L, 2))
    def gate(out): g = np.where((t >= a) & (t < b), np.exp(-np.maximum(0, t - a) / out * 3), 1.); g[(t >= b - .01) & (t < b)] = 0; return g[:, None]
    for k, x in s.items():
        x = np.pad(x, ((0, L - len(x)), (0, 0))); mix += x * (1 if k == 'drums' or (k == 'bass' and id[-1] == 'A') else gate({'bass': .35, 'drift': 1.6, 'synth': 1.2}.get(k, 1.2)))
    db = lambda p, q: 10 * np.log10(np.mean(mix[int(p * sr):int(q * sr)] ** 2) + 1e-12); pk = np.abs(mix).max(); mix /= max(1, pk / .97)
    w = wave.open(f'{OUT}/wav/{id}.wav', 'w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close()
    return f'{id}: before {db(0, a):.1f}, the solo {" ".join(f"{db(a + i * bar, a + i * bar + bar):.1f}" for i in range(4))}, after {db(b, b + r[2] * bar):.1f}, peak {pk:.2f}'
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: print('\n'.join(ex.map(one, sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{OUT}/wav/o-*.zip')))))
