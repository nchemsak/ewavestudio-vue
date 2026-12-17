# Item 69's audition, the page: every clip as an MP3 with its waveform (the bar lines marked) and
# its loudness (LUFS, ffmpeg's ebur128), and the mockups' photographs.
# python3 make_page.py A69_DIR PAGE_DIR (A69_DIR: out/ (cands.ts's projects, render.cjs's clips),
# bal/ (balance.ts's), stems/levels.json, survey.json, names.json, mock/; PAGE_DIR gets index.html,
# audio/ and img/). An intro clip is made of parts, each rendered by the app with its tail: a part
# starts where the one before ends musically (its bars), its tail laid over the next.
import json, os, re, shutil, struct, subprocess, sys, wave
import numpy as np

A, OUT = sys.argv[1:3]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'img'), exist_ok=True)
PAGE = json.load(open(os.path.join(A, 'out', 'page.json')))
NAMES = json.load(open(os.path.join(A, 'names.json')))['flavours']
SURVEY = json.load(open(os.path.join(A, 'survey.json')))
BAL = json.load(open(os.path.join(A, 'bal', 'page.json'))) if os.path.exists(os.path.join(A, 'bal', 'page.json')) else None

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1])
    return float(m[0]) if m else None

def proj_bars(dirn, c):
    if c['play'] == 'pattern': return c.get('bars') or 4
    j = json.load(open(os.path.join(A, dirn, c['proj'])))['data']['patterns']
    return sum(r for s, r in zip(j['chain'], j['chainRepeats']) if s is not None)

ALL = {}
for dirn, src in [('out', PAGE['clips'])] + ([('bal', BAL['clips'])] if BAL else []):
    for c in src: ALL[c['id']] = dict(c, dir=dirn)

clips = {}
def clip(cid):
    f = cid + '.mp3'
    if f in clips: return f
    c = ALL[cid]
    bpm = c['bpm']
    bar = 4 * 60 / bpm
    if c.get('join'):
        parts, bars = [], 0
        for pid in c['join']:
            p = ALL[pid]
            x, sr = read(os.path.join(A, p['dir'], 'wav', pid + '.wav'))
            parts.append((int(round(bars * bar * sr)), x))
            bars += proj_bars(p['dir'], p)
        n = max(o + len(x) for o, x in parts)
        y = np.zeros((n, parts[0][1].shape[1]))
        for o, x in parts: y[o:o + len(x)] += x
        x, nbars = y, bars
    else:
        x, sr = read(os.path.join(A, c['dir'], 'wav', cid + '.wav'))
        nbars = proj_bars(c['dir'], c)
    wav = os.path.join(OUT, cid + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '128k', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(wav)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 220)])
    secs = len(x) / sr
    step = 1 if nbars <= 24 else 4  # a long song: a line every 4 bars
    clips[f] = {'song': c['song'] + ('-solo' if c.get('solo') else ''), 'label': 'The Synth alone' if c.get('solo') else f"{NAMES.get(c['song'], c['song'])}, {round(bpm)} BPM", 'secs': round(secs, 1), 'lufs': loud,
                'bars': [round(k * bar / secs, 4) for k in range(step, nbars + 1, step) if k * bar < secs],
                'peaks': [round(float(v), 2) for v in p / 0.9]}
    return f

def img(name, cap):
    src = os.path.join(A, 'mock', name)
    dst = os.path.join(OUT, 'img', name.replace('.png', '.webp'))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-quality', '88', dst], check=True)
    return ['img/' + os.path.basename(dst), cap]

