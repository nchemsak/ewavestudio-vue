# the mixes and the bass alone, out of the zips, the ringing end cut to 1.5 s and faded
import sys,glob,zipfile,io,os,json,numpy as np
from scipy.io import wavfile
S=sys.argv[1]; os.makedirs(S+'/cut',exist_ok=True); J={c['id']:c for c in json.load(open(S+'/v/clips.json'))}
def put(id,part,out):
    z=zipfile.ZipFile(f'{S}/v/wav/{id}.zip'); n=[x for x in z.namelist() if x.endswith(f'_{part}.wav')][0]; sr,x=wavfile.read(io.BytesIO(z.read(n))); x=x/(32768 if x.dtype==np.int16 else 1)
    bpm=json.load(open(f"{S}/v/{J[id]['proj']}"))['data']['transport']['tempo']; n=int((J[id]['bars']*240/bpm+1.5)*sr); x=x[:n].copy(); k=int(1.4*sr); x[-k:]*=np.linspace(1,0,k)[:,None]**1.5
    wavfile.write(f'{S}/cut/{out}.wav',sr,(np.clip(x,-1,1)*32767).astype(np.int16)); return len(x)/sr
for id in J: print(out:=id, round(put(id,'mix',id),1), end='; ')
for id in ['s-churn','s-growl','s-talk','s-wobble']: put(id,'bass',id+'-alone')
put('b-heavy-now','bass','s-now-alone')
