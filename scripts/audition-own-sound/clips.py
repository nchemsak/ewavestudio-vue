# Item 73's audition, the clips: each song (rolled three ways by roll.cjs into DIR/none, DIR/light
# and DIR/bold) cut to the bars of its moment, the chain's cells after them emptied (the bars
# before kept, rendered, and trimmed off by make_page.py, so the tails coming in are as they play):
# python3 clips.py DIR  → DIR/cut/<cand>~<song>.json and DIR/clips.json
import json, os, sys
A = sys.argv[1]
# Each song's moment: (first bar, last bar + 1)
MOMENTS = {
    'synthwave-outrun@1_intro': (0, 8), 'beach-dub@1_intro': (0, 8), 'lofi-lofi@1_intro': (0, 8),
    'underwater-lagoon@1_intro': (0, 8),
    'house-deep@1_breakdown': (20, 36), 'trance-uplifting@1_build': (20, 36),
    'dnb-neuro@1_build': (12, 36), 'synthwave-night@1_breakdown': (12, 24),
}
os.makedirs(os.path.join(A, 'cut'), exist_ok=True)
clips = []
for song, (start, end) in MOMENTS.items():
    for cand in ('none', 'light', 'bold'):
        j = json.load(open(os.path.join(A, cand, 'proj', song + '.json')))
        pt = j['data']['patterns']
        bar = 0
        for i, (s, r) in enumerate(zip(pt['chain'], pt['chainRepeats'])):
            if s is None: continue
            if bar >= end: pt['chain'][i] = None; pt['chainRepeats'][i] = 1
            else:
                pt['chainRepeats'][i] = min(r, end - bar)
                bar += pt['chainRepeats'][i]
        pt['chainOn'] = True
        cid = f'{cand}~{song}'
        json.dump(j, open(os.path.join(A, 'cut', cid + '.json'), 'w'))
        clips.append({'id': cid, 'proj': os.path.join('cut', cid + '.json'), 'play': 'chain', 'start': start, 'bars': end})
json.dump(clips, open(os.path.join(A, 'clips.json'), 'w'), indent=1)
print(len(clips), 'clips')