pct = lambda v: f'{v} %'
def has_html(fl):
    s = SURVEY[fl]
    out = ['<b>Its recipes today:</b> the Synth\'s rows none']
    b = s['bass']
    if b:
        bits = [f'{n} {pct(b[k])}' for k, n in [('accent', 'Accent'), ('slide', 'Slide'), ('tie', 'Tie')] if b[k]]
        out.append('Bass ' + (', '.join(bits) if bits else 'none'))
    d = s['drums']
    if d:
        bits = [f'{n} {pct(d[k])}' for k, n in [('ghost', 'ghosts'), ('repeats', 'repeats'), ('every', 'Every')] if d[k]]
        out.append('Drums ' + (', '.join(bits) if bits else 'none') + ', chance never')
    dr = s['drift']
    if dr['chance'] > 0:
        out.append(f"Drift in {round(dr['chance'] * 100)} % of songs, Pulse {dr['pulse']}, Motion {dr['motion'].replace(' ', ' at ')}, Strike and Lift never")
    else:
        out.append('Drift never')
    return '; '.join(out) + '. <span>(The share of the style\'s grids that have each.)</span>'

def rowfiles(cid): return [clip(cid)] + ([clip(cid + '-solo')] if cid + '-solo' in ALL else [])
ROW_ORDER = ['ambient-float', 'synthwave-outrun', 'house-acid', 'techno-hypnotic', 'trance-uplifting', 'dnb-jungle', 'idm-warm', 'pop-hyperpop', 'trap-trap', 'lofi-lofi', 'game-chip']
SOUNDS = []
for fl in ROW_ORDER:
    n = PAGE['rowNotes'][fl]
    SOUNDS.append({'id': 'rows-' + fl, 'group': 'rows', 'key': NAMES[fl].split(' (')[0].split(' &')[0], 'name': NAMES[fl],
        'has': has_html(fl), 'what': n['why'],
        'refs': [{'title': 'Today', 'note': 'As this style rolls now: no Synth rows, the rest as its recipe asks.', 'files': rowfiles(f'rows-{fl}-today')}],
        'cands': [{'k': 'A', 'title': 'A · As the genre plays them', 'note': '; '.join(n['a']) + '.', 'files': rowfiles(f'rows-{fl}-a')},
                  {'k': 'B', 'title': 'B · More', 'note': '; '.join(n['b']) + '.', 'files': rowfiles(f'rows-{fl}-b')},
                  {'k': 'none', 'title': 'Neither', 'note': 'This style keeps the rows it has today.', 'files': []}]})

if BAL:
    SOUNDS.append({'id': 'balance', 'group': 'balance', 'key': 'Drift', 'name': 'Drift under the others',
        'what': BAL['what'], 'html': BAL['table'],
        'refs': [{'title': 'Today', 'note': 'Drift at the Level the song has (60 %).', 'files': [clip(i) for i in BAL['today']]}],
        'cands': [{'k': k, 'title': t, 'note': note, 'files': [clip(i) for i in ids]} for k, t, note, ids in BAL['cands']]
                 + [{'k': 'none', 'title': 'Neither', 'note': 'Drift stays as loud as today.', 'files': []}]})

REP = ['house-deep', 'techno-driving', 'trance-uplifting']
rn = PAGE['repNotes']
SOUNDS.append({'id': 'repeat', 'group': 'songs', 'key': 'Repetitive', 'name': 'House, techno and trance: repetitive',
    'what': 'Three songs rolled in each style today, then made again from the same main pattern (A, as rolled): one bass line all through, no new lines, the parts differing by what plays, in long cells. Whole songs, about 1½ minutes each; the bar lines on the waveforms are every 4 bars.',
    'refs': [{'title': 'Today', 'note': 'As rolled: B, C and D each a variation (a new Synth line, bass line or groove), cells ×2 and ×4.', 'files': [clip(f'rep-{s}-today') for s in REP]}],
    'cands': [{'k': 'A', 'title': 'A · One chord, what plays changes', 'note': rn['house-deep']['a'].split(': ', 1)[1].rsplit('. ', 1)[0] + '. Chain: ' + rn['house-deep']['a'].rsplit('. ', 1)[1] + '.', 'files': [clip(f'rep-{s}-a') for s in REP]},
              {'k': 'B', 'title': 'B · Two chords, the same lines', 'note': rn['house-deep']['b'].split(': ', 1)[1].rsplit('. ', 1)[0] + '. Chain: ' + rn['house-deep']['b'].rsplit('. ', 1)[1] + '.', 'files': [clip(f'rep-{s}-b') for s in REP]},
              {'k': 'none', 'title': 'Neither', 'note': 'These styles keep rolling songs as today.', 'files': []}]})

