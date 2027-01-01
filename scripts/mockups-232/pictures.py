# pictures.py MOCKUPS PAGE: the page's pictures, from the mockups' folder into the page's img/
import sys, os
from PIL import Image
M, O = sys.argv[1] + '/', sys.argv[2] + '/img/'
os.makedirs(O, exist_ok=True)
at = lambda a: Image.open(M + a + '.png').convert('RGB')
def save(i, b, w): i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); i.save(O + b + '.jpg', quality=86, optimize=True); print(b, i.size)
for a in ['drums-now', 'drums-A']: save(at(a), a, 1400)
save(at('drums-list'), 'drums-list', 560)
for a in ['open-now', 'open-all', 'open-album', 'open-pick']: save(at(a), a, 900)
for g in '012': save(at('chop-' + g), 'chop-' + g, 630)
for k in 'ABC': # File to past the longest name, three songs one under another
    b = [at(f'bar-{k}{i}').crop((250, 0, 1590, 103)) for i in range(3)]
    o = Image.new('RGB', (1340, 103 * 3 + 16), '#fffdfa')
    for n, x in enumerate(b): o.paste(x, (0, n * 111))
    save(o, 'bar-' + k, 1340)
for k in 'AB': # Sub at 0, 50 and 100 %
    b = [at(f'bass-{k}{s}') for s in (0, 50, 100)]
    o = Image.new('RGB', (b[0].width * 3 + 24, b[0].height), '#fffdfa')
    for n, x in enumerate(b): o.paste(x, (n * (x.width + 12), 0))
    save(o, 'bass-' + k, 1400)
