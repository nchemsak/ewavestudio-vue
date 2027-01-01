# pictures.py MOCKUPS PAGE: the page's pictures, from the mockups' folder into the page's img/
import sys, os
from PIL import Image
M, O = sys.argv[1] + '/', sys.argv[2] + '/img/'
os.makedirs(O, exist_ok=True)
def j(a, b, w, top=0):
    i = Image.open(M + a + '.png').convert('RGB'); i = i.crop((0, top, i.width, i.height))
    i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); i.save(O + b + '.jpg', quality=84, optimize=True); print(b, i.size)
for a in ['quest-map', 'quest-level', 'file-A', 'file-B', 'file-C', 'guitar-dock', 'guitar-float', 'guitar-solo']: j(a, a, 1400)
for a in ['bar-now', 'bar-long', 'bar-none']: # the bar's middle: File to the switch of views
    i = Image.open(M + a + '.png').convert('RGB').crop((360, 0, 2130, 168)).resize((1400, 133), Image.LANCZOS); i.save(O + a + '.jpg', quality=84, optimize=True)
j('help', 'help', 1260)
for t, cs in dict(analog=['amber', 'oxblood', 'cream'], synthwave=['pink', 'violet', 'cyan'], dark=['blue', 'silver', 'violet']).items():
    for c in cs: j(f'cable-{t}-{c}', f'cable-{t}-{c}', 900)
for a in ['tools-now', 'tools-A', 'tools-B']: j(a, a, 900)
j('drift-now', 'drift-now', 900); j('drift-A', 'drift-A', 900); j('drift-C', 'drift-B', 900)
j('pat-A-big', 'pat', 1260); j('labels-A', 'labels', 780); j('mod-A-big', 'mod-A', 1260); j('mod-B-big', 'mod-B', 1260); j('song-big', 'song', 1260)
