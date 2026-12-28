# solve_swaps.py OUT_DIR: from OUT_DIR/levels.json (the swaps rendered with their stems and measured), Drift's Level that
# puts each version as loud as today's (LUFS of its stem), written to OUT_DIR/LEVELS.json; then run swaps.py and render again
import json, sys
O = sys.argv[1]; L = json.load(open(O + '/levels.json')); out = {}
for k, v in L.items():
    deck, ver = k.split('~')
    if ver == 'now' or deck in ('rain', 'waves'): continue
    was = json.load(open(f'{O}/p/{k}.json'))['data']['drift']['level']; by = L[deck + '~now']['drift']['lufs'] - v['drift']['lufs']
    out[k] = round(min(1, was * 10 ** (by / 20)), 3); print(f"{k:20s} Drift {v['drift']['lufs']:6.1f} today {L[deck + '~now']['drift']['lufs']:6.1f}  level {was} -> {out[k]}")
json.dump(out, open(O + '/LEVELS.json', 'w'))
