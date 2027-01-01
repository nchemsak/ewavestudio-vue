# make_page.py OLD OUT SVG: the listening page, from item 105's (OLD, its index.html) with this item's words and decks
import sys, re
OLD, OUT, SVG = sys.argv[1:4]; s = open(OLD).read()
def cut(a, b, new):
    global s; i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
cut('<title>', '<link rel="preconnect"', '''<title>Ephemeral Wave: a real drummer, and sweeps</title>
<meta name="claude:search" content="A listening page for a browser music app. Six songs, each with today's drums, a drummer made in code and a drummer recorded, in the song or the drums alone. Then four songs going into their drop, with a wind, a climbing note, a thinning mix or a boom. Pictures show two places for each set of controls. The choices copy as one line of text. Cream page, dark plum letters, green for what is chosen.">
''')
cut('<header>', '<main>', f'''<header><div class="w"><div>
<h1>A real drummer, and sweeps</h1>
<p>Item 106, to pick by ear. The app made <b>every clip itself</b>, with the song's own pedals and mix.</p>
<p>Play a version, then press <b>Choose</b>. Skip a song and it stays as it is today. Only new rolls change: songs you've saved keep their sound.</p>
</div>{open(SVG).read()}</div></header>

''')
cut('<main>', '<div class="bar">', '''<main>
<section><div class="w">
<h2>Two drummers, side by side</h2>
<p>Both play exactly the same thing. They keep the song's own beat, then add what a person would: soft snares between the loud ones, a kick moved now and then, a small turn in the fourth bar and a fill in the eighth. No two bars are quite the same, but the song plays the same every time you start it.</p>
<div class="cards">
<div><h3>Made</h3><p>Every hit is worked out by the app, as its own drums are. Soft hits are duller, not only quieter. I measured the recorded drums and made these to match. It would add almost nothing to the app: about 26 kB.</p></div>
<div><h3>Recorded</h3><p>75 hits by a real drummer, Austin McMahon, on a kit in a shop in Boston, with the sound of the room. They're free for any use. It would add about 900 kB, fetched only when a song first uses it.</p></div>
</div>
</div></section>

<section><div class="w">
<h2>Which songs get a drummer</h2>
<p>Every version's drums are as loud as today's. <b>Drums alone</b> is the best way to hear Made against Recorded.</p>
<p>It's simplest if you choose the same drummer everywhere. If you mix them, the app will have both.</p>
<div class="grid" id="kinds"></div>
</div></section>

<section><div class="w">
<h2>Sweeps into the drop</h2>
<p>Each clip is the four bars before a song's drop and the four after it. Choose more than one in a song and Roll a song will pick between them.</p>
<div class="grid" id="sweeps"></div>
</div></section>

<section><div class="w">
<h2>Where the controls go</h2>
<p>If you skip these two, I'll go with my pick.</p>
<div class="pick" data-q="Drummer place"><b>The drummer, on Drums' Sound page</b><div class="opts" id="dp" style="--m:430px"></div></div>
<div class="pick" data-q="Sweep place"><b>The sweep, in the Song part</b><div class="opts" id="sp" style="--m:430px"></div></div>
<p style="margin-top:16px">Both would be in the Simple view and on the phone too, made to match your pick.</p>
</div></section>
</main>

''')
s = s.replace("img/bassA.jpg", "img/drumA.jpg").replace("r105-picks", "r106-picks").replace("Finish item 105.", "Finish item 106.")
cut("deck($('s')", "document.querySelectorAll('.pick')", '''const N = (n, g) => `${n} <small>${g}</small>`;
const D = (id, title, g, line) => add('kinds', N(title, g), title, [['Today', `d-${id}-now`, T], ['Made', `d-${id}-code`, line], ['Recorded', `d-${id}-real`, line]], false, ['In the song', 'Drums alone']);
D('jungle', 'Jungle', 'Drum and bass', 'The busiest: a break sped up and driven hard, as if off an old record.');
D('liquid', 'Liquid', 'Drum and bass', 'Lighter and cleaner. It moves to the ride cymbal after four bars.');
D('triphop', 'Trip hop', 'Lofi', 'Slowed down and dusty, the snare a little behind the beat.');
D('downtempo', 'Downtempo', 'Lofi, the dusty break', 'Loose and unhurried, with the highs rolled off.');
D('dreampop', 'Dream pop', 'Daydream', 'Plain and steady in a bigger room, then the ride cymbal, then the toms.');
D('fuzz', 'Fuzz', 'Daydream', 'Heavy, with half-open hats and the most room of all.');
const W = (id, title, g) => add('sweeps', N(title, g), `Sweep in ${title}`, [['Today', `s-${id}-now`, T], ['Wind', `s-${id}-rush`, 'A rush of air that rises and flutters faster and faster.'], ['Climb', `s-${id}-climb`, 'A note in the song\\'s key, sliding up two octaves.'], ['Thin', `s-${id}-thin`, 'No new sound. The whole song loses its lows, then it\\'s all back on the drop.'], ['Boom', `s-${id}-land`, 'Nothing before the drop, then a low boom and a falling wind on it.'], ['Wind and boom', `s-${id}-rushland`, 'The wind before the drop, the boom on it.']], true);
W('trance', 'Trance', 'Club'); W('dubstep', 'Heavy dubstep', 'Club'); W('halftime', 'Halftime', 'Drum and bass'); W('techno', 'Driving', 'Club, techno');

// The pictures
const cards = (host, list) => { $(host).innerHTML = list.map(([o, title, line, img, w, h, mine]) => `<div class="c"><button class="o" type="button" data-o="${o}"><strong>${title}${mine ? ' <em>my pick</em>' : ''}</strong><img src="img/${img}.jpg" width="${w}" height="${h}" alt="${title}"><small>${line}</small></button><button class="z" type="button" data-z="${img}" aria-label="Look closer: ${title}">Look closer</button></div>`).join(''); };
cards('dp', [
  ['A', 'A. Machine or Drummer', 'One switch for the whole kit. The screen shows your pattern filled in and what the drummer adds in outline. Your pads stay as you set them.', 'drumA', 1965, 576, 1],
  ['B', 'B. More sounds on the shelf', 'Pick real drums one by one, so a real snare can sit beside an electronic kick. But it\\'s harder to see that someone is playing, and there\\'s room for only one knob.', 'drumB', 1965, 576],
]);
cards('sp', [
  ['A', 'A. A key of its own', 'Beside the crash key. Each cell can have a sweep, a crash or both.', 'sweepA', 938, 576, 1],
  ['B', 'B. In the crash\\'s window', 'One key fewer, but a sweep can only lead into a crash.', 'sweepB', 938, 576],
]);
''')
open(OUT, 'w').write(s)
