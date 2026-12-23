# Item 82's audition, the ambient sounds (made of noise and tones, no recordings: rain, wind, waves,
# crickets, thunder), each under a song as an instrument of the song would be: up in the quiet
# parts, down where the beat plays. python3 ambience.py DIR → DIR/wav/amb-<sound>~<ID>.wav from
# DIR/wav/amb~<ID>.wav, 10 LU under the song at its loudest.
import json, os, re, struct, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
D = sys.argv[1]
SR = 44100
rng = np.random.default_rng(82)
def band(x, lo, hi, order=2):
    if lo and hi: s = butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    elif lo: s = butter(order, lo, 'highpass', fs=SR, output='sos')
    else: s = butter(order, hi, 'lowpass', fs=SR, output='sos')
    return sosfilt(s, x, axis=0)
def noise(n): return rng.standard_normal((n, 2))
def smooth(n, hz, lo=0.0, hi=1.0):
    """A random line wandering at about `hz`, from lo to hi"""
    k = max(4, int(n / SR * hz) + 3)
    y = np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.random(k))
    w = int(SR / hz / 2) | 1
    y = np.convolve(np.pad(y, w // 2, mode='edge'), np.hanning(w) / np.hanning(w).sum(), mode='valid')[:n]
    y = (y - y.min()) / (np.ptp(y) + 1e-9)
    return lo + (hi - lo) * y
def rain(n):
    hiss = band(noise(n), 900, 9000, 1) * smooth(n, 0.3, 0.75, 1)[:, None]
    # Drops: short filtered ticks, many a second, left and right
    drops = np.zeros((n, 2))
    for _ in range(int(n / SR * 45)):
        at = rng.integers(0, n - 2000); f = rng.uniform(1200, 5500); t = np.arange(1200) / SR
        d = np.sin(2 * np.pi * f * t) * np.exp(-t / rng.uniform(0.0015, 0.006)) * rng.uniform(0.2, 1) ** 2
        pan = rng.random(); drops[at:at + 1200] += d[:, None] * [np.sqrt(1 - pan), np.sqrt(pan)]
    return hiss * 0.35 + drops * 1.1
def wind(n):
    out = np.zeros((n, 2)); x = noise(n)
    for lo, hi in ((180, 420), (380, 800), (700, 1500)):  # gusts: bands rising and falling
        out += band(x, lo, hi, 2) * (smooth(n, 0.35, 0.05, 1) ** 2)[:, None]
    return out + band(noise(n), None, 160, 1) * 0.3 * smooth(n, 0.2, 0.4, 1)[:, None]
def waves(n):
    env = np.zeros(n); t = 0.0
    while t < n / SR:  # a wave: swelling, breaking, drawing back
        L = rng.uniform(6.5, 9); a = int(t * SR); k = np.arange(min(n - a, int(L * 1.4 * SR))) / SR
        up = L * 0.42; e = np.where(k < up, (k / up) ** 2.2, np.exp(-(k - up) / (L * 0.24)))
        env[a:a + len(k)] += e * rng.uniform(0.7, 1); t += L
    x = noise(n)
    return band(x, 250, 1600, 1) * env[:, None] + band(x, 2500, 9000, 1) * (env ** 2.5)[:, None] * 0.8 + band(noise(n), 60, 260, 1) * 0.25
def crickets(n):
    out = np.zeros((n, 2)); t = np.arange(n) / SR
    for f, rate, burst, pan, g in ((4300, 31, 1.35, 0.25, 1), (4750, 28, 1.7, 0.75, 0.8), (3950, 34, 2.3, 0.5, 0.5)):
        ph = rng.random()
        pulse = np.clip(np.sin(2 * np.pi * rate * t), 0, 1) ** 1.5
        chirp = ((t / burst + ph) % 1 < 0.42).astype(float)
        chirp = np.convolve(chirp, np.hanning(1323) / np.hanning(1323).sum(), mode='same')
        out += (np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 5 * t)) * pulse * chirp * g)[:, None] * [np.sqrt(1 - pan), np.sqrt(pan)]
    return out * 0.6 + band(noise(n), 200, 900, 1) * 0.12
def thunder(n, at):
    out = rain(n) * 0.5
    for s, g in at:  # a crack far away, then a long roll falling in pitch
        a = int(s * SR); L = min(n - a, int(6.5 * SR)); k = np.arange(L) / SR
        roll = band(rng.standard_normal((L, 2)), 28, 130, 2) * (np.clip(k / 0.12, 0, 1) * np.exp(-k / 1.9) * (0.45 + 0.55 * smooth(L, 3.2)))[:, None] * 7
        crack = band(rng.standard_normal((L, 2)), 120, 900, 1) * (np.exp(-k / 0.35) * np.clip(k / 0.02, 0, 1))[:, None] * 0.8
        out[a:a + L] += (roll + crack) * g
    return out

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    m = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + m], '<f4' if bits == 32 else '<i2').astype(float)
    return (x if bits == 32 else x / 32768).reshape(-1, ch), sr
def write(path, x, sr):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1])[0])

# Each sound's song, and how loud it is over the 16 bars, 4 at a time (1 full, 0 silent)
PLACES = {'rain': ('lofi-lofi@1', (1, 0.9, 0.35, 0.35)), 'waves': ('beach-reggae@1', (1, 0.4, 0.4, 0.8)),
          'crickets': ('synthwave-night@1', (1, 0.35, 0.25, 0.25)), 'wind': ('ambient-float@1', (1, 0.8, 0.5, 0.8)),
          'thunder': ('horror-haunted@1', (0.7, 0.6, 0.4, 0.6))}
CL = {c['id']: c for c in json.load(open(os.path.join(D, 'clips.json')))}
if __name__ == '__main__':
    for name, (song, levels) in PLACES.items():
        c = CL['amb~' + song]; x, sr = read(os.path.join(D, 'wav', f'amb~{song}.wav'))
        assert sr == SR, sr
        n = len(x); part = 16 * 60 / c['tempo']  # 4 bars, s
        a = thunder(n, ((1.2, 1), (part * 2 - 1.5, 0.8), (part * 3 + 2, 0.7))) if name == 'thunder' else globals()[name](n)
        t = np.arange(n) / SR
        k = np.array([0, 0.8, *[v for p in (1, 2, 3) for v in (p * part - 1.2, p * part + 1.2)], 4 * part - 0.5, 4 * part + 1.5])
        lv = [0, levels[0], levels[0], levels[1], levels[1], levels[2], levels[2], levels[3], levels[3], 0]
        env = np.interp(t, k, lv)
        tmp = os.path.join(D, 'wav', f'_{name}.wav'); a = a / np.max(np.abs(a)) * 0.7
        write(tmp, a, SR); song_l, amb_l = lufs(os.path.join(D, 'wav', f'amb~{song}.wav')), lufs(tmp); os.remove(tmp)
        g = 10 ** ((song_l - 10 - amb_l) / 20)
        write(os.path.join(D, 'wav', f'amb-{name}~{song}.wav'), x + a * env[:, None] * g, SR)
        print(name, song, f'song {song_l} LUFS, the sound alone at full {song_l - 10:.1f}, peak {np.max(np.abs(x + a * env[:, None] * g)):.2f}')
