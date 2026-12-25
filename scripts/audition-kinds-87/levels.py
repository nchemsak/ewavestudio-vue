# Item 87's levels, step 1: every rolled song's main pattern alone, 8 bars with its stems, to measure
# (as items 69's and 76's: ../audition-roll-song/measure.py). python3 levels.py SONGS_DIR LV_DIR
# → LV_DIR/base/<id>.json, LV_DIR/clips.json; then render-all.sh LV_DIR, measure-all.sh LV_DIR, and
# python3 ../audition-roll-song-3/levels.py LV_DIR <the new ids>
import glob, json, os, sys
S, L = sys.argv[1:3]
os.makedirs(os.path.join(L, 'base'), exist_ok=True)
clips = []
for f in sorted(glob.glob(os.path.join(S, 'proj', '*.json'))):
    id = os.path.basename(f)[:-5]
    j = json.load(open(f)); j['data']['patterns']['chainOn'] = False
    json.dump(j, open(os.path.join(L, 'base', id + '.json'), 'w'))
    clips.append({'id': id, 'proj': f'base/{id}.json', 'play': 'pattern', 'bars': 8, 'stems': True})
json.dump(clips, open(os.path.join(L, 'clips.json'), 'w'), indent=1)
print(len(clips), 'clips')
