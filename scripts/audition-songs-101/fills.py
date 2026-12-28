# fills.py ROLLED_DIR OUT_DIR: the page's third part: two passages, each with none and with each of the four new fills
# at the end of every fourth bar (Depth full), as OUT_DIR/p/<fill>~<passage>.json and OUT_DIR/clips.json, for render.sh
import copy, json, os, sys
R, O = sys.argv[1:3]; os.makedirs(O + '/p', exist_ok=True); clips = []
for name, song, cells in (('quick', 'synthwave-outrun@2', [[1, 4], [2, 4], [1, 2]]), ('slow', 'lofi-triphop@1', [[1, 4], [2, 4], [1, 1]])):
    j = json.load(open(f'{R}/proj/{song}.json')); p = j['data']['patterns']
    p['chain'] = [c for c, _ in cells] + [None] * (16 - len(cells)); p['chainRepeats'] = [n for _, n in cells] + [1] * (16 - len(cells)); p['chainOn'] = True
    p['chainChop'] = [True] * 16; p['chainCrash'] = [False] * 16
    for fill in ('off', 'echo', 'freeze', 'triplets', 'half'):
        k = copy.deepcopy(j); k['data']['chop'] = {'enabled': fill != 'off', 'cut': 'off', 'fill': fill, 'every': 4, 'depth': 1}
        i = f'{fill}~{name}'; json.dump(k, open(f'{O}/p/{i}.json', 'w')); clips.append({'id': i, 'proj': f'p/{i}.json', 'play': 'chain', 'stems': False})
json.dump(clips, open(O + '/clips.json', 'w')); print(len(clips), 'clips')
