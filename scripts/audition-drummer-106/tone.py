# tone.py OUT: the drums' stems in six bands (dB, beside the whole stem), and how alike two bars are (0 = the same bar over again)
import sys, json, numpy as np
import solve as s
B = [(30, 90), (90, 250), (250, 900), (900, 3000), (3000, 8000), (8000, 18000)]; C = [c['id'] for c in json.load(open(f'{s.OUT}/clips.json')) if c['id'][0] == 'd']
for id in C:
    st, sr = s.stems(id); x = next(v for n, v in st.items() if 'drum' in n.lower()); bpm = json.load(open(f'{s.OUT}/{id}.json'))['data']['transport']['tempo']; n = int(round(240 / bpm * sr)); P = (np.abs(np.fft.rfft(x[:n * 8].mean(1))) ** 2); f = np.fft.rfftfreq(n * 8, 1 / sr); tot = P.sum()
    bars = [np.sqrt(np.add.reduceat((x[int(b * 240 / bpm * sr):][:n].mean(1)) ** 2, np.arange(0, n - 200, n // 64))) for b in range(7)]; d = np.mean([np.abs(bars[i] - bars[i + 1]).mean() / bars[i].mean() for i in range(6)])
    print(id.ljust(18), ' '.join(f'{10*np.log10(P[(f>=a)&(f<b)].sum()/tot+1e-12):+5.0f}' for a, b in B), f'  bars differ {d*100:.0f}%', f' peak over loudness {20*np.log10(np.abs(x).max())-s.lufs(x, sr):.0f} dB')
