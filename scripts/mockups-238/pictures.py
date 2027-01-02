# pictures.py SHOTS PAGE: the page's pictures, from the mockups' folder into the page's img/
import sys, os
from PIL import Image
M, O = sys.argv[1] + '/', sys.argv[2] + '/img/'
os.makedirs(O, exist_ok=True)
at = lambda a: Image.open(M + a + '.png').convert('RGB')
def save(i, b, w): i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) if w < i.width else i; i.save(O + b + '.jpg', quality=87, optimize=True); print(f"['{b}', {i.width}, {i.height}]")
def side(a, b, w, back='#fffdfa', gap=16):
    o = Image.new('RGB', (sum(x.width for x in a) + gap * (len(a) - 1), a[0].height), back); x = 0
    for i in a: o.paste(i, (x, 0)); x += i.width + gap
    save(o, b, w)
# The tab, front and back; the whole page with the backs; a small window
for k in 'ABC': side([at(f'{s}-{k}').crop((2120, 1000, 2880, 1900)) for s in 'FB'], 'flip-' + k, 1100); save(at('B-' + k), 'flip-' + k + '-page', 2000)
save(at('B-A').crop((60, 780, 2880, 2000)), 'cord', 1500); save(at('B-A'), 'cord-page', 2000); save(at('F-small'), 'small', 1400)
# The telephone: off, on
for l, k in [('now', '-'), ('A', 'f2'), ('B', 'f1'), ('C', 'f3')]:
    a = [at(f't-{k}-{z}') for z in ('off', 'on')]; w, h = a[0].size; side([x.crop((int(w * .6), 0, w, h)) for x in a], 'tel-' + l, 1180)
# The albums' keys and the export window, as they are and without
for n in ('was', 'new'): save(at(f'al-{n}-one').crop((990, 232, 2060, 480)), 'albums-' + n, 1070); save(at(f'ex-{n}').crop((0, 0, 940, 500)), 'export-' + n, 940)
