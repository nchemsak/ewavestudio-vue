# pictures.py SHOTS ROOMS OUT: the page's pictures from the shots (f2.cjs, ph.cjs, lay.cjs) and the renders (room.py)
import sys, base64, io
from PIL import Image, ImageFilter
S, R, O = (a.rstrip('/') + '/' for a in sys.argv[1:4])
def jpg(im, name, size=None, q=84): im = im.convert('RGB'); im = im.resize(size, Image.LANCZOS) if size else im; im.save(O + name + '.jpg', quality=q, optimize=True, progressive=True)
for n in ('now', 'a', 'b', 'c'): jpg(Image.open(S + f'G-{n}-1440.png'), 'fx-' + n, (1440, 900))
t = Image.new('RGB', (1600, 900), '#fffaf0'); a = Image.open(S + 'G-b-1180.png').convert('RGB'); b = Image.open(S + 'G-b-820.png').convert('RGB')
b = b.resize((625, 900), Image.LANCZOS); a = a.resize((950, round(950 * a.height / a.width)), Image.LANCZOS); t.paste(a, (0, (900 - a.height) // 2)); t.paste(b, (975, 0)); jpg(t, 'fx-tablet')
for n, f in (('now', 'now'), ('a', 'pha'), ('b', 'phb')): jpg(Image.open(S + f'P-{f}-390-0.png'), 'ph-' + n, (780, 1480))
for n, f, size in (('big', 'clear-2560', (1920, 1080)), ('lap', 'clear-1440', (1800, 1125)), ('back', 'clearback-1440', (1800, 1125))): Image.open(S + f'L-{f}.png').convert('RGBA').resize(size, Image.LANCZOS).save(O + f'syn-{n}.webp', quality=84, method=6)
if R != '-/':
    for n, f in (('studio', 'all'), ('dungeon', 'dungeon'), ('beach', 'beach')): jpg(Image.open(R + f + '.png'), 'room-' + n, None, 86)
    # (softer, as far off as it is, and further into the window than it was drawn)
    t = Image.open(R + 'tree.png').convert('RGBA'); a = t.getchannel('A').filter(ImageFilter.GaussianBlur(4)); w = Image.new('L', t.size, 0); w.paste(a, (-120, 0)); w.paste(a.crop((t.width - 120, 0, t.width, t.height)).transpose(Image.FLIP_LEFT_RIGHT), (t.width - 120, 0)); k = Image.new('RGBA', t.size, (17, 24, 34, 0)); k.putalpha(w); k.save(O + 'tree.webp', quality=80, method=6)
    m = Image.open(R + 'mask.png').convert('L').resize((960, 540)); a = Image.new('RGBA', m.size, (0, 0, 0, 0)); a.putalpha(m); f = io.BytesIO(); a.save(f, 'WEBP', quality=70, alpha_quality=60, method=6); open(O + 'mask.css', 'w').write(':root{--mask:url(data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode() + ')}\n')
    h = Image.open(R + 'all.png').convert('RGBA'); h.alpha_composite(Image.open(O + 'syn-big.webp').convert('RGBA')); jpg(h, 'hero', (1280, 720))
