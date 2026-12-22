# Item 79's audition, the clip list: python3 clips.py DIR (DIR/clips.json and DIR/clip/<id>.json,
# each clip's project). From the songs roll.cjs made (DIR/now, DIR/drop, DIR/gap: the drop's five,
# as rolled today, with the drop and with the gap; DIR/songs: the others) and the cymbals
# (render_sizzles.mjs: DIR/cym/cymbals.json). Each clip: { id, proj, play: 'chain' | 'pattern',
# bars, aud (the switch, set before its export), trim: [first bar, bars] (the WAV cut to them, a
# chain's song cut after them), tempo }.
import json, os, sys, wave
import numpy as np
from scipy.signal import lfilter
D = sys.argv[1]
os.makedirs(f'{D}/clip', exist_ok=True)
cym = json.load(open(f'{D}/cym/cymbals.json'))
load = lambda p: json.load(open(f'{D}/{p}'))
clips = []
def add(id, proj, play, bars=None, aud=None, trim=None):
    proj['projectId'] = 'audition-79-' + id
    json.dump(proj, open(f'{D}/clip/{id}.json', 'w'))
    clips.append({'id': id, 'proj': f'clip/{id}.json', 'play': play, 'bars': bars, 'aud': aud or {}, 'trim': trim,
                  'tempo': proj['data']['transport']['tempo']})

# The cymbals' loudness at the hit (400 ms, K-weighted), the Sizzles' level set to the China's
def kw(x, sr):
    import math
    K = math.tan(math.pi * 1681.974450955533 / sr); Vh = 10 ** (4 / 20); Vb = Vh ** 0.4996667741545416; Q = 1 / math.sqrt(2)
    a0 = 1 + K / Q + K * K
    y = lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x)
    K = math.tan(math.pi * 38.13547087602444 / sr); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K
    return lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], y)
def hitLoud(id):
    w = wave.open(f'{D}/cym/{id}.wav'); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    y = kw(x, sr)[: int(0.4 * sr)]
    return 10 * np.log10(np.mean(y ** 2))
L = {k: hitLoud(k) for k in cym}
level = {k: round(0.8 * 10 ** ((L['china'] - L[k]) / 20), 3) for k in cym}
print('cymbal levels', level, {k: round(v, 1) for k, v in L.items()})

# The drop: 2 bars before it to 4 bars from it, the song cut after them
def dropBar(p):
    pt = p['data']['patterns']; bar = 0
    for s, r in zip(pt['chain'], pt['chainRepeats']):
        if s is None: continue
        if s == 5: return bar
        bar += r
def cut(p, until):  # a cell's repeats stay 1, 2, 4 or 8 (the app reads anything else as 1)
    pt = p['data']['patterns']; bar = 0
    for i, (s, r) in enumerate(zip(pt['chain'], pt['chainRepeats'])):
        if s is None: continue
        if bar >= until: pt['chain'][i] = None; pt['chainRepeats'][i] = 1
        else: pt['chainRepeats'][i] = max(k for k in (1, 2, 4, 8) if k <= min(r, until - bar)); bar += pt['chainRepeats'][i]
    return p
DROP_SONGS = ['techno-driving', 'trance-uplifting', 'dnb-neuro@2', 'trap-trap@3', 'game-final@1']
for song in DROP_SONGS:
    at = dropBar(load(f'drop/proj/{song}.json'))
    trim = [at - 2, 6]
    add(f'drop-{song}-now', cut(load(f'now/proj/{song}.json'), at + 4), 'chain', trim=trim)
    for kind, src, c in (('a', 'drop', 'china'), ('b', 'drop', 'sizzle1'), ('b2', 'drop', 'sizzle2'), ('c', 'gap', 'china')):
        add(f'drop-{song}-{kind}', cut(load(f'{src}/proj/{song}.json'), at + 4), 'chain',
            aud={'cymbal': cym[c], 'cymbalLevel': level[c], 'dropBars': [at]}, trim=trim)

# Chop: pattern A, 8 bars, Chop on (Depth 100 %, no fill), Off and each Cut
def pattern(p):
    pt = p['data']['patterns']; pt['chainOn'] = False; pt['current'] = 0
    return p
for song, src in (('synthwave-outrun', 'songs'), ('techno-driving', 'now'), ('trap-trap@3', 'now')):
    for cut_ in ('off', 'scatter', 'skip', 'dropout', 'spread'):
        p = pattern(load(f'{src}/proj/{song}.json'))
        p['data']['chop'] = {'enabled': cut_ != 'off', 'cut': 'scatter', 'fill': 'off', 'every': 4, 'depth': 1}
        add(f'chop-{song}-{cut_}', p, 'pattern', bars=8, aud={'cut': cut_} if cut_ in ('skip', 'dropout', 'spread') else {})

# Snap: the snare alone on 2 and 4 (the second softer), 2 bars at 100 BPM; then 4 bars of three songs
SNAPS = [('off', None), ('now', None), ('fixed', {'snap': 'fixed', 'snapFixedDb': -3}), ('matched', {'snap': 'matched'}), ('half', {'snap': 'half'})]
for snd in ('snare', 'crack', 'clap'):
    for k, aud in SNAPS:
        p = load('songs/fresh.json'); d = p['data']
        d['transport']['tempo'] = 100
        row = lambda on: {'steps': [i in on for i in range(16)], 'velocities': [0.6 if i == 12 else 1 for i in range(16)]}
        rows = [row([]), row([4, 12]), row([]), row([])]
        d['drums']['lane']['rows'] = rows
        for t in d['patterns']['slots'][0]['tracks']:
            if t['machine'] == 'drums': t['rows'] = rows
        d['drums']['slots'][1] = {**d['drums']['slots'][1], 'sound': f'kit:{snd}', 'tune': 0, 'decay': 1, 'level': 0.9, 'snap': k != 'off'}
        add(f'snap-alone-{snd}-{k}', pattern(p), 'pattern', bars=2, aud=aud)
for song in ('pop-synthpop', 'dnb-liquid', 'house-deep'):
    for k, aud in SNAPS:
        p = pattern(load(f'songs/proj/{song}.json'))
        p['data']['drums']['slots'][1]['snap'] = k != 'off'
        add(f'snap-{song}-{k}', p, 'pattern', bars=4, aud=aud)
json.dump(clips, open(f'{D}/clips.json', 'w'), indent=1)
print(len(clips), 'clips')
