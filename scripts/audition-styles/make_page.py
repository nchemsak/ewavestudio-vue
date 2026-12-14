# Item 64's audition, the page: every clip as an MP3 (the song's first bars and a little of its
# tail, faded, evened out), its waveform and what played; and the Style's mockups.
# python3 make_page.py OUT_DIR PAGE_DIR [MOCK_DIR] (OUT_DIR: flavours.json, proj/ (the whole songs), cut/
# (cut.py's clips.json, render.cjs's wav/); PAGE_DIR gets index.html, audio/ and mock/).
# The clips are as loud as the app plays them.
import json, os, shutil, struct, subprocess, sys, wave
import numpy as np

OUT, PAGE = sys.argv[1:3]
for d in ('audio',): os.makedirs(os.path.join(PAGE, d), exist_ok=True)
flavours = json.load(open(os.path.join(OUT, 'flavours.json')))
cut = {c['id']: c for c in json.load(open(os.path.join(OUT, 'cut', 'clips.json')))}

ABOUT = {
    'ambient': 'Slow (60–100 BPM), soft sounds ringing into long reverbs and echoes, held chords; drums only in Pulse.',
    'synthwave': '85–118 BPM: saw and pulse waves, arpeggios, octave bass, a big snare on 2 and 4, strings. Mostly minor.',
    'house': '120–126 BPM, a little swing, four on the floor, claps and open hats; organ stabs, bass between the kicks.',
    'techno': '122–140 BPM, four on the floor, a rolling or off-beat bass, metallic stabs and long echoes; little harmony.',
    'trance': '126–146 BPM: wide saw arpeggios in sixteenths, a bass rolling between the kicks, long builds.',
    'dnb': '160–176 BPM: broken beats (two-step and chopped breaks), deep sub bass, pads or growls over them.',
    'idm': 'IDM and glitch, 88–156 BPM: odd groupings, rolls and stutters, crushed blips, bells on tape.',
    'pop': 'Synth-pop and hyperpop, 112–166 BPM: hooks, octave bass, snare on 2 and 4; hyperpop pitched up and fast.',
    'trap': 'Trap and witch house: half-time drums (the clap on beat 3), long sliding 808s, hat rolls; witch house slow and murky.',
    'lofi': 'Lo-fi hip-hop and trip hop, 72–96 BPM: lazy swing, worn tape and vinyl, soft keys, a heavy, slow beat.',
    'game': 'Video game music written fresh: chip arpeggios, a hero\'s tune, a boss fight. No real game\'s tune or name.',
}
SCALE = {'major': 'major', 'naturalMinor': 'minor', 'dorian': 'dorian', 'lydian': 'lydian', 'mixolydian': 'mixolydian', 'pentMajor': 'pentatonic major', 'pentMinor': 'pentatonic minor', 'none': 'no scale'}
PEDAL = {'reverb': 'reverb', 'delay': 'delay', 'drive': 'drive', 'tape': 'lo-fi'}

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

def plays(slots, machine):
    for s in slots:
        for t in s['tracks']:
            if t['machine'] != machine: continue
            if machine == 'drums':
                if any(any(r['steps']) for r in t['rows']): return True
            elif machine == 'drift':
                if any(any(b) for b in t.get('chords', [])): return True
            elif any(t['steps']): return True
    return False

