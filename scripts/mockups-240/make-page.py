# make-page.py IMG OUT: the review page, in the last rounds' look (../mockups-233/again-page.html, ../mockups-234/body.html), from body.html
import re, sys
old = open('../mockups-233/again-page.html').read(); last = open('../mockups-234/body.html').read()
cut = lambda a, b: last[last.index(a):last.index(b, last.index(a))]
head = old[:old.index('<header>')].replace('<title>Ephemeral Wave: three things, drawn again</title>', '<title>Ephemeral Wave: the four knobs</title>')
head = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1A review page for a browser synthesizer: three new layouts for its volume, tempo, swing and feel knobs, each pictured on a computer, a tablet and a phone. Pick one for each screen size and copy the choices as one line of text. Cream page, peach header, dark plum letters, green for what is chosen.', head)
head = head.replace('</style>', open('extra.css').read() + '</style>')
body = open('body.html').read().replace('CARDS\n', cut('const cards =', 'const C =')).replace('BIG\n', cut('const big =', '// The choices: kept')).replace('PICKS\n', cut('try { P = JSON', '}\n</script>') + '}\n</script>\n</body></html>\n')
body = body.replace('See it on the whole page', 'See it larger').replace("${(P.Plan || [])[0] === 'Small screens first' ? 112 : 117}", '122')
open(sys.argv[2], 'w').write(head + body)
