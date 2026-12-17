# Each machine's level in a clip, from its stem: the RMS (dB) over the clip, and the loudness of its
# loud moments (K-weighted, as LUFS: the 90th percentile of 400 ms windows, a hit counted as heard);
# python3 measure.py ZIP OUT_JSON (appends; deletes the zip)
import json, os, struct, sys, zipfile
import numpy as np
from scipy.signal import lfilter
zp, out = sys.argv[1:3]
def read(b):
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr
def kweight(x, sr):
    # BS.1770's two stages (pyloudnorm's formulas, any rate)
    import math
    G, Q, fc = 4.0, 1 / math.sqrt(2), 1681.974450955533
    K = math.tan(math.pi * fc / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416
    a0 = 1 + K / Q + K * K
    b = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
    a = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    y = lfilter(b, a, x, axis=0)
    fc, Q = 38.13547087602444, 0.5003270373238773
    K = math.tan(math.pi * fc / sr)
    a = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    return lfilter([1, -2, 1], a, y, axis=0)
def levels(x, sr):
    rms = float(np.sqrt(np.mean(x ** 2)))
    if rms < 1e-6: return None
    y = kweight(x, sr) ** 2
    w, hop = int(0.4 * sr), int(0.1 * sr)
    ms = np.array([y[i:i + w].mean(axis=0).sum() for i in range(0, len(y) - w, hop)])
    lufs = -0.691 + 10 * np.log10(np.maximum(ms, 1e-12))
    gated = lufs[lufs > -70]
    integ = -0.691 + 10 * np.log10(np.mean(ms[lufs > -70])) if len(gated) else None
    return {'rms': round(20 * np.log10(rms), 1), 'lufs': round(float(integ), 1) if integ is not None else None,
            'loud': round(float(np.percentile(gated, 90)), 1) if len(gated) else None}
res = {}
with zipfile.ZipFile(zp) as z:
    for i in z.infolist():
        part = i.filename.rsplit('_', 1)[-1][:-4]
        x, sr = read(z.read(i))
        res[part] = levels(x, sr)
data = json.load(open(out)) if os.path.exists(out) else {}
data[os.path.basename(zp)[:-4]] = res
json.dump(data, open(out, 'w'), indent=1)
os.remove(zp)
print(os.path.basename(zp), res)
