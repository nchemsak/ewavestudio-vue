# mix.py AMB SONGS OUT: each sound by itself, and under a song as loud as the app's Level at 50 % (16 dB under it), as MP3s;
# and Reverse, twice and once a bar
import sys, json, subprocess, os, struct
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from sounds import write, lufs, SR
A, W, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True)
def read(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(r, '<f4').reshape(-1, 2).astype(float)
def out(name, x, to=-18):
    k = int(.03 * SR); e = int(1.2 * SR); x = x.copy(); x[:k] *= np.linspace(0, 1, k)[:, None]; x[-e:] *= (np.linspace(1, 0, e) ** 1.5)[:, None]
    p = f'{O}/{name}.wav'; write(p, x * min(1, .9 / np.abs(x).max())); g = 10 ** ((to - lufs(p)) / 20) * min(1, .9 / np.abs(x).max()); g = min(g, .95 / np.abs(x).max()); write(p, x * g)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-b:a', '112k', f'{O}/{name}.mp3'], check=True); l = lufs(p); os.remove(p); print(name, f'{len(x) / SR:.1f} s {l:.1f} LUFS', os.path.getsize(f'{O}/{name}.mp3') // 1024, 'kB'); return g
for name, song, bar in [('cafe', 'lofi', 8), ('city', 'night', 12), ('train', 'trip', 12), ('wolves', 'haunted', 8), ('coyotes', 'float', 8), ('campfire', 'float', 16), ('stream', 'garden', 16), ('birds', 'dream', 8), ('storm', 'witch', 8)]:
    a = read(f'{A}/{name}.wav'); d = json.load(open(f'{W}/{song}.json'))['data']; B = 240 / d['transport']['tempo']; s = read(f'{W}/{song}.wav')
    n = int(round(22 / B)) or 1; x = s[int(bar * B * SR):int((bar + n) * B * SR + 1.2 * SR)]; y = np.tile(a, (4, 1))[:len(x)]
    write('/tmp/_m.wav', x); l = lufs('/tmp/_m.wav'); os.remove('/tmp/_m.wav'); out(name, a, -23); out(name + '-song', x + y * 10 ** ((l - 16 + 23) / 20)); print('   ', song, d['transport']['tempo'], f'{l:.1f}')
