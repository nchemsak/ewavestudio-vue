# Item 79's audition: each clip's loudness (BS.1770 integrated, gated, LUFS) and peak (dBFS):
# python3 loud.py DIR [REGEXP] → DIR/loud.json (and printed)
import json, math, os, re, struct, sys
import numpy as np
from scipy.signal import lfilter
D = sys.argv[1]; pat = re.compile(sys.argv[2] if len(sys.argv) > 2 else '.')
def read(f):
    b = open(f, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr
def kw(x, sr):
    K = math.tan(math.pi * 1681.974450955533 / sr); Vh = 10 ** (4 / 20); Vb = Vh ** 0.4996667741545416; Q = 1 / math.sqrt(2)
    a0 = 1 + K / Q + K * K
    y = lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=0)
    K = math.tan(math.pi * 38.13547087602444 / sr); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K
    return lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], y, axis=0)
def lufs(x, sr):
    y = kw(x, sr); n, hop = int(0.4 * sr), int(0.1 * sr)
    z = np.array([np.mean(np.sum(y[i:i + n] ** 2, axis=1)) for i in range(0, max(1, len(y) - n), hop)])
    l = -0.691 + 10 * np.log10(z + 1e-12)
    g = z[l > -70]
    if not len(g): return -99
    rel = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g = z[(l > -70) & (l > rel)]
    return -0.691 + 10 * np.log10(np.mean(g))
out = {}
for f in sorted(os.listdir(f'{D}/wav')):
    if not f.endswith('.wav') or not pat.search(f): continue
    x, sr = read(f'{D}/wav/{f}')
    out[f[:-4]] = {'lufs': round(lufs(x, sr), 2), 'peak': round(20 * np.log10(np.max(np.abs(x)) + 1e-12), 2), 'sec': round(len(x) / sr, 2)}
    print(f[:-4].ljust(44), out[f[:-4]])
old = json.load(open(f'{D}/loud.json')) if os.path.exists(f'{D}/loud.json') else {}
old.update(out)
json.dump(old, open(f'{D}/loud.json', 'w'), indent=1)
