# make-page.py EIGHT.json OUT: the review page, from the last round's look (../mockups-233/again-page.html) and body.html
import re, sys
old = open('../mockups-233/again-page.html').read()
head = old[:old.index('<header>')]
head = head.replace('<title>Ephemeral Wave: three things, drawn again</title>', '<title>Ephemeral Wave: your notes after PR 234</title>')
head = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1A review page for a browser music app: six notes answered in plain words, with pictures to choose from and a drum solo to play. Five ways to join two panels with a cord, a new order for a small window, a tidier tablet panel with bigger knobs, a telephone key on a guitar pedal, and easier guitar chords with fret numbers. The choices copy as one line of text. Cream page, peach header, dark plum letters, green for what is chosen.', head)
head = head.replace('</style>', open('extra.css').read() + '</style>')
open(sys.argv[2], 'w').write(head + open('body.html').read().replace('/*EIGHT*/', open(sys.argv[1]).read()))
