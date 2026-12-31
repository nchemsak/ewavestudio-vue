# tune.py ROLLED.json OUT_DIR: the guitar audition's song: a rolled Fuzz song's bass and drums, soft chords (no guitar in
# them), and this tune in the Synth's lane, played by today's Sing with the Synth's pedals off (the page's own go on after)
import json, sys, os
j = json.load(open(sys.argv[1])); d = j['data']; O = sys.argv[2]
HZ = lambda n: 440 * 2 ** ((('C C# D Eb E F F# G G# A Bb B'.split().index(n[:-1]) + 12 * int(n[-1])) - 57) / 12)
TUNE = {1: 'C#5 . . . . . B4~ . A4 . . . . . E4 .', 4: 'F#4 . . . . . A4 . D5 . . . . . C#5~ .', 3: 'C#5 . . . . . A4 . F#4 . . . . . A4 .', 2: 'B4 . . . . . . . E4 . . . G#4~ . B4 .'}
def lane(t, s):
    for i, n in enumerate(s.split()):
        on = n != '.'; t['steps'][i] = on; t['velocities'][i] = .85; t['slides'][i] = n.endswith('~'); t['accents'][i] = False
        if on: t['pitches'][i] = HZ(n.rstrip('~'))
        t['waveforms'][i] = 'gtr-sing'; t['ratchets'][i] = 1
    t.pop('every', None)
for k, s in TUNE.items():
    for t in d['patterns']['slots'][k]['tracks']:
        if t['machine'] == 'rhythm': lane(t, s)
lane(d['instruments'][0], TUNE[1]); d['patterns'].update(current=1, chain=[1, 4, 3, 2, 1, 4, 3, 2] + [None] * 8, chainOn=True, chainRepeats=[1] * 16, chainChop=[False] * 16, chainCrash=[False] * 16)
d['transport'].update(feel=0, swing=0); d['mixer']['rhythm']['pedals'] = 0; d['drift']['sound']['body'] = 'swarm'; d['chop']['enabled'] = False; d['fx']['tape']['enabled'] = False
json.dump(j, open(O + '/base/tune.json', 'w')); json.dump([{'id': 'tune', 'proj': 'base/tune.json', 'play': 'chain', 'stems': True}], open(O + '/clips.json', 'w'))
