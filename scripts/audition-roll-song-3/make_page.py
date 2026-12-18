# Item 76's audition, the page: every clip as an MP3 with its waveform (bar lines marked) and its
# loudness (LUFS, ffmpeg's ebur128). python3 make_page.py DIR PAGE_DIR (DIR: clips.json, wav/,
# songs/ and before/ (roll.cjs's projects); PAGE_DIR gets index.html and audio/).
import json, os, re, struct, subprocess, sys, wave
import numpy as np

A, OUT = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
CLIPS = {c['id']: c for c in json.load(open(os.path.join(A, 'clips.json')))}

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

def data(cid): return json.load(open(os.path.join(A, CLIPS[cid].get('src', CLIPS[cid]['proj']))))['data']

def fill_start(cid):
    """The bar 4 before the first fill part laid out ×2 or more"""
    pt = data(cid)['patterns']
    bar = 0
    for s, r in zip(pt['chain'], pt['chainRepeats']):
        if s is None: continue
        p = (pt.get('songParts') or [None] * 6)[s]
        if p and p.get('fill', 'none') != 'none' and r >= 2: return max(0, bar - 4)
        bar += r
    return 0

clips = {}
def clip(cid, label, song, start_bar=0):
    f = cid.replace('@', '-').replace('~', '-').replace('+', '-') + '.mp3'
    if f in clips: return f
    c = CLIPS[cid]
    bpm = data(cid)['transport']['tempo']
    bar = 4 * 60 / bpm
    x, sr = read(os.path.join(A, 'wav', cid + '.wav'))
    x = x[int(round(start_bar * bar * sr)):]
    nbars = (c.get('bars') or 8) - start_bar
    wav = os.path.join(OUT, f[:-4] + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '128k', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(wav)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 220)])
    secs = len(x) / sr
    clips[f] = {'song': song, 'label': f"{label}, {round(bpm)} BPM", 'secs': round(secs, 1), 'lufs': loud,
                'bars': [round(k * bar / secs, 4) for k in range(1, nbars + 1) if k * bar < secs],
                'peaks': [round(float(v), 2) for v in p / 0.9]}
    return f

DESC = {}
src = open(os.path.join(HERE, '..', '..', 'src', 'lib', 'styles', 'recipes.ts')).read()
for m in re.finditer(r"'([a-z]+-[a-z]+)': \{ description: '((?:[^'\\]|\\.)*)'", src): DESC[m.group(1)] = m.group(2).replace("\\'", "'")

SOUNDS = []
def flavour(group, fid, name, extra=''):
    songs = [clip(f'{fid}@{n}', f'Song {n}', f'{fid}@{n}') for n in (1, 2) if f'{fid}@{n}' in CLIPS]
    SOUNDS.append({'id': fid, 'group': group, 'key': name, 'name': name,
        'what': DESC[fid] + ' ' + extra + ('Two songs rolled in it, the first 24 bars of each (an intro first where the roll made one).' if len(songs) > 1 else 'A song rolled in it, its first 24 bars.'),
        'refs': [{'title': 'The songs', 'note': 'As Roll a song makes them now, exported by the app.', 'files': songs}],
        'cands': [{'k': 'Keep', 'title': 'Keep', 'note': 'Roll a song rolls it.', 'files': []},
                  {'k': 'Drop', 'title': 'Drop', 'note': 'Not in the style. (Or tell me what to change.)', 'files': []}]})

for fid, name in [('horror-haunted', 'Haunted'), ('horror-slasher', 'Slasher'), ('horror-dream', 'Dream')]: flavour('horror', fid, name)
for fid, name in [('beach-ska', 'Ska'), ('beach-reggae', 'Reggae'), ('beach-dub', 'Dub')]: flavour('beach', fid, name)
for fid, name in [('underwater-lagoon', 'Lagoon'), ('underwater-coral', 'Coral'), ('underwater-deep', 'Deep sea')]: flavour('water', fid, name)
for fid, name in [('idm-cutup', 'Cut-up'), ('idm-wonky', 'Wonky'), ('idm-clockwork', 'Clockwork')]: flavour('glitch', fid, name)
flavour('boss', 'game-chip', 'Chip boss', 'It was Chiptune, in a major key; now a minor boss fight. ')
flavour('boss', 'game-final', 'Final boss')
flavour('boss', 'game-adventure', 'Adventure', 'As it is today, the one flavour that isn\'t a boss fight: keep it in Boss battle, or retire it. ')

