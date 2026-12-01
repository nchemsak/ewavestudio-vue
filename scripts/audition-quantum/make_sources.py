# Item 36's audition, part 1: the sounds made from scratch (not the app's yet).
# - psi: a Schrödinger wave packet (hbar = m = 1, split-step Fourier) in a potential; each cycle
#   of the sound is Re(psi) at one moment (its overall phase rotation taken out, so the shape,
#   not the energy's spin, makes the timbre). Rendered once, 1.2 s at 220 Hz (A3), to be played
#   by the app as its Sample wave (as a recording plays at the pad's pitch).
# - chirp: a kit sound shaped like a gravitational wave: an inspiral whose pitch and level rise
#   ever faster (f ~ (tc - t)^(-3/8), amplitude ~ f^(2/3)), then a ringdown at the top pitch.
# Usage: python3 make_sources.py OUTDIR   (writes .npy-free float WAVs and a sources.json)
import json, os, sys, wave, struct
import numpy as np

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
SR = 48000

def write_wav(path, x, sr=SR):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((x * 32767).astype('<i2').tobytes())

def fade(x, sr, ms=5):
    n = int(sr * ms / 1000)
    x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x

# psi START
def simulate(V, psi0, x, t_total, frames, sub=40):
    N = len(x); dx = x[1] - x[0]
    k = 2 * np.pi * np.fft.fftfreq(N, dx)
    dt = t_total / (frames * sub)
    half_v = np.exp(-0.5j * V * dt)
    kin = np.exp(-0.5j * k ** 2 * dt)
    psi = psi0 / np.sqrt(np.sum(np.abs(psi0) ** 2) * dx)
    out = []
    for f in range(frames):
        out.append(psi.copy())
        for _ in range(sub):
            psi = half_v * np.fft.ifft(kin * np.fft.fft(half_v * psi))
    return np.array(out)

def psi_sound(name, V, psi0, x, t_total, hz=220, secs=1.2, of_time=None, shape='re'):
    cycles = int(hz * secs)
    frames = (np.array([of_time(t_total * f / cycles) for f in range(cycles + 1)]) if of_time
              else simulate(V, psi0, x, t_total, cycles + 1))
    # Take the overall phase out: each frame turned so its largest point is real and positive
    peak = np.argmax(np.abs(frames), axis=1)
    rot = np.exp(-1j * np.angle(frames[np.arange(len(frames)), peak]))
    # 're': the wave itself; 'abs': its size |psi| (both halves of a split packet show, where
    # the real part loses the one a quarter turn out of phase)
    real = np.abs(frames) if shape == 'abs' else np.real(frames * rot[:, None])
    real -= real.mean(axis=1, keepdims=True)
    real /= np.max(np.abs(real))
    per = SR / hz
    n = int(cycles * per)
    t = np.arange(n) / per                 # in cycles
    c = np.floor(t).astype(int); ph = t - c
    grid = np.linspace(0, 1, real.shape[1], endpoint=False)
    a = np.array([np.interp(ph[i], grid, real[c[i]]) for i in range(n)])
    b = np.array([np.interp(ph[i], grid, real[min(c[i] + 1, len(real) - 1)]) for i in range(n)])
    y = a + (b - a) * ph                   # glide from one moment to the next within the cycle
    y = fade(y / np.max(np.abs(y)) * 0.95, SR)
    write_wav(os.path.join(OUT, f'psi-{name}.wav'), y)
    return y

x = np.linspace(-10, 10, 512, endpoint=False)
packet = lambda x0, s, k0=0: np.exp(-((x - x0) ** 2) / (4 * s * s) + 1j * k0 * x)
# A: a harmonic well, a squeezed packet set off to the side: it sloshes and breathes
psi_sound('harmonic', 0.5 * x ** 2, packet(-4, 0.4), x, 3 * 2 * np.pi)
# B: a double well, the packet in the left well: it tunnels to the right one and back, twice
# in the 1.2 s. Tunnelling is slow beside the packet's own wobble, so instead of stepping it the
# state is the sum of the well's two lowest states, whose beat is the tunnelling (frames exact)
# Its own grid, the wells half a cycle apart: split across both, the packet sounds an octave up
x2 = np.linspace(-3.6, 3.6, 512, endpoint=False)
def double_well(a=0.3, b=1.8, back_and_forth=2):
    x = x2
    N = len(x); dx = x[1] - x[0]
    V = a * (x ** 2 - b * b) ** 2
    H = np.diag(V + 1 / dx ** 2) + np.diag(-0.5 / dx ** 2 * np.ones(N - 1), 1) + np.diag(-0.5 / dx ** 2 * np.ones(N - 1), -1)
    E, phi = np.linalg.eigh(H)
    left = (phi[:, 0] + phi[:, 1]) * (1 if (phi[:, 0] + phi[:, 1])[N // 4] > 0 else -1)
    c0, c1 = phi[:, 0] @ left, phi[:, 1] @ left
    period = 2 * np.pi / (E[1] - E[0])
    return lambda t: c0 * phi[:, 0] * np.exp(-1j * E[0] * t) + c1 * phi[:, 1] * np.exp(-1j * E[1] * t), back_and_forth * period
psi_double, T_double = double_well()
psi_sound('double', None, None, x2, T_double, of_time=psi_double, shape='abs')
# C: a box with a thin barrier in the middle, the packet thrown at it: it splits and ripples
V3 = np.where(np.abs(x) < 0.25, 9.0, 0.0) + np.where(np.abs(x) > 9, 400.0, 0.0)
psi_sound('barrier', V3, packet(-5, 0.7, 4.0), x, 7)
# psi END

# chirp START
def chirp(name, f0, f1, secs, ring_ms, sr=44100):
    tc = secs
    t = np.arange(int(secs * sr)) / sr
    f = f0 * (1 - t / tc) ** (-3 / 8)
    f = np.minimum(f, f1)
    amp = (f / f1) ** (2 / 3)
    ph = 2 * np.pi * np.cumsum(f) / sr
    ins = amp * np.sin(ph)
    rn = int(ring_ms / 1000 * sr * 5)
    tr = np.arange(rn) / sr
    ring = np.exp(-tr / (ring_ms / 1000)) * np.sin(ph[-1] + 2 * np.pi * f1 * tr)
    y = np.concatenate([ins, ring])
    y = np.tanh(1.5 * y) / np.tanh(1.5)    # a little saturation, as the kit's kicks have
    y = fade(y / np.max(np.abs(y)) * 0.89, sr, 2)
    write_wav(os.path.join(OUT, f'chirp-{name}.wav'), y, sr)
    return y, sr

chirp('bloop', 55, 320, 0.12, 60)       # A: a short rising kick, "bloop"
chirp('swoop', 28, 180, 0.5, 120)       # B: a long sub swoop into a boom
chirp('zap', 300, 2600, 0.16, 25)       # C: a high zap, a bird or a laser
# chirp END

def b64(path):
    import base64
    with wave.open(path) as w:
        return {'data': base64.b64encode(w.readframes(w.getnframes())).decode(), 'sampleRate': w.getframerate()}

json.dump({f[:-4]: b64(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT)) if f.endswith('.wav')},
          open(os.path.join(OUT, 'sources.json'), 'w'))
print(sorted(os.listdir(OUT)))
