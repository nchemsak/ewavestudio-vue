import numpy as np
from guitar import *
beat=60/101; bar=4*beat
def one(d,tag):
    M=load(d,'mix'); A=load(d,'ambience'); n=min(len(M),len(A),int(8*bar*SR)); M=M[:n];A=A[:n]; mus=M-A; t=np.arange(n)/SR
    f=lambda x,s: np.stack([sosfilt(s,x[:,0]),sosfilt(s,x[:,1])],1)
    def width(x,w): m=x.mean(1,keepdims=True); return m+(x-m)*w
    A=A*rms(mus)/rms(A)*10**(-9/20)   # about where Level 30 % sits under a song, a little up so it can be judged
    far=width(f(f(A,sos('low',620,2)),sos('low',1500,1)),.25); far*=rms(A)/rms(far)*.8
    hi=f(A,sos('high',2500,1)); near=width(A+hi*1.3,1.7); near*=rms(A)/rms(near)*1.25
    ph=(t%bar)/bar; swell=.12+.88*np.sin(np.pi*ph)**2
    pb=(t%beat)/beat; duck=.12+.88*np.clip(pb*1.35,0,1)**1.5
    br=A*np.where(t<4*bar,swell,duck)[:,None]*1.35
    for k,x in (('now',A),('far',far),('near',near),('breathe',br)): put(f'a-{tag}-{k}.wav',mus+x,-20)
import sys; one(*sys.argv[1:3])
