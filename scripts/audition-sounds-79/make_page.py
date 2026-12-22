# Item 79's audition, the page: every clip as an MP3 with its waveform (the bar lines marked, the
# drop's bar in mint) and its loudness (LUFS, ffmpeg's ebur128).
# python3 make_page.py DIR PAGE_DIR (DIR: clips.py's and render.cjs's; PAGE_DIR gets index.html
# and audio/). A drop clip is cut to its bars (2 before the drop, 4 from it), the others whole.
# The clips are as loud as the app plays them; "Match loudness" turns each song's louder clips
# in a section down to its quietest.
import json, os, re, struct, subprocess, sys, wave
import numpy as np

D, OUT = sys.argv[1:3]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
CL = {c['id']: c for c in json.load(open(os.path.join(D, 'clips.json')))}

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

NAMES = {
    'alone-snare': 'The Snare alone', 'alone-crack': 'The Crack alone', 'alone-clap': 'The Clap alone',
    'techno-driving': 'Club (Driving)', 'trance-uplifting': 'Club (Uplifting)', 'dnb-neuro@2': 'Drum and bass (Neuro)',
    'trap-trap@3': 'Trap', 'game-final@1': 'Boss battle (Final boss)', 'synthwave-outrun': 'Synthwave (Outrun)',
    'pop-synthpop': 'Synth-pop', 'dnb-liquid': 'Drum and bass (Liquid)', 'house-deep': 'Club (Deep)',
    'cym-china': 'The China alone', 'cym-sizzle1': 'Sizzle, bright, alone', 'cym-sizzle2': 'Sizzle, trashy, alone',
}
clips = {}
def clip(id, song):
    f = id + '.mp3'
    if f in clips: return f
    if id.startswith('cym-'):
        x, sr = read(os.path.join(D, 'cym', id[4:] + '.wav')); bpm, b0, nb, mark = None, 0, None, None
    else:
        c = CL[id]; x, sr = read(os.path.join(D, 'wav', id + '.wav')); bpm = c['tempo']
        b0, nb = c['trim'] or (0, None); mark = 2 if c['trim'] else None
    bar = 4 * 60 / bpm if bpm else None
    if nb:
        x = x[int(b0 * bar * sr): int((b0 + nb) * bar * sr)].copy()
        k = int(0.03 * sr); x[-k:] *= np.linspace(1, 0, k)[:, None]
    wav = os.path.join(OUT, id + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '160k', os.path.join(OUT, 'audio', f)], check=True)
    loud = lufs(wav)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    p = np.array([b.max() for b in np.array_split(a, 220)])
    secs = len(x) / sr
    clips[f] = {'song': song, 'label': NAMES[song] + (f', {bpm} BPM' if bpm and not song.startswith('alone') else ''), 'secs': round(secs, 1), 'lufs': loud,
                'bars': [round(k * bar / secs, 4) for k in range(1, 64) if bar and k * bar < secs - 0.05],
                'mark': round(mark * bar / secs, 4) if mark else None,
                'peaks': [round(float(v), 2) for v in p / max(0.9, p.max())]}
    return f
def files(pre, songs, post): return [clip(f'{pre}-{s}-{post}' if pre else s, s) for s in songs]

CHOP = ['synthwave-outrun', 'techno-driving', 'trap-trap@3']
DROP = ['techno-driving', 'trance-uplifting', 'dnb-neuro@2', 'trap-trap@3', 'game-final@1']
SIZ = ['techno-driving', 'trap-trap@3']
ALONE = ['alone-snare', 'alone-crack', 'alone-clap']
SNAPSONGS = ['pop-synthpop', 'dnb-liquid', 'house-deep']
def snap(k): return [clip(f'snap-{s}-{k}', s) for s in ALONE + SNAPSONGS]

