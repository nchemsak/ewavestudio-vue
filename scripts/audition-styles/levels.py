# Item 64's levels: each rendered clip's loudness (the mix's RMS over the song, its peak, and its
# quietest and loudest 3 s), to set recipes.ts's LEVEL_DB. After roll.cjs, cut.py and render.cjs:
# python3 levels.py OUT_DIR/cut   (reads clips.json and wav/*.wav there; needs numpy)
import sys, os, struct, json
import numpy as np
D = sys.argv[1]
clips = {c['id']: c for c in json.load(open(os.path.join(D, 'clips.json')))}
def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr
for f in sorted(os.listdir(os.path.join(D, 'wav'))):
    x, sr = read(os.path.join(D, 'wav', f)); m = x.mean(axis=1)
    c = clips[f[:-4]]
    seg = m[: int(c['secs'] * sr)]
    rms = np.sqrt(np.mean(seg ** 2)); peak = np.abs(x).max()
    # loudness over 3-s windows (quietest and loudest)
    w = [np.sqrt(np.mean(s ** 2)) for s in np.array_split(seg, max(1, int(len(seg) / sr / 3)))]
    db = lambda v: 20 * np.log10(max(v, 1e-9))
    print(f"{f[:-4]:20s} {len(x)/sr:5.1f}s (song {c['secs']}s) peak {db(peak):6.1f} dB  rms {db(rms):6.1f} dB  3s-windows {db(min(w)):6.1f}..{db(max(w)):6.1f}")
