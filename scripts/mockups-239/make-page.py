# make-page.py IMG OUT: the review page, in the last rounds' look (../mockups-233/again-page.html, ../mockups-234/body.html), from body.html
import re, sys
old = open('../mockups-233/again-page.html').read(); last = open('../mockups-234/body.html').read()
cut = lambda a, b: last[last.index(a):last.index(b, last.index(a))]
head = old[:old.index('<header>')].replace('<title>Ephemeral Wave: three things, drawn again</title>', '<title>Ephemeral Wave: your notes after PR 239</title>')
head = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1A review page for a browser music app: six notes answered in plain words, with pictures to choose from. Three layouts for a page of guitar pedals, a phone\'s bottom row of keys, and a live demo of a synth standing on an old table in a cozy studio at dusk, a dungeon or a beach hut, with rain and wind at the window. The choices copy as one line of text. Cream page, peach header, dark plum letters, green for what is chosen.', head)
head = head.replace('</style>', open('extra.css').read() + open(sys.argv[1] + '/mask.css').read() + '</style>')
body = open('body.html').read().replace('CARDS\n', cut('const cards =', 'const C =')).replace('BIG\n', cut('const big =', '// The choices: kept')).replace('PICKS\n', cut('try { P = JSON', '}\n</script>') + '}\n</script>\n</body></html>\n')
body = body.replace('See it on the whole page', 'See it larger')
body = body.replace("${(P.Plan || [])[0] === 'Small screens first' ? 112 : 117}", '120')
open(sys.argv[2], 'w').write(head + body)
