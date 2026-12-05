"""Offline procedural harbor sound design. No runtime synthesis or external recordings."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
import subprocess, tempfile
RATE=32000
rng=np.random.default_rng(3816)
out=Path(__file__).resolve().parents[1]/'dist/assets/harbor-audio'
def noise(n,lo,hi,slope=0):
 f=np.fft.rfftfreq(n,1/RATE)
 spectrum=rng.normal(size=len(f))+1j*rng.normal(size=len(f))
 weight=(1/(1+(lo/np.maximum(f,1))**6))*(1/(1+(f/hi)**6))*np.maximum(f,lo)**(-slope)
 x=np.fft.irfft(spectrum*weight,n);return x/(np.std(x)+1e-8)
def render(kind,duration):
 n=int(RATE*duration);t=np.arange(n)/RATE;channels=[]
 for side in range(2):
  phase=side*.4
  if kind=='wind':
   gust=.44+.17*np.sin(2*np.pi*t/duration+phase)+.12*np.sin(2*np.pi*3*t/duration+1.7)
   x=noise(n,90,1450,.65)*gust*.055+noise(n,850,4400,.2)*(.02+.012*np.sin(2*np.pi*7*t/duration+phase))
  elif kind=='ocean':
   swell=(.5+.5*np.sin(2*np.pi*5*t/duration+phase))**2
   smaller=(.5+.5*np.sin(2*np.pi*9*t/duration+1.3+phase))**3
   x=noise(n,65,750,.7)*(.045+.045*swell)+noise(n,550,5200,.25)*(.012+.055*swell+.015*smaller)
  else:
   x=noise(n,130,2200,.5)*.012
   # Irregular droplets, small bubbles, wet timber creaks and rope knocks.
   for i in range(44):
    start=int(rng.uniform(0,n));length=int(RATE*rng.uniform(.045,.19));u=np.arange(length)/RATE
    frequency=rng.uniform(650,1600);decay=rng.uniform(20,48)
    drop=np.sin(2*np.pi*(frequency*u+900*u*u))*np.exp(-u*decay)*(1-np.exp(-u*700))
    drop+=noise(length,900,6000)*np.exp(-u*90)*.18
    np.add.at(x,(start+np.arange(length))%n,drop*rng.uniform(.025,.09))
   for i in range(7):
    start=int(rng.uniform(0,n));length=int(RATE*rng.uniform(.35,1.4));u=np.arange(length)/RATE
    envelope=np.sin(np.pi*np.arange(length)/length)**2
    creak=noise(length,110,650,.2)*(.5+.5*np.sin(u*2*np.pi*29))
    creak+=.22*np.sin(2*np.pi*(180*u+12*u*u))*noise(length,20,75)
    np.add.at(x,(start+np.arange(length))%n,creak*envelope*rng.uniform(.025,.05))
  channels.append(x)
 data=np.array(channels).T
 # Periodic FFT beds and wrapped events already join; remove residual endpoint discontinuity.
 fade=int(RATE*.015)
 for c in range(2):
  delta=data[-1,c]-data[0,c];data[-fade:,c]-=np.linspace(0,delta,fade)
 data=np.clip(data,-.85,.85)
 with tempfile.TemporaryDirectory() as temp:
  wav=Path(temp)/'source.wav';wavfile.write(wav,RATE,(data*32767).astype(np.int16))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','128k',str(out/(kind+'.mp3'))],check=True)
 print(kind,'peak',round(float(abs(data).max()),3),'rms',round(float(np.sqrt(np.mean(data**2))),3))
for kind,seconds in [('wind',29),('ocean',37),('dock',31)]:render(kind,seconds)
