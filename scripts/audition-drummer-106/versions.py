# versions.py ROLLED OUT [levels.json]: the songs with each way of drumming, and with each sweep, as projects in OUT, and OUT/clips.json
import json, sys, os
R, OUT = sys.argv[1:3]; LV = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}; clips = []
st = lambda busy, late, loose, tune, room, crunch, top, fills, **k: dict(busy=busy, late=late, loose=loose, tune=tune, room=room, crunch=crunch, top=top, fills=fills, **k)
DRUM = { # kind: song, bars, how it's played
    'liquid': ('dnb-liquid@1', 16, st(.75, 0, 2.5, 2, .3, .25, 17000, 'quick', ride=True, breaks=True)),
    'jungle': ('dnb-jungle@1', 16, st(1, -1, 3, 4, .5, .7, 14000, 'quick', breaks=True)),
    'triphop': ('lofi-triphop@1', 8, st(.6, 14, 5, -3, .4, .5, 7500, 'slow', half=True)),
    'downtempo': ('lofi-downtempo@1', 8, st(.5, 12, 6, -1.5, .3, .35, 9000, 'slow')),
    'dreampop': ('daydream-pop@1', 8, st(.25, 4, 5, 0, .6, .1, 18000, 'toms', ride=True, eighths=True)),
    'fuzz': ('daydream-fuzz@1', 8, st(.15, 8, 5, -2, .9, .3, 16000, 'toms', half=True, eighths=True)),
}
SWEEP = { 'trance': ('trance-uplifting@1', 4), 'dubstep': ('club-dubstep-heavy@2', 4), 'halftime': ('dnb-halftime@1', 4), 'techno': ('techno-driving@1', 4) } # song, bars of sweep
def load(song): return json.load(open(f'{R}/proj/{song}.json'))
def put(id, d, **k): json.dump(d, open(f'{OUT}/{id}.json', 'w')); clips.append(dict(id=id, proj=f'{id}.json', stems=id[0] == 'd', **k))
def twice(d, bars): # the pattern showing, played this many bars as a song (the export's own Bars stop at 8)
    p = d['data']['patterns']; a = next((i for i, x in enumerate(p['songParts']) if x and x.get('main')), p['current']); p['chain'] = [a, a] + [None] * 14; p['chainRepeats'] = [bars // 2] * 2 + [1] * 14; p['chainCrash'] = [False] * 16; p['chainOn'] = True; return d
def drop(d, n): # the song cut to the bars before its biggest drop, and after it
    p = d['data']['patterns']; E = [x and x['energy'] for x in p['songParts']]; c, r, X = p['chain'], p['chainRepeats'], p.get('chainCrash', [False] * 16); L = [(s, r[i], X[i]) for i, s in enumerate(c) if s is not None]
    at = next(i for i, (s, _, _) in enumerate(L) if E[s] == 'build'); at = next(i for i in range(at + 1, len(L)) if E[L[i][0]] != 'build'); before, left = [], n
    for s, k, _ in reversed(L[:at]):
        t = min(k, left); before.insert(0, (s, t, False)); left -= t
        if not left: break
    after, left = [], 4
    for s, k, x in L[at:]:
        while k and left: t = max(z for z in (1, 2, 4, 8) if z <= min(k, left)); after.append((s, t, x or not after)); left -= t; k -= t # (a cell plays x1, x2, x4 or x8)
    cells = before + after; pad = 16 - len(cells); p['chain'] = [s for s, _, _ in cells] + [None] * pad; p['chainRepeats'] = [k for _, k, _ in cells] + [1] * pad; p['chainCrash'] = [x for _, _, x in cells] + [False] * pad; p['chainOn'] = True
    print([(E[s], k) for s, k, _ in cells]); return n
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, (song, bars, style) in DRUM.items():
        put(f'd-{k}-now', twice(load(song), bars), play='chain')
        for kit in ('code', 'real'): put(f'd-{k}-{kit}', twice(load(song), bars), play='chain', aud=dict(kit=kit, style=dict(style, gain=LV.get(f'd-{k}-{kit}', 1))))
    for k, (song, n) in SWEEP.items():
        d = load(song); b = drop(d, n); key = d['data']['melody']['keyRoot']; hz = 55 * 2 ** (((['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].index(key)) - 9) % 12 / 12)
        for v, s in {'now': None, 'rush': dict(kind='rush'), 'climb': dict(kind='climb'), 'thin': dict(kind='thin'), 'land': dict(land=True), 'rushland': dict(kind='rush', land=True)}.items():
            put(f's-{k}-{v}', d, play='chain', aud=s and dict(sweep=dict(s, fromBar=0, dropBar=b, hz=hz, gain=LV.get(f's-{k}-{v}', LV.get(f's-{k}-rush', .25) if v == 'rushland' else .25), landGain=LV.get(f's-{k}-land', .25))))
    json.dump(clips, open(f'{OUT}/clips.json', 'w')); print(len(clips))
