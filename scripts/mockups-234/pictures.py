# pictures.py SHOTS PAGE: the page's pictures, from the mockups' folder into the page's img/
import sys, os
from PIL import Image
M, O = sys.argv[1] + '/', sys.argv[2] + '/img/'
os.makedirs(O, exist_ok=True)
at = lambda a: Image.open(M + a + '.png').convert('RGB')
def save(i, b, w): i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) if w else i; i.save(O + b + '.jpg', quality=86, optimize=True); print(f"['{b}', {i.width}, {i.height}]")
def side(a, b, w, back='#fffdfa', gap=16):
    o = Image.new('RGB', (sum(x.width for x in a) + gap * (len(a) - 1), a[0].height), back); x = 0
    for i in a: o.paste(i, (x, 0)); x += i.width + gap
    save(o, b, w)
for l, c in zip('ABCDE', ['c1', 'c2', 'c3', 'c4', 'c5']):
    save(at(f'cord-{c}').crop((260, 0, 1660, 330)), 'cord-' + l, 1300); save(at(f'page-{c}-analog'), 'cord-' + l + '-page', 1600)
t = [at(f'page-c5-{k}').crop((760, 0, 2010, 330)) for k in ['analog', 'synthwave', 'dark', 'flat']]
o = Image.new('RGB', (1250 * 2 + 16, 330 * 2 + 16), '#fffdfa'); [o.paste(x, ((k % 2) * 1266, (k // 2) * 346)) for k, x in enumerate(t)]; save(o, 'cord-themes', 1400)
for l, k in [('now', '-'), ('A', 'p1'), ('B', 'p2'), ('song', 'p1-song')]: save(at('phone-' + k), 'phone-' + l, 620)
for l, k in [('now', '-'), ('A', 't1'), ('B', 't2'), ('C', 't3')]: save(at(f'tab-{k}-820').crop((20, 200, 880, 1270)), 'tab-' + l, 760)
for l, k in [('now', '-'), ('A', 'f1'), ('B', 'f2'), ('C', 'f3')]:
    a = [at(f'tel-{k}-{z}') for z in ('off', 'on')]; w, h = a[0].size; side([x.crop((int(w * .41), 0, w, h)) for x in a], 'tel-' + l, 1200)
save(at('telp-f1').crop((1900, 250, 2380, 1020)), 'tel-phone', 420)
for l, k in [('now', '-'), ('capo', 'gn_capo'), ('small', 'g1_gn'), ('along', 'along')]: save(at('fsm-' + k), 'gtr-' + l, 860)
