# Item 76's levels: the new flavours' trims (recipes.ts's LEVEL_DB) and Drift's Level
# (DRIFT_LEVEL), as item 64's and 69's were set. From DIR/levels.json (measure.py's, one entry per
# song: pattern A for 8 bars, the mix and each instrument's stem): each flavour's mix RMS (the
# median of its songs), beside the existing flavours' (their trims in), and Drift's Level for its
# loud moments 3 dB under the loudest other instrument's (the median of the songs it plays in;
# never above 0.6, the default). The Level is right for a flavour rolled at 0.6 (none set yet);
# an existing flavour's, already set, reads as how far under it is (0.42 is 3 dB, 0.6 at least).
# Measured with the trims in, as Drift isn't trimmed: a trim makes it louder beside the others.
# python3 levels.py DIR [NEW_IDS...]
import json, os, statistics as st, sys

D, NEW = sys.argv[1], set(sys.argv[2:])
L = json.load(open(os.path.join(D, 'levels.json')))
by = {}
for k, v in L.items(): by.setdefault(k.split('@')[0], []).append(v)
refs = []
for fl in sorted(by, key=lambda f: (f in NEW, f)):
    vs = by[fl]
    rms = st.median(v['mix']['rms'] for v in vs)
    if fl not in NEW: refs.append(rms)
    levels = []
    for v in vs:
        d = (v.get('drift') or {}).get('loud')
        others = [v[k]['loud'] for k in ('synth', 'bass', 'drums') if (v.get(k) or {}).get('loud') is not None]
        if d is None or not others: continue
        over = d - max(others)
        levels.append(min(0.6, 0.6 * 10 ** ((-3 - over) / 20)))
    drift = round(st.median(levels), 2) if levels else None
    print(('*' if fl in NEW else ' ') + fl.ljust(20), f'{rms:6.1f} dB', '' if drift is None or drift >= 0.6 else f'Drift {drift}')
if refs: print('the others\' median', round(st.median(refs), 1), 'dB')
