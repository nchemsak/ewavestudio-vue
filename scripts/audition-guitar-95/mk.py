# mk.py DIR SPEC...  SPEC: id=proj[:cells[:body[:wave]]]   cells: e.g. 1x4,2x4
import json,sys,os,copy
D=sys.argv[1]; os.makedirs(D+'/p',exist_ok=True); clips=[]
def deep(o,f):
    if isinstance(o,dict): return {k:deep(v,f) for k,v in o.items()}
    if isinstance(o,list): return [deep(v,f) for v in o]
    return f(o)
for s in sys.argv[2:]:
    i,r=s.split('='); q=(r.split(':')+['','',''])[:4]; j=json.load(open(q[0])); d=j['data']; p=d['patterns']
    if q[1]:
        c=[x.split('x') for x in q[1].split(',')]; p['chain']=[int(a) for a,_ in c]+[None]*(16-len(c)); p['chainRepeats']=[int(b) for _,b in c]+[1]*(16-len(c)); p['chainOn']=True
    if q[2]: d['drift']['sound']['body']=q[2]; d['drift']['sound']['voicing']='open' if q[2]=='wall3' else 'lowroot'
    if q[2]=='strings': d['drift']['sound']['body']='swarm'
    if q[3]: j['data']=d=deep(d,lambda x: q[3] if isinstance(x,str) and x.startswith('ring') else x)
    json.dump(j,open(f'{D}/p/{i}.json','w')); clips.append({'id':i,'proj':f'p/{i}.json','play':'chain','stems':True})
json.dump(clips,open(D+'/clips.json','w'))
