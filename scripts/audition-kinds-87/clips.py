# Item 87's audition page, its clips: python3 clips.py WORK_DIR
# from WORK_DIR/songs/proj (the rolled songs), WORK_DIR/refs/proj (one song of some existing styles) and
# WORK_DIR/open (the opening beats, openings.cjs) → WORK_DIR/page/clips.json and page/proj/*.json, then
# render-all.sh WORK_DIR/page 3, with ONLY='^(?!.*~even$)' and again with QUERY=amb87 ONLY='~even$'.
# - song~<kind>@n: a whole song; feel~<song>~0|50|100: its main pattern at three amounts of Feel;
#   open~<id>: an opening beat; amb~now|even: the five ambient sounds, one after another, on their own;
#   chords~four|two; drift~60|38
import copy, glob, json, os, sys
W = sys.argv[1]; P = os.path.join(W, 'page'); os.makedirs(os.path.join(P, 'proj'), exist_ok=True)
load = lambda *a: json.load(open(os.path.join(W, *a)))
clips = []
def put(id, j, play='pattern', bars=8):
    f = f'proj/{id}.json'; json.dump(j, open(os.path.join(P, f), 'w'))
    clips.append({'id': id, 'proj': f, 'play': play, **({'bars': bars} if play == 'pattern' else {})})

FIRST = 'horror-soundtrack daydream-pop lofi-noir trap-drag trap-drill dnb-halftime dnb-minimal club-jersey idm-arpstorm idm-mashup'.split()
MORE = 'horror-dungeon daydream-gaze ambient-garden trap-sigil idm-deconstructed beach-dub'.split()
for ids, n in ((FIRST, 3), (MORE, 2)):
    for id in ids:
        for k in range(1, n + 1): put(f'song~{id}@{k}', load('songs', 'proj', f'{id}@{k}.json'), 'chain')

def plain(j):  # the main pattern alone: no Chop, no ambient sound, the whole song's pedals
    d = j['data']; d['patterns']['chainOn'] = False; d['chop']['enabled'] = False; d['patterns']['ambience'] = [None] * 6
    return j
for s in ('lofi-lofi@1', 'synthwave-night@1', 'house-deep@1'):
    for f in (0, 50, 100):
        j = plain(load('refs', 'proj', s + '.json')); j['data']['transport']['feel'] = f / 100
        put(f'feel~{s}~{f}', j)

for id in ('groove', 'lazy', 'drive'): put(f'open~{id}', load('open', id + '.json'))

# Rain, crickets, waves, thunder, wind: eight seconds each (Level at the top: the page evens what's loud)
for v in ('now', 'even'):
    j = load('songs', 'fresh.json'); d = j['data']; p = d['patterns']; d['transport']['tempo'] = 60; d['ambience'] = {'level': 1}
    p['ambience'] = [['rain'], ['crickets'], ['waves'], ['thunder'], ['wind'], None]
    p['slots'] = p['slots'][:1] + [copy.deepcopy(p['slots'][0]) if p['slots'][0] else None for _ in range(5)]
    p['chain'] = [0, 1, 2, 3, 4] + [None] * 11; p['chainRepeats'] = [2] * 5 + [1] * 11; p['chainOn'] = True
    put(f'amb~{v}', j, 'chain')

# A slow song's first sixteen bars, a chord held four bars and two
for v, chain, times in (('four', [0, 1, 2, 3], 4), ('two', [0, 1, 2, 3] * 2, 2)):
    j = load('refs', 'proj', 'lofi-lofi@1.json'); p = j['data']['patterns']
    p['chain'] = chain + [None] * (16 - len(chain)); p['chainRepeats'] = [times] * len(chain) + [1] * (16 - len(chain)); p['chainOn'] = True
    j['data']['chop']['enabled'] = False; p['ambience'] = [None] * 6
    put(f'chords~{v}', j, 'chain')

# Drift as a new project has it (its first sound, its first Level) beside an opening beat, and softer
for v in (60, 38):
    j = load('open', 'groove.json'); fresh = load('songs', 'fresh.json')['data']['drift']
    j['data']['drift'] = {**j['data']['drift'], 'sound': copy.deepcopy(fresh['sound']), 'level': v / 100}
    put(f'drift~{v}', j)

json.dump(clips, open(os.path.join(P, 'clips.json'), 'w'), indent=1); print(len(clips), 'clips')
