# A smooth, heavily distorted guitar, made in code: each string on its own through its own distortion (so a
# chord stays clear), then an amp, a speaker's roll-off, a chorus and a long dark reverb.
import sys,glob,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve,iirpeak,tf2sos
SR=44100; rng=np.random.default_rng(3)
sos=lambda t,f,n=2: butter(n,f,t,fs=SR,output='sos')
def peq(x,f,q,db):
    A=10**(db/40);w=2*np.pi*f/SR;al=np.sin(w)/2/q;b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A]
    from scipy.signal import lfilter
    return lfilter(np.array(b)/a[0],np.array(a)/a[0],x)
def string(midi,strums,T,bend,take,bright,sustain):
    f0=440*2**((midi-69)/12)*2**((take*4+rng.uniform(-3,3))/1200)
    f=f0*2**(bend/1200); ph=2*np.pi*np.cumsum(f)/SR
    t=np.arange(T)/SR; since=np.full(T,1e3); vel=np.zeros(T)
    for (a,v) in strums:
        a+=rng.uniform(0,.012); i=int(a*SR)
        if i<T: since[i:]=t[i:]-a; vel[i:]=v
    att=np.clip(since/.006,0,1); x=np.zeros(T); p=rng.uniform(.13,.2)
    for k in range(1,25):
        if f0*k>9000: break
        x+=np.sin(k*ph+rng.uniform(0,6))*np.sin(np.pi*k*p)/k*np.exp(-since*(1/sustain+bright*k*.25))
    return x*att*vel
def drive(x,g):
    u=resample_poly(x,4,1); return resample_poly(np.tanh(g*u),1,4)
def reverb(x,rt,lp,seed):
    r=np.random.default_rng(seed); n=int(rt*1.3*SR); t=np.arange(n)/SR
    ir=r.standard_normal(n)*10**(-3*t/rt)*np.clip(t/.05,0,1); ir=sosfilt(sos('low',lp),sosfilt(sos('high',180),ir)); ir/=np.sqrt((ir**2).sum())
    return fftconvolve(x,ir)[:len(x)]
def guitar(chords,T,strums,glide=0,gain=9,sustain=3.5,wet=.5,bright=.8,cab=3800,rt=3.4,bps=101/60):
    """chords: [(start s, [midi…])], strums: [(s, velocity)]"""
    t=np.arange(T)/SR; out=[]
    for take in (-1,1):
        bend=glide*(np.sin(2*np.pi*bps/2*t+take*.4)*.5-.5)+take*2*np.sin(2*np.pi*.23*t)
        mix=np.zeros(T)
        for c,(a,notes) in enumerate(chords):
            b=chords[c+1][0] if c+1<len(chords) else T/SR
            st=[s for s in strums if a-1e-3<=s[0]<b-1e-3]; e=min(T,int(b*SR)+300)
            for m in notes:
                s=string(m,st,T,bend,take,bright,sustain); g=np.ones(T); g[e-300:e]=np.linspace(1,0,min(300,e-(e-300))); g[e:]=0
                s=sosfilt(sos('high',140),s*g)
                mix+=drive(s,gain)*(.8 if m<52 else 1)
        x=np.tanh(mix/len(chords[0][1])*2.2)
        x=sosfilt(sos('high',95),x); x=sosfilt(sos('low',cab,4),x)
        x=peq(x,320,.9,-3); x=peq(x,2600,1,-4); x=peq(x,900,.8,1.5)
        d=(12+3*np.sin(2*np.pi*.35*t+take))/1000*SR; idx=np.arange(T)-d; ch=np.interp(idx,np.arange(T),x)
        out.append(x*.75+ch*.45)
    L=out[0]*.9+out[1]*.25; R=out[1]*.9+out[0]*.25
    return np.stack([L*(1-wet)+reverb((L+R*.6),rt,2600,1)*wet*1.1, R*(1-wet)+reverb((R+L*.6),rt,2600,2)*wet*1.1],1)
