# Item 73's pick page: the mockups' photos (where a pattern gets its own pedals and mix) and the
# audition (Roll a song's intros, breakdowns and builds with pedals of their own: none, light or
# bold), every clip as an MP3 with its waveform (bar lines, and the parts' starts in pink) and its
# loudness (LUFS, ffmpeg's ebur128).
# python3 make_page.py DIR SHOTS PAGE_DIR (DIR: clips.json, cut/ and wav/; SHOTS: the photos
# mock73.cjs took; PAGE_DIR gets index.html, audio/ and shots/).
import json, os, re, shutil, struct, subprocess, sys, wave
import numpy as np

A, SHOTS, OUT = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'shots'), exist_ok=True)
CLIPS = {c['id']: c for c in json.load(open(os.path.join(A, 'clips.json')))}

def read(path):
    b = open(path, 'rb').read()
    off, ch, sr, bits = 12, None, None, None
    while off < len(b):
        cid, n = b[off:off + 4], struct.unpack('<I', b[off + 4:off + 8])[0]
        if cid == b'fmt ':
            ch, sr = struct.unpack('<HI', b[off + 10:off + 16]); bits = struct.unpack('<H', b[off + 22:off + 24])[0]
        if cid == b'data':
            x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
            if bits == 16: x /= 32768
            return x.reshape(-1, ch), sr
        off += 8 + n + (n & 1)

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.split('Summary')[-1])
    return float(m[0]) if m else None

def data(cid): return json.load(open(os.path.join(A, CLIPS[cid]['proj'])))['data']

PART = {'intro': 'intro', 'breakdown': 'breakdown', 'build': 'build'}
def spans(cid):
    """Each bar's part (its slot's energy), the song's chain laid out"""
    pt = data(cid)['patterns']
    out = []
    for s, r in zip(pt['chain'], pt['chainRepeats']):
        if s is None: continue
        p = (pt.get('songParts') or [None] * 6)[s]
        e = (p or {}).get('energy')
        out += [e if e in PART else 'the song'] * r
    return out

def mmss(t): return f'{int(t // 60)}:{int(t % 60):02d}'

clips = {}
def clip(cid, label):
    f = cid.replace('@', '-').replace('~', '-') + '.mp3'
    if f in clips: return f
    c = CLIPS[cid]
    bpm = data(cid)['transport']['tempo']
    bar = 4 * 60 / bpm
    start, end = c.get('start', 0), c['bars']
    x, sr = read(os.path.join(A, 'wav', cid + '.wav'))
    x = x[int(round(start * bar * sr)):]
    # Its bars, and two more for the tails
    x = x[:int(round((end - start + 2) * bar * sr))]
    fade = int(0.5 * sr)
    x[-fade:] *= np.linspace(1, 0, fade)[:, None]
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
    # Where each part starts in the clip (the pink lines), named in the caption
    sp = spans(cid)
    marks, said = [], []
    for k in range(start, min(end, len(sp))):
        if k == start or sp[k] != sp[k - 1]:
            t = (k - start) * bar
            if k > start: marks.append(round(t / secs, 4))
            said.append(f'{sp[k]} {mmss(t)}')
    clips[f] = {'song': cid.split('~')[1], 'label': f"{label}, {round(bpm)} BPM: {', '.join(said)}", 'secs': round(secs, 1), 'lufs': loud,
                'bars': [round(k * bar / secs, 4) for k in range(1, end - start + 2) if k * bar < secs], 'marks': marks,
                'peaks': [round(float(v), 2) for v in p / 0.9]}
    return f

def shot(name, cap):
    shutil.copy(os.path.join(SHOTS, name + '.png'), os.path.join(OUT, 'shots', name + '.png'))
    return ['shots/' + name + '.png', cap]

SOUNDS = []

# Where the switch is
SOUNDS.append({'id': 'full', 'group': 'look', 'key': 'Full view', 'name': 'On a computer (the Full view)',
    'what': 'B is the pattern showing, with pedals of its own (the reverb wetter, the delay on); E has its own too. Everything you turn on the Effects card, or on the rail\'s mixer, then plays in B only; the other patterns play the song\'s. Copy copies them with the pattern.',
    'refs': [],
    'cands': [
        {'k': 'A', 'title': 'A · Two ribbons, Song | B', 'note': 'One on the Effects card (the pedals), one over the mixer (Level, Pedals, FX), each on its own. A dot on the key of a pattern that has either (E, B).',
         'files': [], 'imgs': [shot('full-a-fx', 'The Effects card'), shot('full-a-rail', 'The rail: the mixer\'s ribbon by STEPS')]},
        {'k': 'B', 'title': 'B · One switch, JUST B', 'note': 'On the Effects card: the pedals and the mix together. Over the mixer a tag while B has its own; a dot on each key that has.',
         'files': [], 'imgs': [shot('full-b-fx', 'The Effects card'), shot('full-b-rail', 'The rail')]},
        {'k': 'C', 'title': 'C · A lamp under each pattern', 'note': 'Nothing new on the cards but a tag while the pattern showing has its own; the lamp under a pattern key turns its own on and off (lit: B and E), the pedals and the mix together.',
         'files': [], 'imgs': [shot('full-c-fx', 'The Effects card'), shot('full-c-rail', 'The rail: the lamps under A–F')]},
    ]})
