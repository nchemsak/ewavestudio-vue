# Item 36's audition, part 3: the effects the app doesn't have yet, worked on the app's renders,
# and every clip as an MP3 for the page. python3 make_audition.py SOURCES_DIR APP_DIR OUT_DIR
# (APP_DIR: render_app.cjs's files, with mix.zip unpacked into APP_DIR/mix/)
import json, os, struct, subprocess, sys, wave
import numpy as np

SRC, APP, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(36)

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

rms = lambda x: float(np.sqrt(np.mean(x ** 2)))
clips = []
def save(name, x, sr, like=None, title='', note=''):
    if like is not None: x = x * (rms(like) / max(rms(x), 1e-9))   # as loud as its reference
    peak = np.max(np.abs(x))
    if peak > 0.95: x = x * 0.95 / peak
    wav = os.path.join(OUT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(wav)
    clips.append({'file': name + '.mp3', 'title': title, 'note': note, 'secs': round(len(x) / sr, 1)})

# Spiral START: a frequency shifter (the whole signal turned by f Hz) on a delayed copy, mixed
# with the sound: the comb's notches slide by f each second and come round again, forever
def analytic(x):
    N = len(x); X = np.fft.fft(x); h = np.zeros(N); h[0] = 1; h[1:(N + 1) // 2] = 2
    if N % 2 == 0: h[N // 2] = 1
    return np.fft.ifft(X * h)
def spiral(x, sr, shift_hz, delay_ms, feedback, passes):
    t = np.arange(len(x)) / sr; d = int(sr * delay_ms / 1000)
    out = np.zeros_like(x)
    for c in range(x.shape[1]):
        acc = x[:, c].copy(); term = x[:, c]
        for k in range(passes):   # each pass one more round of the feedback loop
            term = (feedback if k else 1.0) * np.real(analytic(np.roll(term, d)) * np.exp(2j * np.pi * shift_hz * t))
            acc = acc + term
        out[:, c] = acc
    return out
mix, sr = read(os.path.join(APP, 'mix', 'mix.wav'))
save('spiral-ref', mix, sr, title='Reference: the pattern, dry', note='Synth (Keys, Tresillo), Bass (Acid, Walk), Drums (Kit, Backbeat)')
save('spiral-a', spiral(mix, sr, +0.25, 2.0, 0.0, 1), sr, mix, 'A · Phaser, rising',
     'Notches 500 Hz apart sliding up 0.25 Hz, no feedback: a smooth phaser that never turns round')
save('spiral-b', spiral(mix, sr, -0.15, 3.0, 0.6, 4), sr, mix, 'B · Flanger, falling',
     'Notches 330 Hz apart with feedback 60 %: a resonant, metallic sweep falling forever')
save('spiral-c', spiral(mix, sr, +0.08, 8.0, 0.4, 3), sr, mix, 'C · Slow and wide, rising',
     'Notches 125 Hz apart, a slow 0.08 Hz climb: more a slow swirl than a sweep')
# Spiral END

# Wave ↔ particle START: Drift's sound let through in grains (each channel its own, seeded), so
# the held chord breaks into particles; at halfway the whole sound and the grains together
def grains(n, sr, length_ms, per_sec, shape):
    g = np.zeros(n); L = int(sr * length_ms / 1000)
    if shape == 'drop':
        w = np.exp(-np.arange(L) / (L / 5)); w[:int(sr * 0.003)] *= np.linspace(0, 1, int(sr * 0.003))
    else:
        w = np.hanning(L)
    t = 0.0
    while True:
        t += rng.exponential(1 / per_sec)
        i = int(t * sr)
        if i + L >= n: break
        g[i:i + L] += w
    return np.minimum(g, 1)
def particle(x, sr, amount, length_ms, per_sec, shape='soft'):
    out = np.zeros_like(x)
    for c in range(x.shape[1]):
        out[:, c] = x[:, c] * ((1 - amount) + amount * grains(len(x), sr, length_ms, per_sec, shape))
    return out
drift, sr = read(os.path.join(APP, 'drift.wav'))
save('particle-ref', drift, sr, title='Reference: Drift as a wave', note='Strings, the Rise progression (Am C Em G), 4 bars')
save('particle-a', particle(drift, sr, 0.6, 40, 30), sr, drift, 'A · Halfway, fine grains',
     'The chord still there, shimmering: 40 ms grains, 30 a second, at 60 %')
save('particle-b', particle(drift, sr, 1.0, 20, 14), sr, drift, 'B · Particle, dust',
     'All grains: 20 ms specks, 14 a second on each side')
save('particle-c', particle(drift, sr, 1.0, 90, 6, 'drop'), sr, drift, 'C · Particle, drops',
     'All grains, each struck and dying away like a drop: 90 ms, 6 a second on each side')
# Wave ↔ particle END

# Collider START: one machine multiplied by another (ring modulation), heard only where both
# sound, added to the mix
def stem(name): return read(os.path.join(APP, 'mix', name + '.wav'))[0]
synth, bass, drums = stem('synth'), stem('bass'), stem('drums')
def collide(a, b, level=0.45):
    ring = a * b
    return mix + ring * (level * rms(mix) / max(rms(ring), 1e-9))
save('collider-a', collide(synth, bass), sr, mix, 'A · Synth × Bass', 'Where a Synth note meets a bass note, their sum and difference tones ring out')
save('collider-b', collide(synth, drums), sr, mix, 'B · Synth × Drums', 'The Synth chopped and smeared by every drum hit')
save('collider-c', collide(bass, drums), sr, mix, 'C · Bass × Drums', 'The bass turned to grit where the drums hit it')
# Collider END

# psi and chirp: the source waves, and the app's renders of them
for n, title, note in [
    ('psi-harmonic', 'A · Harmonic well', 'A squeezed packet sloshing in a bowl: it breathes about 5 times a second'),
    ('psi-double', 'B · Double well', 'The packet tunnelling to the other well and back, twice: an octave up while it is split across both'),
    ('psi-barrier', 'C · Barrier', 'The packet thrown at a thin wall: it splits, ripples and bounces round its box'),
]:
    x, s = read(os.path.join(SRC, n + '.wav'))
    save(n + '-note', np.repeat(x, 2, axis=1), s, title=title, note=note + ' · one 1.2 s note on A3, the wave itself')
    y, s2 = read(os.path.join(APP, n + '.wav'))
    save(n + '-pattern', y, s2, title=title + ', in Tresillo', note='The app playing it as its Sample wave (Length 45 %), 2 bars')
for n, title, note in [
    ('chirp-bloop', 'A · Bloop', 'A short rise from 55 to 320 Hz into a 60 ms ring: here as the kick'),
    ('chirp-swoop', 'B · Swoop', 'Half a second from 28 to 180 Hz, rising ever faster into a boom: here once a bar, into the downbeat'),
    ('chirp-zap', 'C · Zap', 'A high chirp from 300 Hz to 2.6 kHz, a bird or a laser: here on two off-beats'),
]:
    x, s = read(os.path.join(SRC, n + '.wav'))
    save(n + '-hit', np.repeat(x, 2, axis=1), s, title=title, note=note.split(':')[0] + ' · the hit alone')
    y, s2 = read(os.path.join(APP, n + '.wav'))
    save(n + '-beat', y, s2, title=title + ', in a beat', note='The Drums machine with it kept as a drum: ' + note.split(': ')[1] + ', 2 bars')

json.dump(clips, open(os.path.join(OUT, 'clips.json'), 'w'), indent=1)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, c['file'])) for c in clips) // 1024, 'kB')