SOUNDS = [
    {'id': 'cut', 'name': 'A gentler Chop',
     'what': 'Chop\'s Cut, a fifth choice beside Scatter (Scatter stays as it is). Three songs held on pattern A for 8 bars, Chop on at full Depth, no Fill: Off, today\'s Scatter, then each candidate. Every repeat is of the music just played, cut at the 16th lines, so the beat never stops.',
     'label': 'Roll a song:', 'where': 'uses Scatter in Glitch\'s Cut-up (all through) and Hyperpop\'s builds. The cut you pick could take Hyperpop\'s place, or come into a few more styles\' builds; say if you\'d like that.',
     'refs': [{'title': 'Chop off', 'note': 'The pattern as it plays.', 'files': files('chop', CHOP, 'off')},
              {'title': 'Scatter, as now', 'note': 'A beat in three repeats its first 16th, 32nd or 8th all through the beat.', 'files': files('chop', CHOP, 'scatter')}],
     'cands': [{'k': 'A', 'title': 'A · Skip', 'note': 'Now and then (a beat in four) one 16th is played twice, like a record catching: the beat nudged, not stuttered.', 'files': files('chop', CHOP, 'skip')},
               {'k': 'B', 'title': 'B · Drop-out', 'note': 'Now and then (a beat in four) a 16th or an 8th goes silent, with soft edges: a breath in the beat.', 'files': files('chop', CHOP, 'dropout')},
               {'k': 'C', 'title': 'C · Spread', 'note': 'Scatter\'s beats, but each repeat at most an 8th: a 16th twice, or an 8th twice. Half as busy as Scatter.', 'files': files('chop', CHOP, 'spread')}]},
    {'id': 'drop', 'name': 'The drop',
     'what': 'In Roll a song, where a form has a build (Build & drop, and Club\'s Repetitive): the build thinned in the low end (no bass), then on beat 1 of the drop a long 808 note held through the bar and sliding down an octave at beat 3, under a ringing cymbal, the beat half-time (kick on 1, snare on 3, the hats on 8ths). The 808 sits 3 to 5 dB above the song\'s low end, as a drop hits. Then the song carries on as it was. Five songs, 2 bars before the drop and 4 from it; the mint line is the drop.',
     'label': 'The 808 note', 'where': 'is the song\'s own Bass sound, on a new pattern F (the drop), so it fits the song. Trap\'s songs have no build today, so here it was rolled in Build & drop.',
     'refs': [{'title': 'As rolled today', 'note': 'The build (its fill bar), then the main part straight back.', 'files': files('drop', DROP, 'now')}],
     'cands': [{'k': 'A', 'title': 'A · The 808 drop', 'note': 'The thin build, then the drop under the kit\'s China.', 'files': files('drop', DROP, 'a')},
               {'k': 'B', 'title': 'B · The sizzle drop', 'note': 'The same, under a new Sizzle cymbal (bright, below) ringing about 2 seconds.', 'files': files('drop', DROP, 'b')},
               {'k': 'C', 'title': 'C · The gap drop', 'note': 'The build\'s last beat silent (a held Drift chord, as in Final boss, rings through), then the 808 drop under the China.', 'files': files('drop', DROP, 'c')}]},
    {'id': 'sizzle', 'name': 'The Sizzle cymbal',
     'what': 'A new cymbal for the kit, with rivets that rattle as it rings: alone, then on two songs\' drops. Each is as loud as the China at its hit. Pick one if you\'d like a Sizzle (for the drop, and in the kit\'s list for any Drums slot), or none to keep to the China.',
     'label': 'Its size:', 'where': 'about 200 kB more in the kit\'s download (726 kB now), fetched once, as the kit is.',
     'refs': [{'title': 'The China, as now', 'note': 'The kit\'s China: rings 0.8 s.', 'files': [clip('cym-china', 'cym-china')] + files('drop', SIZ, 'a')}],
     'cands': [{'k': 'A', 'title': 'A · Sizzle, bright', 'note': 'High and airy, rivets fizzing: rings about 2 s.', 'files': [clip('cym-sizzle1', 'cym-sizzle1')] + files('drop', SIZ, 'b')},
               {'k': 'B', 'title': 'B · Sizzle, trashy', 'note': 'Lower and rougher, a China\'s cousin with rivets: rings about 1.5 s.', 'files': [clip('cym-sizzle2', 'cym-sizzle2')] + files('drop', SIZ, 'b2')}]},
    {'id': 'snap', 'name': 'Snap evened',
     'what': 'Snap sharpens a hit\'s start, but makes it louder too: the Snare +4.2 LU alone, the Crack +3.6, the Clap +1.0. A trim with Snap on, so it sharpens without the jump. The three snares alone (beats 2 and 4), then three songs\' snare slots, 4 bars.',
     'label': 'Saved songs:', 'where': 'a song saved with Snap on gets a slightly quieter snare with any trim; Snap off sounds as it did.',
     'refs': [{'title': 'Snap off', 'note': 'The hit as the kit has it.', 'files': snap('off')},
              {'title': 'Snap on, as now', 'note': 'The start +9.5 dB, back in about 6 ms: louder overall.', 'files': snap('now')}],
     'cands': [{'k': 'A', 'title': 'A · Fixed, −3 dB', 'note': 'Every sound 3 dB down with Snap on: the Snare and Crack still a little louder than off, the Clap quieter.', 'files': snap('fixed')},
               {'k': 'B', 'title': 'B · Matched', 'note': 'Each sound trimmed by its own amount (worked out from the hit, its Tune and Decay), so it\'s as loud with Snap as without.', 'files': snap('matched')},
               {'k': 'C', 'title': 'C · Half', 'note': 'Half of Matched\'s trim: a little louder with Snap, about +2 LU on the Snare, as a snappier hit might be.', 'files': snap('half')}]},
    {'id': 'where', 'name': 'Where the drop\'s cymbal lives',
     'what': 'Club\'s and Trap\'s kits have no cymbal in their four Drums slots, and a project has one kit for the whole song, so the drop\'s cymbal needs a home. In this audition it\'s a hit played on its own.',
     'label': 'Either way:', 'where': 'it plays in Play and in the export alike, at the Drums level and through Drums\' pedals.',
     'refs': [],
     'cands': [{'k': 'A', 'title': 'A · A crash mark on a chain cell', 'note': 'A fourth row on each chain cell (beside Chop\'s): the cell starts with a cymbal on beat 1. Roll a song marks its drop; you can mark any cell, a rolled song or your own. Recommended: you see what plays, and it needs no slot.', 'files': []},
               {'k': 'B', 'title': 'B · In a Drums slot', 'note': 'Roll a song puts the cymbal in a slot where its kit has room, and the drop pattern plays it. Club and Trap would lose their open hat for the whole song, so their drops would have none.', 'files': []}]},
]

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
for f, c in clips.items(): print(f'{f:42s} {c["lufs"]:6.1f} LUFS {c["secs"]:5.1f} s')
