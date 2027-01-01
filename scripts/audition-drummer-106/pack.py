# pack.py KITS OUT: each kit's takes as the page's drummer loads them: OUT/<kit>.bin (16-bit, stereo, 48 kHz) and OUT/<kit>.json
# (each take's place, length and how hard). As many takes of each drum as the app would keep (KEEP), spread from soft to hard.
import sys, json, numpy as np, os
K, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
KEEP = dict(kick=8, snare=16, rimshot=5, rim=8, closed=12, open=4, half=6, ride=6, tom=5, hitom=5)
for kit in ('real', 'code'):
    z = dict(np.load(f'{K}/{kit}.npz')); idx, blob, at = {}, [], 0
    for d, n in KEEP.items():
        ids = sorted({k.split('/')[1] for k in z if k.startswith(d + '/')}, key=lambda i: float(z[f'{d}/{i}/hard']))
        ids = [i for i in ids if z[f'{d}/{i}/hard'] > -31]; ids = [ids[round(j)] for j in np.linspace(0, len(ids) - 1, min(n, len(ids)))]; idx[d] = []
        for i in ids:
            t = {'hard': round(float(z[f'{d}/{i}/hard']), 1)}
            for p in ('close', 'room'):
                x = z[f'{d}/{i}/{p}']; s = max(1e-9, np.abs(x).max()); blob.append(np.round(x / s * 32767).astype('<i2').tobytes()); t[p] = [at, len(x), float(s)]; at += len(x) * 4
            idx[d].append(t)
    open(f'{OUT}/{kit}.bin', 'wb').write(b''.join(blob)); json.dump(idx, open(f'{OUT}/{kit}.json', 'w')); print(kit, sum(map(len, idx.values())), 'takes', at // 1000, 'kB')