SOUNDS.append({'id': 'simple', 'group': 'look', 'key': 'Simple view', 'name': 'On a tablet (the Simple view)',
    'what': 'The FX page edits the pattern showing (B, picked with A–F at the bottom). Under the lo-fi deck, in the room that was empty: whether these pedals play in the whole song or in B only. Its levels (the sliders by the machines) go with it.',
    'refs': [],
    'cands': [
        {'k': 'A', 'title': 'A · A ribbon, Whole song | Just B', 'note': 'Both choices in words.', 'files': [], 'imgs': [shot('simple-a', 'The FX page, 1180 × 820')]},
        {'k': 'B', 'title': 'B · One key, Just B', 'note': 'Lit in B\'s colour while B has its own.', 'files': [], 'imgs': [shot('simple-b', 'The FX page, 1180 × 820')]},
    ]})
SOUNDS.append({'id': 'phone', 'group': 'look', 'key': 'Phone', 'name': 'On a phone',
    'what': 'Item 62\'s direction: only if it stays simple. The FX page\'s knobs always edit what the pattern showing plays. On this page the instrument switch (SYN BASS DRUM DRIFT) changes nothing, so its place is free.',
    'refs': [],
    'cands': [
        {'k': 'A', 'title': 'A · SONG | JUST B', 'note': 'In the instrument switch\'s place, on the FX page only.', 'files': [], 'imgs': [shot('phone-a', 'The FX page, 731 × 331')]},
        {'k': 'B', 'title': 'B · Just a label', 'note': 'Nothing to switch on the phone: while B has pedals of its own (set on a computer or tablet, or by Roll a song) the label says so; otherwise the instrument switch, as now.', 'files': [], 'imgs': [shot('phone-b', 'The FX page, 731 × 331')]},
    ]})

# What Roll a song does with it
NAME = {'synthwave-outrun': 'Synthwave · Outrun', 'beach-dub': 'Beach · Dub', 'lofi-lofi': 'Lo-fi', 'underwater-lagoon': 'Underwater · Lagoon',
        'house-deep': 'Club · Deep', 'synthwave-night': 'Synthwave · Night drive', 'dnb-neuro': 'Drum and bass · Neuro', 'trance-uplifting': 'Club · Uplifting'}
def part(pid, key, name, what, songs, notes):
    SOUNDS.append({'id': pid, 'group': 'sound', 'key': key, 'name': name, 'what': what, 'refs': [],
        'cands': [{'k': k, 'title': t, 'note': notes[k], 'files': [clip(f'{k.lower()}~{s}', NAME[s.split('@')[0]]) for s in songs]}
                  for k, t in (('None', 'None · as today'), ('Light', 'Light'), ('Bold', 'Bold'))]})

part('intro', 'Intros', 'An intro of its own',
     'Four songs that open with an intro (E), then A. Each clip: the intro, then A\'s first 4 bars (the pink line).',
     ['synthwave-outrun@1_intro', 'beach-dub@1_intro', 'lofi-lofi@1_intro', 'underwater-lagoon@1_intro'],
     {'None': 'The song\'s pedals throughout.',
      'Light': 'As from an old tape: the lo-fi pedal on (or older if the song has it), the drums a little lower.',
      'Bold': 'As from a radio: the lo-fi pedal on with Phone, every machine through the pedals; A opens up.'})
part('breakdown', 'Breakdowns', 'A breakdown of its own',
     'Two songs into a breakdown (C, and D in Night drive). Each clip: 4 bars before it, the breakdown, and in Deep the build and the drop after it.',
     ['house-deep@1_breakdown', 'synthwave-night@1_breakdown'],
     {'None': 'The song\'s pedals throughout.',
      'Light': 'A bigger room: the reverb wetter and longer, Drift and the Synth further into it.',
      'Bold': 'A much bigger room, and echoes going left and right (1/8 dotted), the bass softer.'})
part('build', 'Builds', 'A build of its own',
     'Two songs with a build (D, one bar) after a long breakdown, into the drop. The breakdown in these clips is the same candidate\'s, so listen to the bar before the drop and the tails into it.',
     ['dnb-neuro@1_build', 'trance-uplifting@1_build'],
     {'None': 'The song\'s pedals throughout.',
      'Light': 'Echoes come in at 1/16 (or ring longer if the song has them).',
      'Bold': 'The drive on, the drums into the pedals, echoes at 1/16 ringing on into the drop.'})

GROUPS = {
    'look': {'name': 'Where you give a pattern its own', 'short': 'Look',
             'html': '<p>Built in the app behind a switch on the branch and photographed. Pick one for each.</p>'},
    'sound': {'name': 'Roll a song\'s intros, breakdowns and builds', 'short': 'Sound',
              'html': '<p>Each clip is the app\'s own export of a song Roll a song made (seeded), the same song in all three: only the pedals and the mix of its intro, breakdown or build differ. At the next part the song\'s come back at the bar, the tails ringing on. Pick one for each part (a part can be None).</p>'},
}
ORDER = list(GROUPS)
SOUNDS.sort(key=lambda s: ORDER.index(s['group']))
LEDE = ('Item 73: a pattern can have pedals and a mix of its own, or play the song\'s (as every pattern does today). Two questions: where you turn it on (computer, tablet, phone), and what Roll a song does with it. Then paste the line at the bottom back to me.')
FOOTER = ('<p>Saved with the project, per pattern; a project from before plays the song\'s everywhere, as it does now. The live engine gets it with the build: the pedals switch at the bar line, and the echoes and reverb of the pattern before ring on.</p>')

tpl = open(os.path.join(HERE, 'page.html')).read()
page = (tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
        .replace('/*GROUPS*/', json.dumps(GROUPS, ensure_ascii=False)).replace('/*LEDE*/', LEDE).replace('/*FOOTER*/', FOOTER))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
size = sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024
print(len(clips), 'clips', size, 'kB')
for f, c in clips.items(): print(f'{f:46s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s  {c["label"]}')