INTRO = ['pop-synthpop', 'synthwave-outrun', 'lofi-lofi']
SOUNDS.append({'id': 'intro', 'group': 'songs', 'key': 'Intros', 'name': 'Some songs start with an intro', 'multi': True,
    'what': 'Three songs, each its first 16 bars as rolled, then with an intro before them: the main pattern (A) with only some of its instruments, 4 or 8 bars. Keep every intro you\'d like the dice to choose from; a roll would start with one of them now and then, and full the rest of the time.',
    'refs': [{'title': 'Today · no intro', 'note': 'The song starts full.', 'files': [clip(f'intro-{s}-none') for s in INTRO]}],
    'cands': [{'k': 'A', 'title': 'A · Drums and bass, 4 bars', 'note': 'The groove first; the Synth and Drift come in with the song.', 'files': [clip(f'intro-{s}-a') for s in INTRO]},
              {'k': 'B', 'title': 'B · The Synth and Drift, 4 bars', 'note': 'The tune first, no beat; the drums and bass come in with the song.', 'files': [clip(f'intro-{s}-b') for s in INTRO]},
              {'k': 'C', 'title': 'C · Building, 4 + 4 bars', 'note': 'Drums and bass, then the Synth joins them, then the song (Drift comes in with it).', 'files': [clip(f'intro-{s}-c') for s in INTRO]}]})
SOUNDS.append({'id': 'introslot', 'group': 'songs', 'key': 'Intro slot', 'name': 'Which slot an intro takes',
    'what': 'Every song form uses all four slots, A to D, so an intro needs a slot of its own: a pattern with some instruments taken out. The repetitive songs above have one (B, the groove, opens the song).',
    'refs': [],
    'cands': [{'k': 'wait', 'title': 'With E and F (item 70)', 'note': 'Intros now in the repetitive house, techno and trance songs (their B is one); in every other form once item 70 brings slots E and F, where E is the intro.', 'files': []},
              {'k': 'now', 'title': 'Now, a slot given up', 'note': 'In a form where one of B to D is A again with changes (an answer, a variation), that slot becomes the intro now; forms whose four slots are four chords get none until E and F.', 'files': []}]})

shots = lambda m, cap: [img(f'm{m}-1600-rest.png', f'{cap}, 1600 px'), img(f'm{m}-820-rest.png', f'{cap}, 820 px')]
SOUNDS.append({'id': 'die', 'group': 'die', 'key': 'Where', 'name': 'Where the die for one pattern goes',
    'what': 'The rail\'s Pattern row at 1600 px and 820 px, after Roll a song; the caption reads what the die makes while the pointer is on it. Under 1200 px Pattern Tools is in the Compose tab, away from the slots.',
    'refs': [{'title': 'Today', 'note': 'A, B, C, D, Copy and the Song dice.', 'files': [], 'imgs': [img('m0-1600-rest.png', 'Today, 1600 px'), img('m0-820-rest.png', 'Today, 820 px')]}],
    'cands': [{'k': '1', 'title': '1 · Beside the Song dice', 'note': 'A smaller die with the slot showing\'s letter on it, between Copy and the Song dice: "Roll A again · intro".', 'files': [], 'imgs': [img('m1-1600-hover.png', 'The pointer on it, 1600 px'), img('m1-820-rest.png', '820 px')]},
              {'k': '2', 'title': '2 · On the slot showing', 'note': 'The slot that\'s down carries a small die: its letter picks it, its die rolls it. Only the slot showing has one.', 'files': [], 'imgs': [img('m2-1600-hover.png', 'The pointer on it, 1600 px'), img('m2-820-rest.png', '820 px')]},
              {'k': '3', 'title': '3 · In Pattern Tools', 'note': 'A fourth section across Pattern Tools: the slot showing, its place in the song and the die. Pattern Tools\' other sections work on one instrument; this one on all four.', 'files': [], 'imgs': [img('m3-1600-rest.png', '1600 px'), img('m3-820-rest.png', '820 px, in the Compose tab')]}]})

