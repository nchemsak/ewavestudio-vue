# make-page.py: page.html, from the last review page's look (../mockups-232/page.html) and body.html
import re
old = open('../mockups-232/page.html').read()
head = old[:old.index('<header>')]
head = head.replace('your notes after PR 232', 'your notes after PR 233')
head = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1A review page for a browser music app: nine notes answered in plain words, with pictures to choose from and sounds to play. A guitar helper in a window you can drag, new ambient sounds (a cafe, a city, a train, wolves), your own sound files as drums, a reversed guitar that swells once a bar, and tidier Sound and Pattern Tools parts. The choices copy as one line of text. Cream page, peach header, dark plum letters, green for what is chosen.', head)
head = head.replace('</style>', open('extra.css').read() + '</style>')
open('page.html', 'w').write(head + open('body.html').read())
