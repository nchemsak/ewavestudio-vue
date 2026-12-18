# Item 76's audition: the "without" half of each pair, made from the rolled song's project by
# taking one thing away (so the rest is the same roll):
# python3 variants.py DIR  (DIR/songs/proj/*.json in, DIR/songs/proj/<id>~<what>.json out)
# - nochop: Chop off; - noturn: the turns' notes (a step playing on the 4th bar of 4) off, in the
#   Synth's and Bass's lanes and every pattern; - nostrike: Drift's struck bars none; - nosnap: no
#   Drums slot snaps.
import json, os, sys
D = os.path.join(sys.argv[1], 'songs', 'proj')
WANT = {'house-deep@c_chop': 'nochop', 'dnb-neuro@c_chop': 'nochop', 'trap-trap@c_chop': 'nochop',
        'synthwave-sunset@t_turn': 'noturn', 'beach-ska@t_turn+bassturn': 'noturn',
        'game-final@s_strike': 'nostrike', 'dnb-liquid@n_snap': 'nosnap'}
def unturn(t):
    ev = t.get('every')
    if not ev: return
    for i, e in enumerate(ev):
        if e == '4/4':
            t['steps'][i] = False
            ev[i] = 'all'
for pid, what in WANT.items():
    j = json.load(open(os.path.join(D, pid + '.json')))
    d = j['data']
    if what == 'nochop': d['chop']['enabled'] = False
    if what == 'noturn':
        for l in d['instruments']: unturn(l)
        unturn(d['bass']['lane'])
        for s in d['patterns']['slots']:
            for t in (s or {}).get('tracks', []):
                if t['machine'] in ('rhythm', 'bass'): unturn(t)
    if what == 'nostrike': d['drift']['strikes'] = [False] * len(d['drift']['strikes'])
    if what == 'nosnap':
        for s in d['drums']['slots']: s['snap'] = False
    json.dump(j, open(os.path.join(D, pid + '~' + what + '.json'), 'w'))
    print(pid, what)
