# list.py OUT.json fuzz1,fuzz2 1,2,3  the songs to roll, for ../audition-songs-90/roll.cjs
import json,sys
json.dump([{'id':f"{k}@{n}",'style':'daydream','flavor':k,'seed':3000+37*int(n)} for k in sys.argv[2].split(',') for n in sys.argv[3].split(',')],open(sys.argv[1],'w'))
