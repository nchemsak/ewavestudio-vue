# pictures.py MOCKUPS PAGE: the page's pictures, from the mockups' folder into the page's img/
import sys, os
from PIL import Image
M, O = sys.argv[1] + '/', sys.argv[2] + '/img/'
os.makedirs(O, exist_ok=True)
at = lambda a: Image.open(M + a + '.png').convert('RGB')
def save(i, b, w): i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); i.save(O + b + '.jpg', quality=86, optimize=True); print(b, i.size)
for k in ['now', 'A', 'B', 'C1', 'C2']: save(at('sound-' + k), 'sound-' + k, 1600)
c, d = at('sound-C1'), at('sound-C2'); o = Image.new('RGB', (c.width, c.height * 2 + 16), '#fffdfa'); o.paste(c, (0, 0)); o.paste(d, (0, c.height + 16)); save(o, 'sound-C', 1600)
def side(names, b, w, cut, back='#fffdfa'):
    a = [at(n).crop(cut) for n in names]; o = Image.new('RGB', (sum(x.width for x in a) + 16 * (len(a) - 1), a[0].height), back); x = 0
    for i in a: o.paste(i, (x, 0)); x += i.width + 16
    save(o, b, w)
W = at('tools-now').size; cut = (14, 74, W[0] - 10, W[1] - 10)
side(['tools-now'], 'tools-now', 660, cut); side(['tools-A', 'tools-Aopen'], 'tools-A', 1330, cut); side(['tools-BPads', 'tools-BLoudness', 'tools-BMove'], 'tools-B', 2000, cut)
for k in ['now', 'A', 'B', 'big', 'play']: save(at('guitar-' + k), 'guitar-' + k, 1440)
for k in ['now', 'A']: save(at('pedals-' + k), 'pedals-' + k, 1400)
save(at('drummer-load').crop((0, 0, 1500, 206)), 'drummer', 1200)
save(at('amb-A'), 'amb', 887)
save(at('file').crop((500, 60, 1460, 640)), 'file', 960)
save(at('gear-dim'), 'gear', 1200)
# (again: the follow-up page)
side(['tools2-C0', 'tools2-C1'], 'tools-C', 1330, cut); side(['tools2-D0', 'tools2-D1'], 'tools-D', 1330, cut); save(at('noise'), 'noise', 1096)
side(['pump-10', 'pump-40', 'pump-100'], 'pump', 1196, (0, 0) + at('pump-10').size)
