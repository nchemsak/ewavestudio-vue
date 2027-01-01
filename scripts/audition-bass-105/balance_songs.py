# balance_songs.py ROLLED OUT: each rolled song (ROLLED/proj/*.json) whose bass moves, as it is and with a plain bass
# at the same knobs, in OUT, and OUT/clips.json for render.sh: what balance.py measures
import json, glob, os, sys
R, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); clips = []
for f in sorted(glob.glob(R + '/proj/*.json')):
    for how in ('plain', 'moving'):
        d = json.load(open(f)); sound = d['data']['bass']['sound']
        if 'move' not in sound: break
        if how == 'plain': [sound.pop(k) for k in ('move', 'moveSpeed', 'moveDepth')]
        id = f'{os.path.basename(f)[:-5]}-{how}'; json.dump(d, open(f'{OUT}/{id}.json', 'w'))
        clips.append(dict(id=id, proj=f'{id}.json', play='pattern', bars=4, stems=True))
json.dump(clips, open(OUT + '/clips.json', 'w')); print(len(clips), 'to render')
