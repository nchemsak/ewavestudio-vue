# an.py WAV...  each file's loudness, peak, where its energy lies (dB), width, and how much its level swings
import sys,glob,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,stft
def load(f):
    sr,x=wavfile.read(f); x=x.astype(float)/(32768 if x.dtype==np.int16 else 2**31 if x.dtype==np.int32 else 1); return sr,(x if x.ndim>1 else np.stack([x,x],1))
def loud(x,sr):
    y=sosfilt(butter(2,60,'high',fs=sr,output='sos'),x,axis=0); h=sosfilt(butter(1,1500,'high',fs=sr,output='sos'),x,axis=0); y=y+.58*h
    n=int(.4*sr); p=np.array([(y[i:i+n]**2).sum(1).mean() for i in range(0,len(y)-n,n//2)]); p=p[p>p.max()*.03]; return 10*np.log10(p.mean()+1e-12)-.7
for f in sys.argv[1:]:
    sr,x=load(f); m=x.mean(1); X=np.abs(np.fft.rfft(m*np.hanning(len(m))))**2; fr=np.fft.rfftfreq(len(m),1/sr)
    b=lambda a,c: 10*np.log10(X[(fr>=a)&(fr<c)].sum()/X.sum()+1e-9); s=(x[:,0]-x[:,1])/2
    # flicker of the level at 2-12 Hz: how strummed; crest
    e=np.sqrt(np.convolve(m**2,np.ones(int(.02*sr))/int(.02*sr),'same'))[::int(.01*sr)]; e=e[20:int(len(e)*.85)]
    print(f.split('/')[-1].ljust(16),'loud %6.1f peak %.2f crest %4.1f | <120 %5.1f 120-350 %5.1f 350-1k %5.1f 1-2.5k %5.1f 2.5-5k %5.1f >5k %5.1f | centroid %5.0f | side %5.1f | level swing %4.1f dB'%(loud(x,sr),abs(x).max(),20*np.log10(abs(m).max()/np.sqrt((m**2).mean())),b(20,120),b(120,350),b(350,1000),b(1000,2500),b(2500,5000),b(5000,20000),(X*fr).sum()/X.sum(),10*np.log10((s**2).mean()/((m**2).mean()+1e-12)+1e-9),20*np.log10(np.percentile(e,95)/np.percentile(e,10))))
