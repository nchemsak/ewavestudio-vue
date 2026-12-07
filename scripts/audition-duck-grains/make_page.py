# Item 39's audition, part 2: every clip as an MP3 with its waveform, and the page.
# python3 make_page.py RAW_DIR OUT_DIR (RAW_DIR: render.cjs's WAVs; OUT_DIR gets index.html and audio/)
# The grain candidates are matched in loudness to today's grains (alone to alone, with the drums
# to with the drums), so none wins by being louder; the Duck clips are as the app plays them,
# since how far the level dips is the point.
import json, os, struct, subprocess, sys, wave
import numpy as np

RAW, OUT = sys.argv[1:3]
os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)

def read(path):
    b = open(path, 'rb').read()
    ch, sr, bits = struct.unpack('<H', b[22:24])[0], struct.unpack('<I', b[24:28])[0], struct.unpack('<H', b[34:36])[0]
    off = 12
    while b[off:off + 4] != b'data': off += 8 + struct.unpack('<I', b[off + 4:off + 8])[0]
    n = struct.unpack('<I', b[off + 4:off + 8])[0]
    x = np.frombuffer(b[off + 8:off + 8 + n], '<f4' if bits == 32 else '<i2').astype(float)
    if bits == 16: x /= 32768
    return x.reshape(-1, ch), sr

rms = lambda x: float(np.sqrt(np.mean(x ** 2)))
clips = {}
def save(name, title, note, like=None):
    x, sr = read(os.path.join(RAW, name + '.wav'))
    if like is not None: x = x * (rms(read(os.path.join(RAW, like + '.wav'))[0]) / max(rms(x), 1e-9))
    peak = np.max(np.abs(x))
    if peak > 0.95: x = x * 0.95 / peak
    wav = os.path.join(OUT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '192k', os.path.join(OUT, 'audio', name + '.mp3')], check=True)
    os.remove(wav)
    a = np.max(np.abs(x), axis=1)
    bins = np.array_split(a, 160)
    p = np.array([b.max() for b in bins])
    clips[name + '.mp3'] = {'title': title, 'note': note, 'secs': round(len(x) / sr, 1),
                            'peaks': [round(float(v), 2) for v in p / max(p.max(), 1e-9)]}

ALONE_D, DRUMS_D = 'Drift alone, Depth 100 % (the drums muted: they still key it)', 'With the drums, Depth 50 %'
save('duck-ref', 'Reference: no Duck', 'Drift (Strings, held steady) over Am Am C G, and the Drums (Kit, Four: a kick every beat), the reverb on')
duck = {
    'today': ('A · Today', 'Down to 1 − Depth in 5 ms (50 %: −6 dB), most of the way back within 180 ms'),
    'new': ('B · The new curve', 'Depth in dB (50 %: −12 dB, 100 %: silent), held down for 30 % of the way to the next kick, then easing back up, full just before it'),
    'new-reverb': ('C · The new curve, the reverb ducked too', 'As B, and the reverb\'s return dips with it (every machine\'s reverb), so its tail doesn\'t refill the dip'),
}
for k, (t, n) in duck.items():
    save(f'duck-{k}-drums', t, n + ' · ' + DRUMS_D)
    save(f'duck-{k}-alone', t, n + ' · ' + ALONE_D)

save('grain-ref', 'Reference: Drift as a wave', 'Strings, held steady, over Am Am C G: Particle 0')
fine = {
    'today': ('A · Today: at random', '40 ms grains at random times, about 30 a second, left and right each their own'),
    'grid32': ('B · On 1/32', 'A grain every 1/32 (62 ms at 120 BPM), alternating left and right, each as long as the grid\'s step, its level varying a little'),
    'grid64': ('C · On 1/64', 'A grain every 1/64 (31 ms), alternating left and right, each as long as the grid\'s step, its level varying a little'),
    'fineEven': ('D · Evenly spread (round 2)', 'Today\'s grains, not on the tempo, but evenly spread instead of at random times: about 30 a second on each side, each nudged a little. A shimmer without the clumps and gaps'),
}
for k, (t, n) in fine.items():
    save(f'fine-{k}', t, n + ' · Drift alone, Particle 70 %', None if k == 'today' else 'fine-today')
    save(f'fine-{k}-drums', t, n + ' · With the drums', None if k == 'today' else 'fine-today-drums')
