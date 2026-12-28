# swaps.py ROLLED_DIR OUT_DIR: the page's second part: one passage of a rolled song, the same but for one thing
# (Drift's sound, or the weather), as OUT_DIR/p/<deck>~<version>.json and OUT_DIR/clips.json, for render.sh.
# LEVELS.json (from solve_swaps.py), if there: Drift's Level for each version, level with today's
import copy, json, os, re, sys
R, O = sys.argv[1:3]; os.makedirs(O + '/p', exist_ok=True)
src = open(os.path.dirname(os.path.abspath(__file__)) + '/../../src/lib/machines/driftPresets.ts').read()
NONE = ['circle', 4, 0]
def sound(i):
    m = re.search(r"\{ id: '" + i + r"',.*?sound: s\((.*?)\) \},?\n", src, re.S).group(1)
    a = re.match(r"([^\[N]*?),\s*(\[[^\]]*\]|NONE)(?:,\s*\{(.*)\})?$", m, re.S); n = [float(x) for x in a.group(1).split(',')]
    M = NONE if a.group(2) == 'NONE' else json.loads(a.group(2).replace("'", '"'))
    more = dict(re.findall(r"(\w+): '?([\w/.-]+)'?", a.group(3) or ''))
    v = dict(zip(('voices', 'drift', 'wave', 'spread', 'cutoff', 'attack', 'release'), n), motionShape=M[0], motionRate=M[1], motionDepth=M[2], pulseMode='off', pulseDepth=0.7,
             octave=0, voicing='close', particle=0, grain='fine', spinShape='spin', spinLength=2, body='swarm')
    for k, x in more.items(): v[k] = float(x) if re.match(r'^-?[\d.]+$', x) else x
    return {k: int(x) if isinstance(x, float) and x == int(x) else x for k, x in v.items()}
G = dict  # a guitar keeps its own filter
DECKS = {
    'garden': ('ambient-garden@1', [[0, 4], [1, 4]], {'now': None, 'haze': ('haze', G(cutoff=1300)), 'strings': ('strings', G(cutoff=1500))}),
    'dreampop': ('daydream-pop@1', [[0, 4], [1, 4], [2, 2]], {'now': None, 'shimmer': ('shimmer', {})}),
    'outrun': ('synthwave-outrun@2', [[1, 4], [2, 4], [3, 2]], {'now': None, 'strum': ('strum', {})}),
    'sunset': ('synthwave-sunset@1', [[0, 4], [1, 2], [2, 2]], {'now': None, 'haze': ('haze', G(cutoff=1700)), 'shimmer': ('shimmer', {})}),
    'synthpop': ('pop-synthpop@1', [[0, 4], [1, 4], [2, 2]], {'now': None, 'pump': ('pump', G(cutoff=2600)), 'glass': ('glass', {})}),
    'arpstorm': ('idm-arpstorm@1', [[1, 8], [2, 4]], {'now': None, 'strings': ('strings', G(cutoff=2000)), 'tide': ('tide', G(cutoff=1100))}),
    'drag': ('trap-drag@1', [[1, 2], [2, 2], [3, 2]], {'now': None, 'reverse': ('reverse', {}), 'tide': ('tide', G(cutoff=600))}),
    'final': ('game-final@2', [[2, 4], [3, 4], [4, 4]], {'now': None, 'strum': ('strum', {})}),
}
LV = json.load(open(O + '/LEVELS.json')) if os.path.exists(O + '/LEVELS.json') else {}
clips = []
def put(name, j, bars):
    json.dump(j, open(f'{O}/p/{name}.json', 'w')); clips.append({'id': name, 'proj': f'p/{name}.json', 'play': 'chain', 'stems': True})
def chain(d, cells):
    p = d['patterns']; p['chain'] = [c for c, _ in cells] + [None] * (16 - len(cells)); p['chainRepeats'] = [n for _, n in cells] + [1] * (16 - len(cells)); p['chainOn'] = True
    p['chainChop'] = [False] * 16; p['chainCrash'] = [False] * 16; d['chop']['enabled'] = False
for deck, (song, cells, versions) in DECKS.items():
    j = json.load(open(f'{R}/proj/{song}.json')); chain(j['data'], cells)
    for v, to in versions.items():
        k = copy.deepcopy(j); dr = k['data']['drift']; was = dr['level']
        if to:
            old = dr['sound']; new = {**sound(to[0]), **to[1]}
            if old.get('pulseMode', 'off') != 'off': new.update(pulseMode=old['pulseMode'], pulseDepth=old['pulseDepth'])
            dr['sound'] = new
        x = LV.get(f'{deck}~{v}')
        if x:
            dr['level'] = x
            for o in k['data']['patterns'].get('own') or []:
                m = ((o or {}).get('mix') or {}).get('drift')
                if m and 'level' in m: m['level'] = round(m['level'] * x / was, 3)
        put(f'{deck}~{v}', k, sum(n for _, n in cells))
# The weather: near and far, and breathing (turned up from a song's 30 %, so the two can be told apart under the band)
def weather(name, song, cells, sounds, versions):
    if not os.path.exists(f'{R}/proj/{song}.json'): return print('no', song)
    j = json.load(open(f'{R}/proj/{song}.json')); chain(j['data'], cells)
    for v, a in versions.items():
        k = copy.deepcopy(j); k['data']['patterns']['ambience'] = [list(sounds)] * 6; k['data']['ambience'] = {'level': 0.9, 'even': True, **a}; put(f'{name}~{v}', k, 0)
weather('rain', 'lofi-lofi@1', [[0, 4], [1, 4]], ['rain'], {'now': {}, 'far': {'distance': 0.75}})
weather('waves', 'synthwave-sunset@2', [[0, 4], [1, 4]], ['waves'], {'now': {}, 'swell': {'distance': 0.3, 'breathe': -0.7}})
json.dump(clips, open(O + '/clips.json', 'w')); print(len(clips), 'clips')