GROUPS = {
    'rows': {'name': 'The rows each style asks for', 'short': 'Rows',
             'html': '<p>No style asks for the Synth\'s Accent, Slide or Noise rows today (none of the 28 flavours\' recipes has them), so with a style picked they\'re never on, and with Any style the plain dice accents every roll. One style each below (its flavours would get the same kind of rows). Every clip is the song\'s main pattern, A, played 8 bars as the app exports it, the rows put in for the audition; <b>Today</b> is the same pattern without them. The Synth sits well under the drums in most styles (see the balance below), so each card also has <b>the Synth alone</b> (its Solo), where its accents, slides and noise can be heard. What you pick becomes the style\'s recipe, a few versions of it, so each roll picks its own. The box over each says what the style\'s recipes ask for of the other rows today; nothing asks for a drum\'s chance, Strike or Lift.</p>'},
    'balance': {'name': 'The instruments\' balance', 'short': 'Balance',
                'html': '<p>Each of the 28 flavours rolled once, its pattern A exported for 8 bars with the instrument stems, and each stem measured. Drift sits above the others in most styles.</p>'},
    'songs': {'name': 'Songs: repetitive ones, and intros', 'short': 'Songs',
              'html': '<p><b>The Song dice will build around the pattern showing</b> (no clips: it changes which slot, not the sound): today a roll moves the pattern showing (or the chain\'s first) into A and makes B, C and D from it. After this item the pattern showing keeps its slot, the others are made from it, and the chain\'s letters follow (a roll from C plays C where it played A). Nothing else about the roll changes.</p>'},
    'die': {'name': 'A die for one pattern', 'short': 'Pattern die',
            'html': '<p>It rolls the slot showing again: its four instruments\' patterns (Drift\'s chord too) made as the Song dice made it for its place (the main, a variation, a breakdown, a build, an intro), from the style and A; the other slots and the sounds untouched. Its place is kept with the song, so the die knows it (saved per slot; a slot the Song dice didn\'t make is rolled as a variation of A). Evolve stays as it is. Three places, mocked in the app:</p>'},
}

ORDER = ['rows', 'balance', 'songs', 'die']
SOUNDS.sort(key=lambda s: ORDER.index(s['group']))
LEDE = ('Item 69. Every clip is the app\'s own export of a song Roll a song made in a style (one roll per style, the same roll in every clip of that style), changed as the clip says: the rows, Drift\'s level, the song\'s form, an intro. The thin lines on each waveform are the bar lines (every 4 bars on whole songs); the number under each is its loudness (LUFS). Pick per question, then paste the line at the bottom back to me.')
FOOTER = ('<p>The candidates are made outside the app for now (a script changing the rolled projects, then the app\'s File → Export audio). What you pick goes into the styles\' recipes and the Song dice, so Roll a song makes it; the engines don\'t change.</p>'
          '<p>Nothing new is saved but each slot\'s place in the song (for the pattern die), and a project without it loads as before.</p>')

tpl = open(os.path.join(A, 'page.html')).read()
page = (tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
        .replace('/*GROUPS*/', json.dumps(GROUPS, ensure_ascii=False)).replace('/*LEDE*/', LEDE).replace('/*FOOTER*/', FOOTER))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
size = sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024
print(len(clips), 'clips', size, 'kB')
for f, c in clips.items(): print(f'{f:42s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s')
