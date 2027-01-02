import sys, json, zipfile, io, subprocess, numpy as np, wave
from concurrent.futures import ProcessPoolExecutor
def read(b): # (the app's stems: 32-bit float)
    at=12; sr=48000; ch=2
    while True:
        k=b[at:at+4]; n=int.from_bytes(b[at+4:at+8],'little')
        if k==b'fmt ': ch=int.from_bytes(b[at+10:at+12],'little'); sr=int.from_bytes(b[at+12:at+16],'little'); assert int.from_bytes(b[at+8:at+10],'little')==3
        if k==b'data': return np.frombuffer(b[at+8:at+8+n],np.float32).reshape(-1,ch).astype(np.float64),sr
        at+=8+n+(n&1)
def one(id):
    z=zipfile.ZipFile(f'wav/{id}.zip'); tempo=json.load(open(f'{id}.json'))['data']['transport']['tempo']; bar=240/tempo
    st={}
    for n in z.namelist():
        for k in ('synth','bass','drums','drift','tape'):
            if k in n.lower() and n.endswith('.wav'): st[k],sr=read(z.read(n))
    L=max(len(x) for x in st.values()); t=np.arange(L)/sr; a,b=4*bar,8*bar
    def gate(out,back): # the band leaves over `out` seconds and is back at the bar
        g=np.ones(L); g=np.where((t>=a)&(t<b),np.exp(-np.maximum(0,t-a)/out*3),g); pre=(t>=b-.01)&(t<b); g[pre]=0; return g[:,None]
    way=id[-1]; mix=np.zeros((L,2))
    for k,x in st.items():
        x=np.pad(x,((0,L-len(x)),(0,0))); g=1
        if k=='bass': g=1 if way=='A' else gate(.35,0)
        elif k=='drift': g=gate(1.6,0)
        elif k=='synth': g=gate(1.2,0)
        mix+=x*g
    end=int((12*bar+1.2)*sr); mix=mix[:end]; f=int(1.0*sr); mix[-f:]*=np.linspace(1,0,f)[:,None]
    db=lambda p,q: 10*np.log10(np.mean(mix[int(p*bar*sr):int(q*bar*sr)]**2)+1e-12)
    pk=np.abs(mix).max(); print(id,round(tempo),'rms before %.1f solo %s after %.1f peak %.2f'%(db(0,4),' '.join('%.1f'%db(i,i+1) for i in range(4,8)),db(8,12),pk), sorted(st))
    mix/=max(1,pk/.97); w=wave.open(f'{id}.wav','w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{id}.wav','-af','volume=1.4','-ar','44100','-c:a','libmp3lame','-q:a','5',f'solo-{id}.mp3'],check=True)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as ex: list(ex.map(one,sys.argv[1:] or ['11A','11B','11C','12A','12B','12C']))
