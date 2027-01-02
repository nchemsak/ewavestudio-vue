# make_page.py OLD OUT: the listening page, from item 106's (OLD, its index.html) with this item's words and decks
import sys
OLD, OUT = sys.argv[1:3]; s = open(OLD).read()
def cut(a, b, new):
    global s; i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
def swap(a, b):
    global s; assert s.count(a) >= 1, a; s = s.replace(a, b)
# The picture: of Roll a song's 66 kinds, how many have each thing today, and how many could
N = 66; rows = [('A real drummer', 6, 3), ('A bass that moves', 6, 3), ('Pump', 4, 6), ('A sweep', 4, 5), ('Drift\'s rarer sounds', 7, 8)]; svg = []
for i, (name, now, more) in enumerate(rows):
    y = 20 + i * 47; svg.append(f'<text x="6" y="{y}">{name}</text><text x="454" y="{y}" text-anchor="end"><tspan>{now} today</tspan><tspan class="p">, {more} to try</tspan></text>')
    svg += [f'<rect x="{6 + k * 6.8:.1f}" y="{y + 7}" width="5" height="16" rx="1.5" fill="{"#2b2541" if k < now else "#b81d74" if k < now + more else "#f0b94a"}"/>' for k in range(N)]
SVG = f'<svg viewBox="0 0 460 236" role="img" aria-label="Of Roll a song\'s 66 kinds of song: {"; ".join(f"{n}, {a} today and {b} to try" for n, a, b in rows)}" style="font:700 14.5px Recursive,sans-serif;fill:#2b2541">{"".join(svg)}</svg>'
cut('<title>', '<link rel="preconnect"', '''<title>Ephemeral Wave: Roll a song, caught up</title>
<meta name="claude:search" content="A listening page for a browser music app. Short clips of songs the app rolled, each as it is today and with something newer: a real drummer, a pumping mix, a sweep into the next part, a bass that moves, a guitar for the chords, and two drum solos in four kinds of song. The choices copy as one line of text. Cream page, dark plum letters, green for what is chosen.">
''')
cut('<header>', '<main>', f'''<header><div class="w"><div>
<h1>Roll a song, caught up</h1>
<p>Item 113, to pick by ear. The app rolled these songs and made <b>every clip itself</b>. The picture is its 66 kinds of song, and how many use each of the newer sounds.</p>
<p>Play a version, then press <b>Choose</b>. Skip a song and it stays as it is today. Only new rolls change: songs you've saved keep their sound.</p>
</div>{SVG}</div></header>

''')
cut('<main>', '<div class="bar">', '''<main>
<section><div class="w">
<h2>A real drummer</h2>
<p>The recorded drummer plays each song's own beat, as loud as today's drums. Two ways of playing in each.</p>
<div class="grid" id="drummer"></div>
</div></section>

<section><div class="w">
<h2>Pump</h2>
<p>Everything but the drums dips on each kick. Each song has the amount I think suits it, from half to three quarters. Some come out a little quieter: that's the dips.</p>
<div class="grid" id="pump"></div>
</div></section>

<section><div class="w">
<h2>A sweep as the song comes back</h2>
<p>Four bars before, four bars after. Choose more than one in a song and Roll a song will pick between them.</p>
<div class="grid" id="sweeps"></div>
</div></section>

<section><div class="w">
<h2>A bass that moves</h2>
<p>I kept these under the rest of the song, as you asked last time. In the two boss songs today's bass is hardly heard, so the new ones are a little louder than it, and still well under.</p>
<div class="grid" id="bass"></div>
</div></section>

<section><div class="w">
<h2>Drift's rarer sounds</h2>
<p>Strum, Reverse and Shimmer are the guitars. Trance is the chopped chord. Roll a song hardly ever uses them. What you choose joins today's sounds, so it comes up in some of that kind's songs, and today's in the rest.</p>
<div class="grid" id="chords"></div>
</div></section>

<section><div class="w">
<h2>Your two drum solos</h2>
<p>You picked both in a Downtempo song. Here they are in the other kinds that have the recorded drummer. In <b>A</b> the groove opens up and the bass stays. In <b>C</b> he goes round the kit and the others stop.</p>
<p>Skip these and I'll use both in all four. To leave one out, choose only the other.</p>
<div class="grid" id="solos"></div>
</div></section>
</main>

''')
cut('<dialog', '<script>', '')
cut("const N = (n, g)", "function show()", '''const N = (n, g) => `${n} <small>${g}</small>`;
const D = (id, title, g, ...v) => add('drummer', N(title, g), `Drummer in ${title}`, [['Today', `d-${id}-now`, T], ...v.map(([n, c, l]) => [n, `d-${id}-${c}`, l])]);
D('noir', 'Noir', 'Lofi', ['Dusty', 'dusty', 'Slowed down and worn, the hats half open, the snare late.'], ['Lazy', 'lazy', 'Laid back and a little cleaner.']);
D('gaze', 'Gaze', 'Daydream', ['Steady', 'steady', 'Even hats, a few soft snares, then the ride cymbal and a fill round the toms. As far back as today\\'s drums.'], ['Heavy', 'heavy', 'Harder, with half-open hats, in a bigger room. As far back as today\\'s drums.']);
D('chase', 'Chase', 'Nightmare', ['Steady', 'steady', 'The ticking clock becomes soft taps on a snare. He adds nothing of his own here.'], ['Heavy', 'heavy', 'The same soft taps, lower and in a bigger room.']);
const U = (id, title, g) => add('pump', N(title, g), `Pump in ${title}`, [['Today', `p-${id}-now`, T], ['Pump', `p-${id}-pump`, 'The music dips on every kick and swells back.']]);
U('progressive', 'Progressive', 'Club'); U('afro', 'Afro house', 'Club'); U('night', 'Night drive', 'Synthwave'); U('sunset', 'Sunset', 'Synthwave'); U('synthpop', 'Synth-pop', 'Synthwave'); U('hyperpop', 'Hyperpop', 'Synthwave');
const W = (id, title, g) => add('sweeps', N(title, g), `Sweep in ${title}`, [['Today', `s-${id}-now`, T], ['Wind', `s-${id}-wind`, 'A rush of air that rises into it.'], ['Boom', `s-${id}-boom`, 'A low boom and a falling wind as it lands.'], ['Both', `s-${id}-both`, 'The wind before, the boom as it lands.']], true);
W('progressive', 'Progressive', 'Club'); W('jersey', 'Jersey', 'Club'); W('outrun', 'Outrun', 'Synthwave'); W('jungle', 'Jungle', 'Drum and bass'); W('final', 'Final boss', 'Boss battle');
const B = (id, title, g, ...v) => add('bass', N(title, g), `Bass in ${title}`, [['Today', `b-${id}-now`, T], ...v.map(([n, l]) => [n, `b-${id}-${n.toLowerCase()}`, l])], true);
B('boss', 'Boss', 'Boss battle', ['Growl', 'A snarl on each note.'], ['Churn', 'Wide and thick, turning over slowly.']);
B('final', 'Final boss', 'Boss battle', ['Growl', 'A snarl that changes speed.'], ['Churn', 'Wide and thick, turning over slowly.']);
B('hyperpop', 'Hyperpop', 'Synthwave', ['Growl', 'A snarl that changes speed.'], ['Wobble', 'The tone opening and closing in threes.']);
const C = (id, title, g, ...v) => add('chords', N(title, g), `Chords in ${title}`, [['Today', `c-${id}-now`, T], ...v.map(([n, l]) => [n, `c-${id}-${n.toLowerCase()}`, l])], true);
const SH = 'A bright guitar brushed so fast that it blurs into one chord.', ST = 'A heavy strummed guitar that sags and comes back.', RE = 'The guitar turned round: each bar\\'s chord rises out of nothing into the next.', TR = 'A wide chord, chopped into sixteenths.';
C('gaze', 'Gaze', 'Daydream', ['Shimmer', SH], ['Strum', ST]);
C('slipstream', 'Slipstream', 'Experimental, the heaviest of its three', ['Shimmer', SH]);
C('cinematic', 'Cinematic', 'Ambient, the sunrise', ['Shimmer', SH]);
C('triphop', 'Trip hop', 'Lofi', ['Strum', ST], ['Reverse', RE]);
C('haunted', 'Haunted', 'Nightmare', ['Reverse', RE]);
C('witch', 'Witch house', 'Trap', ['Reverse', RE]);
C('night', 'Night drive', 'Synthwave', ['Strum', ST], ['Trance', TR]);
C('liquid', 'Liquid', 'Drum and bass', ['Trance', TR]);
const O = (id, title, g) => { add('solos', N(title, g), `Solo in ${title}`, [['A', `o-${id}-A`, 'The groove opens up, and the bass stays.'], ['C', `o-${id}-C`, 'Round the kit, alone.']], true); QS[QS.length - 1].solo = true; };
O('triphop', 'Trip hop', 'Lofi'); O('fuzz', 'Fuzz', 'Daydream'); O('jungle', 'Jungle', 'Drum and bass'); O('liquid', 'Liquid', 'Drum and bass');

''')
# (today's, or the new ones: never both)
swap("const toggle = (q, o, many) => { const had = P[q] || [];", "const toggle = (q, o, many) => { const had = (P[q] || []).filter(x => (x === 'Today') === (o === 'Today'));")
cut("  const b = e.currentTarget, got", "  try { await navigator", '''  const b = e.currentTarget, got = QS.filter(x => P[x.q]).map(x => `${x.q}: ${P[x.q].join(', ')}`), left = QS.filter(x => !P[x.q]), rest = left.some(x => !x.solo), solos = left.filter(x => x.solo).map(x => x.q.slice(8));
  const text = `${got.length ? got.join('. ') + '. ' : ''}${solos.length ? `Both solos in ${solos.join(', ')}. ` : ''}${rest ? 'The rest as today. ' : ''}Finish item 113.`;
''')
swap('r106-picks', 'r113-picks')
open(OUT, 'w').write(s)
