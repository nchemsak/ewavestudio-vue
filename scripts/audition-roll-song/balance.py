# Item 69's audition, Drift's balance (13a): from the measured stems (stems/levels.json: each
# flavour's pattern A, 8 bars, each stem's loudness), the table and the clips' projects.
# python3 balance.py A69_DIR: writes bal/proj/*.json, bal/clips.json (render.cjs's) and bal/page.json
# Each stem's level is its loud moments' loudness ('loud': the 90th percentile of 400 ms windows,
# K-weighted, as LUFS), so a short hit counts as heard and not averaged with the silence after it.
# A candidate sets Drift's Level so its loud moments sit N dB under the loudest other instrument's
# (never louder than it was).
import copy, json, os, sys

A = sys.argv[1]
L = json.load(open(os.path.join(A, 'stems', 'levels.json')))
NAMES = json.load(open(os.path.join(A, 'names.json')))['flavours']
OUT = os.path.join(A, 'bal')
os.makedirs(os.path.join(OUT, 'proj'), exist_ok=True)
loud = lambda v: v['loud'] if isinstance(v, dict) else None

rows = []
for fl in NAMES:
    m = L.get(fl)
    if not m: continue
    st = {k: loud(m.get(k)) for k in ('synth', 'bass', 'drums', 'drift')}
    others = [v for k, v in st.items() if k != 'drift' and v is not None]
    d = st['drift']
    rows.append({'fl': fl, **st, 'over': round(d - max(others), 1) if d is not None and others else None})

TRIMS = [('A', 3), ('B', 6)]
plays = [r for r in rows if r['over'] is not None]
# The clips: the four flavours where Drift is furthest over the others
pick = [r['fl'] for r in sorted(plays, key=lambda r: -r['over'])[:4]]

def level(r, under):
    # Drift's Level (0.6 now, linear gain) for its loud moments N dB under the loudest other
    return round(min(0.6, 0.6 * 10 ** ((-under - r['over']) / 20)), 3)

clips, page = [], {'today': [], 'cands': []}
for fl in pick:
    r = next(x for x in rows if x['fl'] == fl)
    base = json.load(open(os.path.join(A, 'base', 'proj', fl + '.json')))
    base['data']['patterns']['chainOn'] = False
    bpm = base['data']['transport']['tempo']
    for k, under in [('today', None)] + TRIMS:
        j = copy.deepcopy(base)
        cid = f'bal-{fl}-{k}'
        if under is not None: j['data']['drift']['level'] = level(r, under)
        j['projectId'] = 'audition-69-' + cid
        json.dump(j, open(os.path.join(OUT, 'proj', cid + '.json'), 'w'))
        clips.append({'id': cid, 'proj': f'proj/{cid}.json', 'play': 'pattern', 'bars': 8, 'song': fl, 'bpm': bpm,
                      'title': k, 'note': '' if under is None else f"Drift's Level {round(level(r, under) * 100)} %"})
page['today'] = [f'bal-{fl}-today' for fl in pick]
for k, under in TRIMS:
    lv = ', '.join(f"{NAMES[fl].split(' (')[-1].rstrip(')')} {round(level(next(x for x in rows if x['fl'] == fl), under) * 100)} %" for fl in pick)
    page['cands'].append([k, f'{k} · {under} dB under the loudest', f"In every style, Drift's loud moments {under} dB under the loudest other instrument's, set by Drift's Level when Roll a song makes the song (here: {lv}). Where Drift is already that far under, it stays.", [f'bal-{fl}-{k}' for fl in pick]])
page['clips'] = clips
page['what'] = ('Four of the styles where Drift is furthest over the others (the table above), their pattern A for 8 bars as rolled, then with Drift turned down to sit under them.')

def fmt(v): return '' if v is None else f'{v:.1f}'
def table(rs):
    trs = ''.join(f"<tr><td>{NAMES[r['fl']]}</td><td>{fmt(r['synth'])}</td><td>{fmt(r['bass'])}</td><td>{fmt(r['drums'])}</td><td>{fmt(r['drift'])}</td>"
                  f"<td class=\"{'hi' if (r['over'] or -99) > 0 else ''}\">{'' if r['over'] is None else ('+' if r['over'] > 0 else '') + fmt(r['over'])}</td></tr>" for r in rs)
    return ('<div class="lvwrap"><table class="lv"><thead><tr><th>Style</th><th>Synth</th><th>Bass</th><th>Drums</th><th>Drift</th><th>Drift over</th></tr></thead>'
            f'<tbody>{trs}</tbody></table></div>')
over = [r for r in plays if r['over'] > 0]
half = (len(rows) + 1) // 2
quiet = sum(1 for r in rows if r['synth'] is not None and all(r['synth'] <= v for v in (r['bass'], r['drums'], r['drift']) if v is not None))
page['table'] = (f'<p>Drift is over the loudest other instrument in <b>{len(over)} of the {len(plays)}</b> styles it plays in (pink: by how much). In LUFS, each instrument\'s loud moments; an empty cell is an instrument that doesn\'t play in that roll:</p>'
                 f'<div class="lvgrid">{table(rows[:half])}{table(rows[half:])}</div>'
                 f'<p>The Synth is the quietest instrument in <b>{quiet} of the {len(rows)}</b> styles, mostly 10 dB or more under the drums. That isn\'t part of this question; if it sounds too far back, say so with your picks.</p>')
page['how'] = 'Roll a song would set Drift\'s Level in the rail (it leaves the mixer alone today), so the knob shows it and turns it back up.'
json.dump(clips, open(os.path.join(OUT, 'clips.json'), 'w'), indent=1)
json.dump(page, open(os.path.join(OUT, 'page.json'), 'w'), indent=1, ensure_ascii=False)
for r in rows: print(f"{r['fl']:20s} synth {fmt(r['synth']):>6} bass {fmt(r['bass']):>6} drums {fmt(r['drums']):>6} drift {fmt(r['drift']):>6} over {fmt(r['over']):>6}")
print('clips:', pick)
