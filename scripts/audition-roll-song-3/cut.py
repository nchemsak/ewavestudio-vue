# Item 76's audition: each song cut to the bars its clip plays, so the app renders less (the
# chain's cells after them emptied; the bars before kept, so Every and the fills count as in the
# whole song): python3 cut.py DIR  (DIR/clips.json's chain clips → DIR/cut/<id>.json; the clips
# list then points at them). A fill clip runs to a bar after the first fill laid out ×2 or more;
# the others 24 bars.
import json, os, sys
A = sys.argv[1]
clips = json.load(open(os.path.join(A, 'clips.json')))
os.makedirs(os.path.join(A, 'cut'), exist_ok=True)
for c in clips:
    if c['play'] != 'chain': continue
    src = c.get('src', c['proj'])
    j = json.load(open(os.path.join(A, src)))
    pt = j['data']['patterns']
    chain, reps, parts = pt['chain'], pt['chainRepeats'], pt.get('songParts') or []
    limit = 24
    if '@f_' in c['id']:
        bar = 0
        for s, r in zip(chain, reps):
            if s is None: continue
            if parts[s] and parts[s].get('fill', 'none') != 'none' and r >= 2:
                limit = bar + r + 1
                break
            bar += r
    bar = 0
    for i, (s, r) in enumerate(zip(chain, reps)):
        if s is None: continue
        if bar >= limit: chain[i] = None; reps[i] = 1
        else:
            reps[i] = min(r, limit - bar)
            bar += reps[i]
    c['src'] = src
    c['proj'] = os.path.join('cut', c['id'] + '.json')
    c['bars'] = bar
    json.dump(j, open(os.path.join(A, c['proj']), 'w'))
json.dump(clips, open(os.path.join(A, 'clips.json'), 'w'), indent=1)
print('\n'.join(f"{c['id']}: {c.get('bars')}" for c in clips if '@f_' in c['id']))
