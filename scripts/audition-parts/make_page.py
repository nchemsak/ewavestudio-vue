# Item 63's audition, the page: every clip as an MP3 with its waveform and a picture of its
# pattern (A faint, B over it), and the page.
# python3 make_page.py OUT_DIR PAGE_DIR (OUT_DIR: variants.ts's clips.json and proj/, render.cjs's
# wav/; PAGE_DIR gets index.html and audio/). The clips are as loud as the app plays them.
import json, math, os, struct, subprocess, sys, wave
import numpy as np

OUT, PAGE = sys.argv[1:3]
os.makedirs(os.path.join(PAGE, 'audio'), exist_ok=True)
clips_in = json.load(open(os.path.join(OUT, 'clips.json')))

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

def midi(hz): return 69 + 12 * math.log2(hz / 440)
NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
def note(hz): m = round(midi(hz)); return f'{NAMES[m % 12]}{m // 12 - 1}'

def track(slot, machine):
    for t in slot['tracks']:
        if t['machine'] == machine: return t
    return None

# A pattern's picture: 16 columns; the Synth's and Bass's notes by pitch (A's faint behind B's), the
# Drums' four rows. viewBox 160 × 40
def roll(a, b, mark=False):
    pts = [midi(t['pitches'][i]) for t in (a, b) if t for i, on in enumerate(t['steps']) if on]
    if not pts: return ''
    lo, hi = min(pts) - 1, max(pts) + 1
    hi = max(hi, lo + 12)
    y = lambda hz: 36 - (midi(hz) - lo) / (hi - lo) * 32
    out = []
    for t, fill, h in ((a, '#5a4a96', 3), (b, 'var(--wave)', 3.4)):
        if not t: continue
        for i, on in enumerate(t['steps']):
            if not on: continue
            x = i * 10 + 1
            rat = (t.get('ratchets') or [1] * 16)[i] > 1
            new = mark and t is b and not (a['steps'][i] and abs(midi(a['pitches'][i]) - midi(t['pitches'][i])) < 0.01 and (a.get('ratchets') or [1] * 16)[i] == (t.get('ratchets') or [1] * 16)[i])
            if new: fill = 'var(--play)'
            elif t is b: fill = 'var(--wave)'
            out.append(f'<rect x="{x}" y="{y(t["pitches"][i]) - h / 2:.1f}" width="8" height="{h}" rx="1" fill="{fill}"/>')
            if rat and t is b: out.append(f'<rect x="{x}" y="{y(t["pitches"][i]) + 2.6:.1f}" width="8" height="1.2" fill="{fill}"/>')
    return ''.join(out)

def drums(a, b, mark=False):
    out = []
    for r in range(4):
        for i in range(16):
            x, yy = i * 10 + 2, r * 10 + 2
            on_a = a and a['rows'][r]['steps'][i]
            on_b = b and b['rows'][r]['steps'][i]
            if on_b: out.append(f'<rect x="{x}" y="{yy}" width="6" height="6" rx="1.5" fill="{'var(--play)' if mark and not on_a else 'var(--wave)'}" opacity="{0.45 + 0.55 * b["rows"][r]["velocities"][i]:.2f}"/>')
            elif on_a: out.append(f'<rect x="{x + .5}" y="{yy + .5}" width="5" height="5" rx="1.5" fill="none" stroke="{'var(--play)' if mark else '#6a5aa6'}" stroke-width="1"/>')
            else: out.append(f'<rect x="{x + 2.5}" y="{yy + 2.5}" width="1" height="1" fill="#3a2a6b"/>')
    return ''.join(out)

def picture(kind, a, b, label, mark=False):
    beats = ''.join(f'<line x1="{k * 40}" x2="{k * 40}" y1="0" y2="40" stroke="#3a2a6b" stroke-width=".6"/>' for k in range(1, 4))
    body = drums(a, b, mark) if kind == 'drums' else roll(a, b, mark)
    return f'<svg class="pic" viewBox="0 0 160 40" preserveAspectRatio="none" role="img" aria-label="{label}">{beats}{body}</svg>'

def notes_text(t):
    return ' '.join(note(t['pitches'][i]) if on else '·' for i, on in enumerate(t['steps']))

clips = {}
for c in clips_in:
    name = c['id']
    x, sr = read(os.path.join(OUT, 'wav', name + '.wav'))
    w = os.path.join(PAGE, name + '.wav')
    with wave.open(w, 'wb') as f:
        f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(sr)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-b:a', '192k', os.path.join(PAGE, 'audio', name + '.mp3')], check=True)
    os.remove(w)
    amp = np.max(np.abs(x), axis=1)
    p = np.array([s.max() for s in np.array_split(amp, 160)])
    slots = json.load(open(os.path.join(OUT, 'proj', name + '.json')))['data']['patterns']['slots']
    pics = {}
    for kind, machine in (('synth', 'rhythm'), ('bass', 'bass'), ('drums', 'drums')):
        a, b = track(slots[0], machine), track(slots[1], machine)
        if a or b: pics[kind] = picture(kind, a, b, f'{kind}: A faint, B over it', c['group'] == 'evolve')
    syn = track(slots[1], 'rhythm')
    # A variation that comes out as today's B (Turned over on a pattern of one note)
    same = False
    if c['group'] in ('synth', 'bass', 'drums'):
        today = json.load(open(os.path.join(OUT, 'proj', c['base'] + '-today.json')))['data']['patterns']['slots'][1]
        m = {'synth': 'rhythm', 'bass': 'bass', 'drums': 'drums'}[c['group']]
        same = json.dumps(track(today, m)) == json.dumps(track(slots[1], m))
    clips[name] = {'same': same, 'title': c['title'], 'group': c['group'], 'base': c['base'], 'note': c['note'], 'secs': round(len(x) / sr, 1),
                   'peaks': [round(float(v), 2) for v in p / 0.9], 'pics': pics,
                   'notes': notes_text(syn) if syn else '', 'a': notes_text(track(slots[0], 'rhythm')) if track(slots[0], 'rhythm') else ''}

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
open(os.path.join(PAGE, 'index.html'), 'w').write(tpl.replace('/*CLIPS*/', json.dumps(clips, ensure_ascii=False)))
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(PAGE, 'audio', c + '.mp3')) for c in clips) // 1024, 'kB')
