# Item 79's audition: the low end (< 150 Hz) and the top (> 6 kHz), per beat, over a drop clip's bars
# (its trim): python3 lowend.py ID... (run in DIR, beside clips.json and wav/)
import json, sys, struct
import numpy as np
from scipy.signal import butter, sosfilt
def read(f):
    b = open(f, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch).mean(axis=1), sr
clips = {c['id']: c for c in json.load(open('clips.json'))}
for id in sys.argv[1:]:
    c = clips[id]; x, sr = read(f'wav/{id}.wav')
    beat = 60 / c['tempo']; b0, nb = c['trim']
    lo = sosfilt(butter(4, 150, 'low', fs=sr, output='sos'), x)
    hi = sosfilt(butter(4, 6000, 'high', fs=sr, output='sos'), x)
    row = lambda y: ' '.join(f'{20*np.log10(np.sqrt(np.mean(y[int((b0*4+k)*beat*sr):int((b0*4+k+1)*beat*sr)]**2))+1e-9):4.0f}' for k in range(nb * 4))
    print(id.ljust(34), 'low', row(lo)); print(' ' * 34, 'top', row(hi))
