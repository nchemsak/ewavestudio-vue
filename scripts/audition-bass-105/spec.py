import sys,zipfile,io,numpy as np
from scipy.io import wavfile
from scipy.signal import stft
from PIL import Image,ImageDraw
out,bpm,bars=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); rows=[]
for f in sys.argv[4:]:
    if f.endswith('.zip'):
        z=zipfile.ZipFile(f); n=[x for x in z.namelist() if 'bass' in x][0]; sr,x=wavfile.read(io.BytesIO(z.read(n)))
    else: sr,x=wavfile.read(f)
    m=(x/(32768 if x.dtype==np.int16 else 1)); m=m.mean(1) if m.ndim>1 else m; m=m[:int(bars*240/bpm*sr)]
    F,T,S=stft(m,sr,nperseg=2048,noverlap=2048-256); P=20*np.log10(np.abs(S)+1e-6); fr=np.geomspace(35,6000,130); I=np.stack([P[np.searchsorted(F,v)] for v in fr[::-1]])
    I=np.clip((I+85)/60,0,1); im=Image.fromarray((np.stack([I**.8,I**1.6,.35+.3*I-.35*(I<.01)],-1)*255).astype('uint8')).resize((1500,170)); d=ImageDraw.Draw(im); d.text((6,4),f.split('/')[-1],fill='white')
    for k in range(int(bars*4)+1): d.line([(k/(bars*4)*1500,160 if k%4 else 140),(k/(bars*4)*1500,170)],fill='white')
    rows.append(im)
o=Image.new('RGB',(1500,174*len(rows)));[o.paste(r,(0,174*i)) for i,r in enumerate(rows)]; o.save(out)