# The D fill
FILL = ['pop-synthpop@f_fill', 'lofi-chill@f_fill']
NAME = {'pop-synthpop': 'Synth-pop', 'lofi-chill': 'Chillhop'}
fs = {cid: fill_start(cid) for cid in FILL}
SOUNDS.append({'id': 'fill', 'group': 'fill', 'key': 'D\'s fill', 'name': 'A fill on a pattern repeated',
    'what': 'Your note: a pattern that ends in a drum fill, repeated ×4, played four fills in a row. Two songs, each from 4 bars before such a pattern to the bar after it (the waveform\'s lines are the bars). The rule in B: a fill plays on the last bar of 4 (or of 2) when every time the song plays that pattern it ends on such a bar, the beat going on under it; otherwise every bar, as now. It applies to every song, with a style or without.',
    'refs': [],
    'cands': [{'k': 'A', 'title': 'A · Every bar (today)', 'note': 'The pattern\'s last beat is a fill each time round, the beat cleared for it.',
               'files': [clip('before~' + c, NAME[c.split('@')[0]], c, fs[c]) for c in FILL]},
              {'k': 'B', 'title': 'B · Its last bar only', 'note': 'The fill on the 4th bar (Every 4/4 on its hits); the groove plays on the other three.',
               'files': [clip(c, NAME[c.split('@')[0]], c, fs[c]) for c in FILL]}]})

# Item 75 (and 68, 43) in rolled songs
def pair(sid, key, name, what, ids, without, label_with, label_without, note_with, note_without):
    SOUNDS.append({'id': sid, 'group': 'used', 'key': key, 'name': name, 'what': what, 'refs': [],
        'cands': [{'k': 'Use', 'title': label_with, 'note': note_with, 'files': [clip(i, lbl, i) for i, lbl in ids]},
                  {'k': 'Leave', 'title': label_without, 'note': note_without, 'files': [clip(f'{i}~{without}', lbl, i) for i, lbl in ids]}]})
pair('chop', 'Chop', 'Chop in rolled songs',
     'Chop on in some songs of Club (6 in 10), Drum and bass (5 in 10), Trap (4 in 10), Dub, Boss battle, Slasher, Haunted, Lo-fi, Synthwave and Hyperpop: mostly a Fill at each change of pattern (Stop, Brake or Roll), sometimes a Cut in the builds and breakdowns only (Club\'s trance gate, Slasher\'s 16ths); Cut-up always. Without it a style\'s roll turns Chop off. The first 24 bars of three songs.',
     [('house-deep@c_chop', 'Club · Deep'), ('dnb-neuro@c_chop', 'Drum and bass · Neuro'), ('trap-trap@c_chop', 'Trap')], 'nochop',
     'With Chop', 'Without', 'As rolled: a fill at each change.', 'The same songs, Chop off.')
pair('turns', 'Turns', 'A turn into the next phrase',
     'A note or two on the bar\'s last sixteenths, climbing into the next phrase, playing on the 4th bar of 4 only (item 75\'s Every on a pad): the Synth\'s and Bass\'s, each by its own chance, in about half the songs of Synthwave, Club, Lo-fi, Beach, Boss battle, Underwater and others. Pattern A, 8 bars: listen to bars 4 and 8.',
     [('synthwave-sunset@t_turn', 'Synthwave · Sunset, the Synth\'s'), ('beach-ska@t_turn+bassturn', 'Ska, the Synth\'s and Bass\'s')], 'noturn',
     'With turns', 'Without', 'As rolled.', 'The turns\' notes taken out.')
pair('strike', 'Strike', 'Drift\'s chords struck every bar',
     'Drift\'s Strike on every bar of the song, so its chords start again each bar (stabs, not a held pad): Final boss 9 songs in 10, Slasher 6, Uplifting trance 3. Pattern A, 8 bars.',
     [('game-final@s_strike', 'Final boss')], 'nostrike', 'Struck', 'Held', 'Each bar\'s chord starts again.', 'The chord held, as today.')
pair('snap', 'Snap', 'The snare\'s Snap',
     'Item 68\'s Snap on the snare\'s slot in half the songs of Drum and bass, Driving and Industrial, Synth-pop, Ska, Slasher and Final boss (4 in 10 of Boss). Pattern A, 8 bars.',
     [('dnb-liquid@n_snap', 'Drum and bass · Liquid')], 'nosnap', 'Snap on', 'Snap off', 'As rolled.', 'The same, Snap off.')

