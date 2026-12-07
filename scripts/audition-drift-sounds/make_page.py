# Item 41's audition, part 2: every clip as an MP3 with its waveform, and the page.
# node -e "process.stdout.write(JSON.stringify(require('./candidates.cjs')))" > CANDIDATES_JSON
# python3 make_page.py RAW_DIR OUT_DIR CANDIDATES_JSON (RAW_DIR: render.cjs's WAVs; OUT_DIR gets
# index.html and audio/). The clips are as loud as the app plays them: a preset's loudness is
# part of it.
import json, os, struct, subprocess, sys, wave
import numpy as np

RAW, OUT, CAND = sys.argv[1:4]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

clips = {}
def save(name, title):
    x, sr = read(os.path.join(RAW, name + '.wav'))
    wav = os.path.join(OUT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '192k', os.path.join(OUT, 'audio', name + '.mp3')], check=True)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 160)])
    clips[name + '.mp3'] = {'title': title, 'secs': round(len(x) / sr, 1), 'peaks': [round(float(v), 2) for v in p / 0.9]}

sounds = json.load(open(CAND))
for s in sounds:
    for k, v in s['versions'].items():
        save(f"{s['id']}-{k}", f"{s['name']} {v['title']}")
        del v['sound']

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(sounds, ensure_ascii=False)).replace('/*SPLIT*/', '8')
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
