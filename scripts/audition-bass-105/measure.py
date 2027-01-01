# measure.py DIR [STEM]: each clip's stem in DIR/wav/*.zip (bass, or all): its level (RMS, dB), what a small speaker
# plays of it (over 120 Hz), how loud it is to the ear (LUFS), and how far its brightness moves (octaves, 10th to 90th percentile)
import sys, zipfile, io, glob, os, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, stft
D, want = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'bass')
def lufs(sr, x):
    b = io.BytesIO(); wavfile.write(b, sr, x.astype(np.float32))
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=b.getvalue(), capture_output=True).stderr.decode()
    return float([l for l in e.splitlines() if l.strip().startswith('I:')][-1].split()[1])
db = lambda v: 20 * np.log10(max(1e-9, v))
for f in sorted(glob.glob(D + '/wav/*.zip')):
    z = zipfile.ZipFile(f)
    for n in sorted(z.namelist()):
        stem = n.rsplit('.', 1)[0].split('_')[-1].split('-')[-1]
        if want != 'all' and stem != want: continue
        sr, x = wavfile.read(io.BytesIO(z.read(n)))
        x = x.astype(np.float64) / (32768 if x.dtype == np.int16 else 1)
        if x.ndim == 1: x = np.stack([x, x], 1)
        m = x.mean(1); hi = sosfilt(butter(4, 120, 'highpass', fs=sr, output='sos'), m)
        F, _, S = stft(m, sr, nperseg=2048, noverlap=1536); P = np.abs(S) ** 2; e = P.sum(0); on = e > e.max() * 1e-3
        c = (P[F > 40] * F[F > 40][:, None]).sum(0)[on] / P[F > 40].sum(0)[on]; o = np.log2(c)
        print(f'{os.path.basename(f)[:-4]:34s} {stem:7s} rms {db(np.sqrt((x ** 2).mean())):6.1f}  >120Hz {db(np.sqrt((hi ** 2).mean())):6.1f}  LUFS {lufs(sr, x):6.1f}  peak {db(np.abs(x).max()):5.1f}  bright {np.median(c):5.0f} Hz, moves {np.percentile(o, 90) - np.percentile(o, 10):.1f} oct  side {db(np.sqrt(((x[:, 0] - x[:, 1]) ** 2).mean())):6.1f}')
