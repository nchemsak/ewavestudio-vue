# Item 64's levels, checked: the same songs with the trims (recipes.ts's LEVEL_DB, copied here),
# as the trimmed recipes would roll them (the Synth's and Bass's velocities and the Drums' slot
# levels × the gain; Drift as it was), to render again and compare with levels.py:
# python3 trim.py OUT_DIR/cut TRIMMED_DIR/cut, then node render.cjs TRIMMED_DIR/cut
import json, os, sys
SRC, DST = sys.argv[1], sys.argv[2]
LV = {'trap-dark': -8, 'game-boss': -8, 'pop-hyperpop': -8, 'techno-industrial': -8, 'trap-witch': -6, 'dnb-liquid': -5,
      'ambient-float': -5, 'trap-trap': -3.5, 'dnb-neuro': -2, 'dnb-jungle': -2, 'lofi-triphop': -1.5, 'lofi-chill': -1}
os.makedirs(os.path.join(DST, 'proj'), exist_ok=True)
clips = [c for c in json.load(open(os.path.join(SRC, 'clips.json'))) if c['id'] in LV]
json.dump(clips, open(os.path.join(DST, 'clips.json'), 'w'))
r2 = lambda v: round(v * 100) / 100
def walk(o, g):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 'velocities' and isinstance(v, list): o[k] = [r2(x * g) if isinstance(x, (int, float)) else x for x in v]
            else: walk(v, g)
    elif isinstance(o, list):
        for x in o: walk(x, g)
for c in clips:
    g = 10 ** (LV[c['id']] / 20)
    d = json.load(open(os.path.join(SRC, 'proj', c['id'] + '.json')))
    data = d.get('data', d)
    # The Synth's and Bass's velocities (lanes and slots; Drums' tracks hold hits, not velocities lists)
    walk(data['instruments'], g); walk(data['bass'], g)
    for s in data['patterns']['slots']:
        for t in s['tracks']:
            if t.get('machine') in ('rhythm', 'bass') and 'velocities' in t: t['velocities'] = [r2(x * g) for x in t['velocities']]
    for s in data['drums']['slots']: s['level'] = r2(s['level'] * g)
    json.dump(d, open(os.path.join(DST, 'proj', c['id'] + '.json'), 'w'))
print(len(clips), 'songs trimmed')
