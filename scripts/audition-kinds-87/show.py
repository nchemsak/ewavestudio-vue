# A rolled song as text, to look over before it's rendered: python3 show.py FILE.json...  (SLOTS=1: every
# pattern; else the main one alone). Notes are named; upper-case: accented; ~ slid into the next; - tied.
import json, math, os, sys
N = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#']
def name(hz):
    k = round(12 * math.log2(hz / 27.5)); return N[k % 12] + str((k + 9) // 12)
def lane(l):
    out = []
    for i, on in enumerate(l['steps']):
        if not on: out.append('.'); continue
        s = name(l['pitches'][i])
        if (l.get('accents') or [0] * 16)[i]: s = s.lower() + '!'
        if (l.get('ratchets') or [1] * 16)[i] > 1: s += 'x' + str(l['ratchets'][i]) + {'up': '^', 'down': 'v'}.get((l.get('repeatNotes') or [''] * 16)[i], '')
        if (l.get('slides') or [0] * 16)[i]: s += '~'
        if (l.get('ties') or [0] * 16)[i]: s += '-'
        e = (l.get('every') or ['all'] * 16)[i]
        if e != 'all': s += '(' + e + ')'
        out.append(s)
    return ' '.join(x.ljust(3) for x in out)
def row(r):
    out = ''
    for i, on in enumerate(r['steps']):
        if not on: out += '.'; continue
        v = r['velocities'][i]; c = 'x' if v > .85 else 'h' if v > .55 else 'l'
        if (r.get('ghosts') or [0] * 16)[i]: c = 'g'
        if (r.get('ratchets') or [1] * 16)[i] > 1: c = str(r['ratchets'][i])
        e = (r.get('every') or ['all'] * 16)[i]
        if e != 'all': c = {'1/2': 'o', '2/2': 'u', '4/4': 'e', '1/4': 'c', '1-3/4': 'n', '3-4/4': 'w'}[e]
        if (r.get('chances') or r.get('chance') or [100] * 16)[i] < 100: c = '?'
        out += c
    return out
for f in sys.argv[1:]:
    d = json.load(open(f))['data']; p = d['patterns']; t = d['transport']
    cells = [(s, r) for s, r in zip(p['chain'], p['chainRepeats']) if s is not None]
    bars = sum(r for _, r in cells)
    print('==', os.path.basename(f)[:-5], f"{t['tempo']} BPM swing {t['swing']} feel {t.get('feel')} {d['melody']['keyRoot']} {d['melody']['keyScale']}  {bars} bars, {bars * 240 / t['tempo']:.0f} s")
    print('   song', ' '.join('ABCDEF'[s] + (f'x{r}' if r > 1 else '') for s, r in cells))
    print('   parts', ' | '.join('ABCDEF'[i] + ' ' + (x['energy'] + ((' -' + ''.join(m[0] for m in x['out'])) if x.get('out') else '') + (' fill:' + str(x['fill']) if x.get('fill') and x['fill'] != 'none' else '') + (' ' + str(x.get('drumsOut')) if x.get('drumsOut') else '') + f" deg {x.get('degree', x.get('chord'))}") for i, x in enumerate(p.get('songParts', [])) if x))
    fx, c = d['fx'], d.get('chop') or {}
    s = d['synth']
    print('   synth', d.get('selectedWaveform'), f"att {s['envelope']['attackMs']} dec {s['envelope']['decayMs']} cut {s['filter']['cutoff']:.0f} res {s['filter']['resonance']}", 'lfo ' + str((s['lfo'].get('target'), s['lfo'].get('depth'), s['lfo'].get('division'))) if s['lfo'].get('enabled') else '', 'fm ' + str((s['fm'].get('ratio'), s['fm'].get('index'))) if s['fm'].get('enabled') else '', 'unison' if s['unison'].get('enabled') else '')
    print('   pedals', ' '.join(k + ':' + ','.join(f'{q}={v}' for q, v in x.items() if q in ('mix', 'decay', 'division', 'amount', 'age', 'wobble', 'mode', 'reverse', 'pingPong', 'crush') and v not in (False,)) for k, x in fx.items() if isinstance(x, dict) and x.get('enabled')), '| chop', (c.get('cut'), c.get('fill'), c.get('every'), c.get('depth')) if c.get('enabled') else 'off', 'marks ' + ''.join('x' if m else '.' for m in (p.get('chainChop') or [])[:len(cells)]) if c.get('enabled') else '')
    amb = p.get('ambience'); dr = d['drift']
    print('   ambient', amb, '| drift', f"level {dr.get('level')} oct {dr['sound'].get('octave')} cut {dr['sound'].get('cutoff')} att {dr['sound'].get('attack')} motion {(dr['sound'].get('motionShape'), dr['sound'].get('motionRate'), dr['sound'].get('motionDepth'))} pulse {dr['sound'].get('pulseMode')} strikes {any(dr.get('strikes') or [])}", '| own', [i for i, x in enumerate(p.get('own') or p.get('sounds') or []) if x])
    print('   kit', ' '.join(f"{x['sound'][4:]}({x['tune']},{x['decay']},{x['level']}{'*' if x.get('snap') else ''})" for x in d['drums']['slots']), '| bass', {k: d['bass']['sound'].get(k) for k in ('wave', 'sub', 'cutoff', 'decayMs', 'slideMs')})
    for i, sl in enumerate(p['slots']):
        if not sl or (not os.environ.get('SLOTS') and i != p.get('current', 0)): continue
        tr = {x['machine']: x for x in sl['tracks']}
        for j, (m, label) in enumerate((('rhythm', 'syn '), ('bass', 'bass'))):
            print('  ', 'ABCDEF'[i] if not j else ' ', label, lane(tr[m]) if m in tr else 'as the main')
        print('     drum', '  '.join(k + ' ' + row(r) for k, r in zip('ksph', tr['drums']['rows'])) if 'drums' in tr else 'none')
    print('   drift chords by pattern', [''.join(str(j + 1) for j, on in enumerate(c) if on) or '-' for c in dr['chords'][:dr['length']]], 'follow' if dr.get('follow') else 'a bar each')
