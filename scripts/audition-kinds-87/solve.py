# Item 87's levels, step 2: from LV_DIR/levels.json (songs rolled with no trims, Drift at its default, 0.6),
# the trim (LEVEL_DB, at most -8 dB) that puts each new kind's mix at TARGET dB RMS, and Drift's Level
# (DRIFT_LEVEL) for its loud moments 3 dB under the loudest other instrument's, that trim in: the stems'
# powers added up (the limiter and the pedals leave a little to check: roll again with them in and measure).
# python3 solve.py LV_DIR TARGET ID...
import json, math, os, statistics as st, sys
L = json.load(open(os.path.join(sys.argv[1], 'levels.json'))); target = float(sys.argv[2])
db = lambda p: 10 * math.log10(max(p, 1e-12))
def drift_level(v, t):
    d = (v.get('drift') or {}).get('loud'); o = [v[k]['loud'] for k in ('synth', 'bass', 'drums') if (v.get(k) or {}).get('loud') is not None]
    return None if d is None or not o else min(0.6, 0.6 * 10 ** ((-3 - (d - max(o)) + t) / 20))
def mix(v, t, lv):
    p = sum(10 ** ((v[k]['rms'] + t) / 10) for k in ('synth', 'bass', 'drums') if v.get(k))
    if v.get('drift'): p += 10 ** ((v['drift']['rms'] + 20 * math.log10(max(lv, 1e-3) / 0.6)) / 10)
    if v.get('ambience'): p += 10 ** (v['ambience']['rms'] / 10)
    return db(p)
for id in sys.argv[3:]:
    vs = [v for k, v in L.items() if k.split('@')[0] == id]
    best = None
    for t in [x / 2 for x in range(0, -17, -1)]:
        ls = [x for x in (drift_level(v, t) for v in vs) if x is not None]
        lv = round(st.median(ls), 2) if ls else None
        m = st.median(mix(v, t, lv or 0) for v in vs)
        if best is None or m >= target: best = (t, lv, m)
        if m <= target: best = (t, lv, m); break
    now = st.median(v['mix']['rms'] for v in vs); sums = st.median(mix(v, 0, 0.6) for v in vs)
    print(f"{id:20s} now {now:6.1f} (stems add to {sums:6.1f})  trim {best[0]:5.1f}  Drift {best[1]}  -> {best[2]:6.1f}   parts", ' '.join(f"{k}:{st.median(v[k]['loud'] for v in vs if v.get(k) and v[k].get('loud') is not None):.0f}" for k in ('synth', 'bass', 'drums', 'drift', 'ambience') if any(v.get(k) and v[k].get('loud') is not None for v in vs)))