# More in every flavour
MORE = [('ambient-pulse', 'Ambient · Pulse'), ('synthwave-night', 'Synthwave · Night drive'), ('techno-driving', 'Club · Driving'), ('trance-uplifting', 'Club · Uplifting'),
        ('dnb-jungle', 'Drum and bass · Jungle'), ('trap-dark', 'Trap · Dark trap'), ('lofi-triphop', 'Lo-fi · Trip hop'), ('game-boss', 'Boss battle · Boss'),
        ('pop-hyperpop', 'Glitch · Hyperpop'), ('idm-warm', 'Glitch · Warm')]
SOUNDS.append({'id': 'more', 'group': 'more', 'key': 'More', 'name': 'More in every flavour',
    'what': 'Every flavour got more rhythms, riffs and a few sounds to roll from, and the things above where they suit it. A song from ten of them, the first 24 bars, as a check: nothing to pick unless something sounds wrong.',
    'refs': [{'title': 'Ten songs', 'note': 'As Roll a song makes them now.', 'files': [clip(f'{f}@m', n, f) for f, n in MORE]}],
    'cands': [{'k': 'Fine', 'title': 'Sounds fine', 'note': '', 'files': []},
              {'k': 'Off', 'title': 'Something\'s off', 'note': 'Tell me which, and what.', 'files': []}]})

GROUPS = {
    'horror': {'name': 'Horror (new)', 'short': 'Horror', 'html': ''},
    'beach': {'name': 'Beach (new)', 'short': 'Beach', 'html': ''},
    'water': {'name': 'Underwater level (new)', 'short': 'Underwater', 'html': '<p>Written fresh: no game\'s tune.</p>'},
    'glitch': {'name': 'Glitch: IDM\'s new flavours', 'short': 'Glitch', 'html': '<p>IDM becomes Glitch: Warm stays, Hyperpop joins it from Synth-pop &amp; hyperpop, and three new ones, so its songs don\'t all sound alike (your note 21).</p>'},
    'boss': {'name': 'Boss battle (Video game renamed)', 'short': 'Boss battle', 'html': '<p>Boss (the old Boss battle, with more riffs) stays, unless you say so; Chip boss and Final boss are new; Adventure is yours to keep or retire.</p>'},
    'fill': {'name': 'Fills on a repeated pattern', 'short': 'Fills', 'html': ''},
    'used': {'name': 'Item 75 and others in rolled songs', 'short': 'In songs', 'html': '<p>Your note after item 75: use Every and Chop in the songs where they help, not in every one. Each has its own chance per flavour; each pair is the same roll with it and without it.</p>'},
    'more': {'name': 'More in every flavour', 'short': 'More', 'html': '<p>Also, with no clip: <b>Synthwave &amp; synth-pop</b> is one style now (Outrun, Night drive, Sunset, Synth-pop) and <b>Club</b> is House, Techno and Trance (Deep, Acid, Driving, Hypnotic, Industrial, Uplifting, Progressive), still eleven styles; a project saved in an old one opens in the new one.</p>'},
}
ORDER = list(GROUPS)
SOUNDS.sort(key=lambda s: ORDER.index(s['group']))
LEDE = ('Item 76. Every clip is the app\'s own export of a song Roll a song made (seeded), as it rolls them on this branch. Keep or drop each new flavour; for the rest, pick A or B (or Use or Leave). The thin lines on each waveform are the bar lines; the number under each is its loudness (LUFS): the new flavours\' levels aren\'t matched to the others yet, that comes with the build. Then paste the line at the bottom back to me.')
FOOTER = ('<p>Nothing new is saved but which bars a fill plays on (with each slot\'s place in the song); a project from before loads as it was, and one saved in House, Techno, Trance or Synth-pop &amp; hyperpop opens in Club, Synthwave &amp; synth-pop or Glitch.</p>')

tpl = open(os.path.join(HERE, 'page.html')).read()
page = (tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
        .replace('/*GROUPS*/', json.dumps(GROUPS, ensure_ascii=False)).replace('/*LEDE*/', LEDE).replace('/*FOOTER*/', FOOTER))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
size = sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024
print(len(clips), 'clips', size, 'kB')
for f, c in clips.items(): print(f'{f:46s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s')
