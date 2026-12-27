# Clips for the page: python3 enc.py WAV_DIR OUT_DIR, each at about -18 LUFS, a short fade at its end
import os,re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
W,O=(a.rstrip('/')+'/' for a in sys.argv[1:3])
b=lambda bpm,n:n*240/bpm
J={'c-strings':('w0.drift',b(94,8)),'c-1':('w1.drift',b(94,8)),'c-2':('w2.drift',b(94,8)),'c-3':('w3.drift',b(94,8)),
 'n-1':('w1.synth',b(94,8)),'n-2':('w2.synth',b(94,8)),'n-3':('w3.synth',b(94,8)),
 's-1':('so1a.mix',b(94,14)),'s-2':('so2a.mix',b(69,10)),'s-3':('so3a.mix',b(122,16))}
def lufs(p,af=''):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af',af+'ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1]
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[0]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',r)[0])
def go(k):
    f,d=J[k]; p=W+f+'.wav'; l,pk=lufs(p); g=min(-18-l,-1-pk); t=d+1.6
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p,'-t',str(t),'-af',f'volume={g}dB,afade=t=out:st={t-1.5}:d=1.5','-c:a','libmp3lame','-q:a','4',O+k+'.mp3'],check=True)
    return k,round(d,2),lufs(O+k+'.mp3'),os.path.getsize(O+k+'.mp3')//1024
with ThreadPoolExecutor(3) as P:
    for r in P.map(go,J): print(r)
