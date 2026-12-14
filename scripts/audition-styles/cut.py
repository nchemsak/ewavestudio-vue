# Item 64's audition: each rolled song cut to its first 16 bars or so (12 when slow, 24 or 32 when
# fast), so a clip is 30–50 seconds: the chain's later cells emptied, the last one's repeats cut.
# python3 cut.py OUT_DIR → OUT_DIR/cut/proj/<id>.json and OUT_DIR/cut/clips.json
import json, os, sys
OUT = sys.argv[1]
os.makedirs(os.path.join(OUT, 'cut', 'proj'), exist_ok=True)
clips = json.load(open(os.path.join(OUT, 'clips.json')))
for c in clips:
    proj = json.load(open(os.path.join(OUT, 'proj', c['id'] + '.json')))
    d = proj['data']
    bar = 4 * 60 / d['transport']['tempo']
    bars = 16
    while bars * bar < 30 and bars < 32: bars += 8
    while bars * bar > 50 and bars > 8: bars -= 4
    p = d['patterns']
    left = bars
    for i, (cell, rep) in enumerate(zip(p['chain'], p['chainRepeats'])):
        if cell is None: continue
        if left <= 0: p['chain'][i] = None; continue
        if rep > left: p['chainRepeats'][i] = left
        left -= p['chainRepeats'][i]
    c['bars'], c['secs'] = bars, round(bars * bar, 1)
    json.dump(proj, open(os.path.join(OUT, 'cut', 'proj', c['id'] + '.json'), 'w'))
json.dump(clips, open(os.path.join(OUT, 'cut', 'clips.json'), 'w'))
print('\n'.join(f"{c['id']:20s} {c['bars']} bars {c['secs']} s" for c in clips))