spin = {
    'today': ('A · Today\'s Drops: at random', '90 ms drops at random times, about 6 a second on each side'),
    'spin1': ('B · Spin over 1 bar', 'A run of drops at each bar, alternating left and right: a 1/32 apart at first, slowing like a roulette ball to rest a beat before the next bar line'),
    'spin2': ('C · Spin over 2 bars', 'One spin every 2 bars, slowing for longer; the ball rests for most of a beat before it spins again'),
    'spinChord': ('D · Spin per chord', 'A new spin at each new chord: here Am for 2 bars (one long spin), then C and G a bar each'),
    'bounce2': ('Bounce, over 2 bars (round 2)', 'A dropped ball: a drop at the bar line, then each bounce sooner and softer than the last, until it rests'),
    'rise2': ('Rise, over 2 bars (round 2)', 'Spin backwards: slow at first, then faster and louder, crowding into the next bar line, a build'),
}
for k, (t, n) in spin.items():
    save(f'spin-{k}', t, n + ' · Drift alone, Particle 100 %', None if k == 'today' else 'spin-today')
    save(f'spin-{k}-drums', t, n + ' · With the drums', None if k == 'today' else 'spin-today-drums')

SOUNDS = [
    {'id': 'duck', 'name': 'Duck',
     'what': 'Drift\'s Pulse on Duck: Drift\'s level dips at every hit of the Drums machine\'s slot 1 (the kick), the pumping of a compressor keyed from a kick. Today 50 % only dips to −6 dB and is back within 180 ms, which the kick hides. Drift sends 60 % to the reverb, whose tail comes after the dip and fills it.',
     'where': 'the gates (1/4, 1/8, 1/16) get the same depth in dB, so a 50 % gate clearly gates, and with no kick in slot 1 Duck dips on every beat.',
     'ref': ['duck-ref.mp3'], 'cands': {k: [f'duck-{v}-drums.mp3', f'duck-{v}-alone.mp3'] for k, v in zip('ABC', duck)}},
    {'id': 'fine', 'name': 'Fine grains',
     'what': 'Wave ↔ particle on Fine: the held chord broken into short grains. Today they fall at random times, the left and the right each their own, which can sound chaotic. Locked to the tempo they fall on a grid, left and right taking turns.',
     'where': 'the Fine key stays; its grains change, the same live and exported, counted from Play.',
     'ref': ['grain-ref.mp3'], 'cands': {k: [f'fine-{v}.mp3', f'fine-{v}-drums.mp3'] for k, v in zip('ABCD', fine)}},
    {'id': 'spin', 'name': 'Drops → Spin',
     'what': 'Wave ↔ particle on Drops: today 90 ms drops at random times. As Spin, a roulette wheel: a run of drops that starts fast and slows to rest, starting again at each bar, every 2 bars or at each new chord.',
     'where': 'the Drops key would read Spin (a project saved with Drops gets Spin). At 100 % the chord is only the drops, so the rest at the end of each spin is silent; lower, the chord carries on under it.',
     'ref': ['grain-ref.mp3'], 'cands': {k: [f'spin-{v}.mp3', f'spin-{v}-drums.mp3'] for k, v in zip('ABCD', list(spin)[:4])}},
    {'id': 'shapes', 'name': 'Spin\'s shapes', 'multi': True,
     'what': 'Round 2: B, C and D would be one row of keys beside Spin, its length (1 bar, 2 bars, 4 bars, Chord), so all three stay. Its shape could be a second choice: keep every shape you\'d like to be offered.',
     'where': 'all three here are over 2 bars, as your pick C; any shape you keep works with every length.',
     'ref': [], 'cands': {'Spin': ['spin-spin2.mp3', 'spin-spin2-drums.mp3'], 'Bounce': ['spin-bounce2.mp3', 'spin-bounce2-drums.mp3'], 'Rise': ['spin-rise2.mp3', 'spin-rise2-drums.mp3']}},
]

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page.html')).read()
page = tpl.replace('/*CLIPS*/', json.dumps(clips)).replace('/*SOUNDS*/', json.dumps(SOUNDS, ensure_ascii=False))
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(len(clips), 'clips', sum(os.path.getsize(os.path.join(OUT, 'audio', c)) for c in clips) // 1024, 'kB')