def load(d,part): return wavfile.read(glob.glob(f'{d}/*_{part}.wav')[0])[1].astype(float)
rms=lambda x: np.sqrt((x**2).mean())
def loud(x):  # K-weighted, the loud parts
    y=np.stack([sosfilt(sos('high',60),peq(x[:,c],3000,.5,4)) for c in (0,1)],1); n=int(.4*SR); p=np.array([(y[i:i+n]**2).sum(1).mean() for i in range(0,len(y)-n,n//2)]); p=p[p>p.max()*.05]; return 10*np.log10(p.mean())-.7
def put(name,x,target=-19):
    x=x*10**((target-loud(x))/20); pk=abs(x).max(); 
    if pk>.95: x=np.tanh(x/pk*1.1)*.9
    wavfile.write(name,SR,(np.clip(x,-1,1)*32767).astype(np.int16)); print(name,round(len(x)/SR,1),'s loud',round(loud(x),1),'peak',round(abs(x).max(),2))
if __name__=='__main__':
    beat=60/101; bar=4*beat
    S,B,D,Dr=[load('gz',p) for p in ('synth','bass','drums','drift')]; T=min(len(S),int(12*bar*SR)+int(3.5*SR))
    S,B,D,Dr=[x[:T] for x in (S,B,D,Dr)]
    A=[45,52,57,61,64]; E=[40,47,55,59,64]; Aadd=[45,52,57,59,64]
    pat='x.xxx.xxx.xxx.xx'; st=[(b*bar+i*beat/4, 1 if i%4==0 else .7) for b in range(12) for i,c in enumerate(pat) if c=='x']
    wall=[(0,A),(4*bar,E),(8*bar,Aadd)]
    ref=rms(B[:int(8*bar*SR)]+D[:int(8*bar*SR)])
    w=sys.argv[1]
    if w=='wall':
        g=guitar(wall,T,st,glide=38,gain=8,sustain=2.2,wet=.55); put('g-wall.wav',B*1.1+D*1.0+Dr*.8+g*ref/rms(g[:int(8*bar*SR)])*1.15)
    if w=='swell':
        g=guitar(wall,T,[(0,1),(2*bar,.8),(4*bar,1),(6*bar,.8),(8*bar,1),(10*bar,.8)],glide=10,gain=10,sustain=9,wet=.75,bright=.5,cab=2900,rt=4.5)
        env=np.clip((np.arange(T)/SR)%(2*bar)/1.2,.15,1)[:,None]; g=g*env
        put('g-swell.wav',B+D+S*.7+g*ref/rms(g[:int(8*bar*SR)])*.95)
    if w=='ring':
        ch=[(0,[45]),(4*bar,[40,47,52,64]),(8*bar,[45,52,57,69])]
        g=guitar(ch,T,[(4*bar,1),(8*bar,1),(10*bar,1)],glide=0,gain=16,sustain=12,wet=.45,bright=.35,cab=3600)
        # feedback: the top note an octave up, slowly taking over, with a slow vibrato
        t=np.arange(T)/SR; fb=np.zeros(T)
        for a,m in ((4*bar,76),(8*bar,81),(10*bar,76)):
            u=t-a; on=(u>0)&(u<(4 if a==4*bar else 2)*bar); f=440*2**((m-69)/12)*2**(9*np.sin(2*np.pi*5*u)*np.clip(u-1,0,1)/1200); fb+=np.where(on,np.sin(2*np.pi*np.cumsum(f)/SR)*np.clip((u-.8)/2.2,0,1)*np.exp(-np.clip(u-4,0,9)/3),0)
        fb=np.tanh(fb*1.5)*.10*abs(g).max(); g=g+np.stack([fb+reverb(fb,3,3000,4)*.5,fb*.8+reverb(fb,3,3000,5)*.5],1)
        put('g-ring.wav',B+D+S*.9+Dr*.8+g*ref/rms(g[int(4*bar*SR):int(8*bar*SR)])*1.0)
