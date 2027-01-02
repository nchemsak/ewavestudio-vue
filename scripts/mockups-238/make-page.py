# make-page.py OUT: the review page, from the last rounds' look (../mockups-233/again-page.html, ../mockups-234/body.html) and body.html
import re, sys
old = open('../mockups-233/again-page.html').read(); last = open('../mockups-234/body.html').read()
cut = lambda a, b: last[last.index(a):last.index(b, last.index(a))]
head = old[:old.index('<header>')].replace('<title>Ephemeral Wave: three things, drawn again</title>', '<title>Ephemeral Wave: your notes after PR 238</title>')
head = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1A review page for a browser music app: seven notes answered in plain words, with pictures to choose from. Three tabs that flip the panels over to their cables, three telephones for a lo-fi guitar pedal, and a bug in falling notes explained. The choices copy as one line of text. Cream page, peach header, dark plum letters, green for what is chosen.', head)
head = head.replace('</style>', open('extra.css').read() + '</style>')
body = open('body.html').read().replace('CARDS\n', cut('const cards =', 'const C =')).replace('BIG\n', cut('const big =', '// The choices: kept')).replace('PICKS\n', cut('try { P = JSON', '}\n</script>'))
body = body.replace("${(P.Plan || [])[0] === 'Small screens first' ? 112 : 117}", '119')
open(sys.argv[1], 'w').write(head + body)