styles = []
for f in flavours:
    c = cut[f['id']]
    proj = json.load(open(os.path.join(OUT, 'proj', f['id'] + '.json')))
    d = proj['data']
    x, sr = read(os.path.join(OUT, 'cut', 'wav', f['id'] + '.wav'))
    # At most 16 bars (a fast song's 24 reach its breakdown, which is today's Song dice)
    bars = min(c['bars'], 16)
    secs = c['secs'] * bars / c['bars']
    end = min(len(x), int((secs + 2.5) * sr))
    x = x[:end].copy()
    # Evened out for listening: toward −18 dBFS RMS, the peaks under −1 dBFS
    body = x[:int(secs * sr)].mean(axis=1)
    rms_db = 20 * np.log10(max(1e-9, np.sqrt(np.mean(body ** 2))))
    peak_db = 20 * np.log10(max(1e-9, np.abs(x).max()))
    gain_db = min(-18 - rms_db, -1 - peak_db)
    x *= 10 ** (gain_db / 20)
    fade = int(2 * sr)
    x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
    w = os.path.join(PAGE, f['id'] + '.wav')
    with wave.open(w, 'wb') as fh:
        fh.setnchannels(x.shape[1]); fh.setsampwidth(2); fh.setframerate(sr)
        fh.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-b:a', '192k', os.path.join(PAGE, 'audio', f['id'] + '.mp3')], check=True)
    os.remove(w)
    amp = np.max(np.abs(x), axis=1)
    peaks = np.array([s.max() for s in np.array_split(amp, 140)])
    slots = d['patterns']['slots']
    # Drift plays from its own bars when it doesn't follow the patterns
    drift_on = any(any(b) for b in d['drift'].get('chords', [])) or plays(slots, 'drift')
    clip = {
        'id': f['id'], 'name': f['name'], 'description': f['description'], 'styleName': f['styleName'],
        'tempo': d['transport']['tempo'], 'swing': round(100 * d['transport']['swing']),
        'key': f"{d['melody']['keyRoot']} {SCALE.get(d['melody']['keyScale'], d['melody']['keyScale'])}",
        'machines': [['Synth', plays(slots, 'rhythm')], ['Bass', plays(slots, 'bass')], ['Drums', plays(slots, 'drums')], ['Drift', drift_on]],
        'pedals': [PEDAL[k] for k in ('reverb', 'delay', 'drive', 'tape') if d['fx'].get(k, {}).get('enabled')],
        'bars': bars, 'secs': round(len(x) / sr, 1), 'level': round(rms_db, 1), 'peaks': [round(float(v), 2) for v in peaks / max(0.9, peaks.max())],
    }
    if not styles or styles[-1]['id'] != f['style']:
        styles.append({'id': f['style'], 'name': f['styleName'], 'about': ABOUT[f['style']], 'clips': []})
    styles[-1]['clips'].append(clip)

# The Style's mockups (photographed by mockshots.cjs into MOCK_DIR, if given): WebP for the page
MOCK = sys.argv[3] if len(sys.argv) > 3 else None
mock = []
if MOCK:
    from PIL import Image
    os.makedirs(os.path.join(PAGE, 'mock'), exist_ok=True)
    NOTES = {
        'A': ('A stepper beside Roll a song', 'Style over ◂ name ▸ between Roll a song and Play, as the app\'s other steppers. Play gets narrower: from 1200 to 1500 px its word goes (the ▶ stays), and on a phone-sized window too.'),
        'B': ('A list tab on the Roll a song key', 'The key names the style under its words; the ▾ cap beside it opens the list. Takes the least room; no arrows, so a style is two clicks away.'),
        'C': ('In the display, beside the key', 'Style ◂ name ▸ in the transport\'s display, as a setting of the song beside its key. Nothing else moves. The Simple view has no display: there it is as A.'),
    }
    for v in 'ABC':
        shots = []
        for name, label in (('1600', '1600 px'), ('1280', '1280 px'), ('1024', '1024 px'), ('820', '820 px'), ('390', '390 px'), ('simple', 'Simple view, a tablet (1180 px)'), ('1600-list', 'The list open')):
            src = os.path.join(MOCK, f'{v}-{name}.png')
            if not os.path.exists(src): continue
            im = Image.open(src).convert('RGB')
            if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
            im.save(os.path.join(PAGE, 'mock', f'{v}-{name}.webp'), 'WEBP', quality=82)
            shots.append({'src': f'mock/{v}-{name}.webp', 'label': label, 'w': im.width, 'h': im.height})
        mock.append({'id': v, 'title': NOTES[v][0], 'note': NOTES[v][1], 'shots': shots})

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
open(os.path.join(PAGE, 'index.html'), 'w').write(tpl.replace('/*DATA*/', json.dumps({'styles': styles, 'mock': mock}, ensure_ascii=False)))
print(sum(len(s['clips']) for s in styles), 'clips', sum(os.path.getsize(os.path.join(PAGE, 'audio', c['id'] + '.mp3')) for s in styles for c in s['clips']) // 1024, 'kB')
