# list.py OUT.json kinds seeds: the songs to roll (`all`: every new kind of cands.ts), for roll.sh
import json, os, re, sys
ids = sys.argv[2].split(',')
if ids == ['all']: ids = re.findall(r"^\t'([a-z-]+)': \{ description", open(os.path.dirname(os.path.abspath(__file__)) + '/cands.ts').read(), re.M)
STYLE = {'pop': 'synthwave', 'techno': 'club', 'house': 'club', 'trance': 'club', 'beach': 'ambient'}
json.dump([{'id': f'{k}@{n}', 'style': STYLE.get(k.split('-')[0], k.split('-')[0]), 'flavor': k, 'seed': 10100 + 37 * int(n)} for k in ids for n in sys.argv[3].split(',')], open(sys.argv[1], 'w'))
print(len(ids), 'kinds')
