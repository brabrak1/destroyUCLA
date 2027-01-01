"""The bulldozer's engine, public/sounds/engine.m4a: a long loop cut from a recording of a real one, made softer and even, so that it can run for a while without tiring anybody.
The recording is "G15-18-Bulldozer Driving" by craigsmith, public domain (CC0), freesound.org/people/craigsmith/sounds/438113
python scripts/engine-sound.py <the recording as a 48 kHz mono wav> [wav to write as well]     needs numpy, scipy, soundfile, and ffmpeg on the path"""
import os,sys,subprocess,tempfile,numpy as np,soundfile as sf
from scipy.signal import butter,sosfiltfilt,stft,istft
from scipy.ndimage import median_filter,uniform_filter1d
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/sounds/engine.m4a'); FROM,TO,LONG,OVER=11.5,27.5,9.,.6 # seconds: the steady stretch, about how long the loop is, and how long its end fades into its start
x,SR=sf.read(sys.argv[1]); assert SR==48000 and x.ndim==1; x=x[int(FROM*SR):int(TO*SR)]
# Squeals of the tracks: whatever sticks out of the spectrum around it, from 500 Hz up, is pressed down to it
f,t,Z=stft(x,SR,nperseg=4096,noverlap=3072); m=np.abs(Z); around=median_filter(m,(41,1))*1.5+1e-9; Z*=np.where(f[:,None]>500,np.minimum(1,around/np.maximum(m,1e-9)),1); x=istft(Z,SR,nperseg=4096,noverlap=3072)[1]
x=sosfiltfilt(butter(2,70,'high',fs=SR,output='sos'),x); x=sosfiltfilt(butter(1,1100,'low',fs=SR,output='sos'),x) # as from a few steps away: the rumble and the knock, without the hiss
loud=lambda s: np.sqrt(uniform_filter1d(x**2,int(s*SR)))+1e-6
x=x/loud(1.2); x=x/np.maximum(1,(loud(.01)/1.5))**.6; x=np.tanh(x/3.2)*3.2 # the same level throughout, knocks rounded off
# The seam: where the sound a loop later is most like itself
o=int(OVER*SR); a=x[:o]; best=max(range(int((LONG-1)*SR),int((LONG+1)*SR),24),key=lambda n: np.dot(a[::4],x[n:n+o][::4])/np.linalg.norm(x[n:n+o][::4])); like=np.dot(a,x[best:best+o])/np.linalg.norm(a)/np.linalg.norm(x[best:best+o])
w=np.linspace(0,1,o); g=1/np.sqrt(w**2+(1-w)**2+2*w*(1-w)*max(0,like)); y=x[:best].copy(); y[:o]=(x[:o]*w+x[best:best+o]*(1-w))*g; y*=.11/y.std(); assert abs(y).max()<.95
wav=sys.argv[2] if len(sys.argv)>2 else tempfile.mktemp('.wav'); sf.write(wav,y,SR); subprocess.run(['ffmpeg','-v','error','-y','-i',wav,'-c:a','aac','-b:a','96k',OUT],check=True); print(f'{best/SR:.2f} s, seam {like:.2f}, peak {abs(y).max():.2f}, {os.path.getsize(OUT)//1024} KB')
