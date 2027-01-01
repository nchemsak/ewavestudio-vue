# realkit.py SAMPLES OUT: the real kit's takes, mixed from its microphones. SAMPLES is the Samples folder of
# https://github.com/sfzinstruments/virtuosity_drums (CC0, public domain: free for any use, no credit asked; a drummer's
# hits in a shop in Boston). OUT/real.npz: for each drum its takes, soft to hard, each a close mix and the room, in stereo
# at 48 kHz, each as loud as the others (the app's Velocity sets how loud), and how hard it was hit (dB under the hardest).
import subprocess, sys, os, glob, re, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 48000
def read(p):
    ch = 1 if re.search('/(kick|snare)mic/', p) else 2
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(ch), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, '<f4').astype(float).reshape(-1, ch)
    return np.repeat(x, 2, 1) if ch == 1 else x
hp = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x, axis=0)
lp = lambda x, f, n=2: sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x, axis=0)
def kw(x): # K-weighted energy's root, over 400 ms from the start (BS.1770's shelf and high-pass, near enough)
    y = hp(x, 60); y = y + 0.58 * hp(x, 1700, 1); n = int(.4 * SR); return np.sqrt((y[:n] ** 2).sum() / SR)
def squash(x, ratio=6, under=18, release=.09): # a fast compressor, `under` dB below the hit's peak
    a = maximum_filter1d(np.abs(x).max(1), 97); r = np.exp(-1 / (release * SR)); e = np.empty_like(a); v = 0.
    for i, s in enumerate(a): v = s if s > v else v * r + s * (1 - r); e[i] = v
    e = uniform_filter1d(e, 49); t = e.max() * 10 ** (-under / 20); g = np.where(e > t, (e / t) ** (1 / ratio - 1), 1)
    return x * g[:, None]
# drum: (files, each microphone's gain in the close mix, seconds kept, what's under it cut (Hz))
DRUMS = {
    'kick': ('kick/*_kick_snon_vl[1234]_rr*', dict(kickmic=1, oh=.9, mid=.35), .9, 32),
    'snare': ('snare/*_snare_center_vl*', dict(snaremic=.9, oh=.7, mid=.2), .8, 90),
    'rimshot': ('snare/*_snare_rimshot_vl*', dict(snaremic=.9, oh=.7, mid=.2), .8, 110),
    'rim': ('snare/*_snare_crossstick_vl*', dict(snaremic=.6, oh=.9), .5, 200),
    'closed': ('hh/*_hh_closed_vl*', dict(oh=1, snaremic=.5), .4, 280),
    'open': ('hh/*_hh_open_vl*', dict(oh=1, snaremic=.5), 1.4, 280),
    'half': ('hh/*_hh_half_vl*', dict(oh=1, snaremic=.5), .8, 280),
    'ride': ('ride/*_ride_ride_vl*', dict(oh=1), 2.2, 250),
    'tom': ('ltom/*_ltom_center_vl*', dict(mid=1, oh=.8, snaremic=.3), 1.1, 45),
    'hitom': ('htom/*_htom_center_vl*', dict(mid=1, oh=.8, snaremic=.3), .9, 60),
}
def take(src, base, mics, seconds, low):
    f = lambda m: f'{src}/{m}/' + base.replace('*', m, 1)
    n = int((seconds + .02) * SR); pad = lambda x: np.vstack([x, np.zeros((max(0, n - len(x)), 2))])[:n]
    close = sum(g * pad(read(f(m))) for m, g in mics.items())
    room = pad(read(f('room'))) + .4 * pad(read(f('mid')))
    a = np.abs(close).max(1); on = max(0, int(np.argmax(a > a.max() * .05)) - 24) # (the microphones were lined up: one start for all)
    close, room = hp(close[on:], low), hp(squash(room[on:]), max(low, 60))
    m = int(seconds * SR); fade = np.ones(m); k = int(.3 * m); fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; fade[:12] = np.linspace(0, 1, 12)
    return (close[:m] if len(close) >= m else np.vstack([close, np.zeros((m - len(close), 2))])) * fade[:, None], \
           (room[:m] if len(room) >= m else np.vstack([room, np.zeros((m - len(room), 2))])) * fade[:, None]
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); save = {}
    with ProcessPoolExecutor(3) as pool:
        for d, (glob_, mics, s, low) in DRUMS.items():
            names = sorted(glob.glob(f'{src}/room/{glob_}.flac'))
            bases = [n.replace(f'{src}/room/', '').replace('room_', '*_', 1) for n in names]
            got = list(pool.map(take, [src] * len(bases), bases, [mics] * len(bases), [s] * len(bases), [low] * len(bases)))
            loud = np.array([kw(c) for c, _ in got]); order = np.argsort(loud); top = np.sort(loud)[-max(1, len(loud) // 8):].mean()
            for j, i in enumerate(order):
                c, r = got[i]; save[f'{d}/{j:02}/close'] = (c / loud[i]).astype('f4'); save[f'{d}/{j:02}/room'] = (r / kw(r)).astype('f4')
                save[f'{d}/{j:02}/hard'] = 20 * np.log10(loud[i] / top)
            print(d, len(got), 'takes,', ' '.join(f'{20*np.log10(loud[i]/top):.0f}' for i in order))
    np.savez(f'{out}/real.npz', **save)
