"""Every sound in public/sounds, made entirely from code: cartoony, crisp, and free of anyone else's recordings.
python scripts/game-sounds.py [wav folder to keep]     needs numpy, scipy, soundfile, and ffmpeg on the path"""
import sys,os,subprocess,tempfile,importlib.util,numpy as np,soundfile as sf
from scipy.signal import bilinear_zpk,zpk2sos,sosfilt
HERE=os.path.dirname(os.path.abspath(__file__)); spec=importlib.util.spec_from_file_location('side',HERE+'/side-select-sounds.py'); S=importlib.util.module_from_spec(spec); spec.loader.exec_module(S)
from numpy import exp
SR,T,curve,band,low,high,peak,tone,swept,slow,ring,whoosh=S.SR,S.T,S.curve,S.band,S.low,S.high,S.peak,S.tone,S.swept,S.slow,S.ring,S.whoosh
OUT=os.path.join(HERE,'../public/sounds')
def noise(rng,t): return rng.standard_normal(len(t))
def put(x,y,at,g=1.): i=int(at*SR); m=min(len(y),len(x)-i); x[i:i+m]+=y[:m]*g if m>0 else 0
def modes(t,fs,decay): return sum(a*np.sin(S.TAU*f*t)*exp(-t/(decay/(1+k*.45))) for k,(f,a) in enumerate(fs)) # a struck block
def crumbs(rng,s,n,lo,hi,fall=2.): # bits breaking off and bouncing away
    x=np.zeros(int(s*SR))
    for at in np.sort(rng.random(n)**fall*(s-.05)): u=T(rng.uniform(.006,.03)); f=rng.uniform(lo,hi); put(x,(np.sin(S.TAU*f*u)+.6*noise(rng,u))*exp(-u/(len(u)/SR/4)),at,rng.uniform(.25,1)*(1-at/s)**1.3)
    return band(x,lo*.6,min(hi*1.8,16000))
def loop(x,over=.25): m=int(over*SR); w=np.sqrt(np.linspace(0,1,m)); y=x[:-m].copy(); y[:m]=y[:m]*w+x[-m:]*w[::-1]; return y # the end runs into the start

# ---- pickaxe: a crisp chip, by what it bites into
def pick(rng,kind):
    t=T(.34); p=rng.uniform(.88,1.14); click=high(noise(rng,t),2500)*exp(-t/.0022); steel=ring(.34,rng.uniform(2700,3300),[(1,1),(1.51,.5),(2.43,.3)],.055)
    if kind=='brick': x=peak(modes(t,[(560*p,1),(1040*p,.7),(1730*p,.45)],.034))+.5*peak(click)+.16*steel+.42*peak(crumbs(rng,.34,16,900,3200))
    if kind=='stone': x=peak(modes(t,[(820*p,1),(1530*p,.8),(2480*p,.5)],.026))+.6*peak(click)+.3*steel+.32*peak(crumbs(rng,.34,12,1500,4800))
    if kind=='glass':
        x=.5*peak(click)+.18*steel; sh=np.zeros(len(t))
        for at in rng.random(15)**1.8*.2: u=T(.12); put(sh,np.sin(S.TAU*rng.uniform(2300,6200)*u)*exp(-u/rng.uniform(.008,.03)),at,rng.uniform(.3,1))
        x=x+.8*peak(sh)
    if kind=='dirt': x=peak(tone(curve(t,(0,230*p),(.06,105*p),(.34,85)))*exp(-t/.035))+.55*peak(band(noise(rng,t),350,2400)*exp(-t/.028))+.3*peak(crumbs(rng,.34,14,500,1800))
    return x*exp(-t/.16)
def swish(rng): return whoosh(rng,.2,.1,900*rng.uniform(.9,1.1),3000,1.3,1.8)

# ---- RPG
def launch(rng): # foomp, then the motor catching
    t=T(.95); pop=np.tanh(1.8*tone(curve(t,(0,430),(.05,190),(.2,92),(.95,70)))*exp(-t/.075)); puff=peak(band(noise(rng,t),260,2600)*exp(-t/.05)); jet=peak(swept(noise(rng,t),curve(t,(0,700),(.16,2600),(.95,900)),1.1)*curve(t,(0,0),(.05,.3),(.15,1),(.95,0)))
    return pop+.75*puff+.6*jet+.35*peak(high(noise(rng,t),2500)*exp(-t/.004))
def motor(rng): # the rocket in flight, a loop
    t=T(1.45); return loop(peak(swept(noise(rng,t),1150+150*slow(rng,len(t),9),1.0))+.35*peak(band(noise(rng,t),90,420))+.25*peak(crumbs(rng,1.45,60,1200,4200,1.)))
def boom(rng,big=1.): # crack, a falling cartoon boom, a ball of fire, bits raining down
    s=1.9*big**.75; t=T(s); p=rng.uniform(.92,1.08)/big**.1
    crack=peak(high(noise(rng,t),1400)*exp(-t/.012)); b=np.tanh(2.6*tone(p*curve(t,(0,440),(.05*big,185),(.32*big,84),(s,50)))*exp(-t/(.24*big)))
    fire=peak(low(swept(noise(rng,t),curve(t,(0,2300),(.12*big,900),(.7*big,280),(s,160)),.8),4200)*curve(t,(0,0),(.006,1),(.1*big,.75),(.6*big,.25),(s,0)))
    punch=peak(np.tanh(3*band(noise(rng,t),180,1500)*exp(-t/(.055*big)))); rain=np.zeros(len(t)); put(rain,peak(crumbs(rng,s-.2,int(46*big),500,3000,1.3)),.18)
    x=.8*b+.55*crack+.8*fire+.75*punch+.2*rain
    if big>1.2: # the missile: a second, deeper push and a long roll
        u=T(s-.13); put(x,np.tanh(2*tone(curve(u,(0,260),(.18,135),(1.1,74),(s,58)))*exp(-u/.55)),.13,.4); x=x+.65*peak(band(noise(rng,t),110,900)*(1+.5*slow(rng,len(t),8)))*curve(t,(0,0),(.2,1),(1.2,.55),(s,0))
    return np.tanh(1.25*peak(x))*curve(t,(0,1),(s*.75,1),(s,0))

# ---- missile strike
def call(rng): # target marked: two radio blips
    x=np.zeros(int(.3*SR))
    for at,f in ((0,1180),(.1,1770)): u=T(.075); put(x,np.tanh(1.5*np.sin(S.TAU*f*u))*np.minimum(1,u/.003)*np.minimum(1,(.075-u)/.012),at)
    return x
def whistle(rng): # the falling bomb: three seconds down to the blast
    t=T(3.); f=2500*(420/2500)**((t/3)**1.25); x=tone(f)+.22*tone(2*f)+.07*tone(3*f); air=peak(swept(noise(rng,t),f*1.02,7)); return peak((x+.35*air)*curve(t,(0,0),(.12,.2),(1.6,.5),(2.9,1),(2.985,1),(3,0)))

# ---- collapse
def crack(rng): # the frame giving way
    t=T(.75); x=np.zeros(len(t))
    for at in [0,*np.sort(rng.uniform(.05,.42,rng.integers(4,7)))]: u=T(.1); f=rng.uniform(320,760); put(x,peak(high(noise(rng,u),900)*exp(-u/.005))*.8+modes(u,[(f,1),(f*1.83,.7),(f*2.9,.4)],.022),at,rng.uniform(.5,1))
    g=tone(curve(t,(0,150),(.5,88),(.75,80)))*curve(t,(0,0),(.05,.5),(.4,.35),(.75,0)); return peak(x)+.14*g
def rumble(rng): # masonry coming down, a loop whose level follows how much is falling
    t=T(2.9); n=len(t); x=peak(np.tanh(2*band(noise(rng,t),70,620)*(1+.6*slow(rng,n,13))/1.2))+.35*peak(band(noise(rng,t),600,2600)*(1+.8*slow(rng,n,17))); k=np.zeros(n)
    for at in rng.random(38)*2.75: u=T(.13); f=rng.uniform(130,420); put(k,modes(u,[(f,1),(f*1.7,.6),(f*2.6,.3)],.03),at,rng.uniform(.3,1))
    return loop(x+.75*peak(k))
def block(rng): # one lump landing: a hollow tok that bounces once or twice
    x=np.zeros(int(.5*SR)); f=rng.uniform(210,470); at=0.; g=1.
    for _ in range(rng.integers(2,4)): u=T(.12); put(x,modes(u,[(f,1),(f*1.62,.7),(f*2.51,.45),(f*4.1,.2)],.03)+.35*peak(band(noise(rng,u),700,3500)*exp(-u/.007)),at,g); at+=rng.uniform(.1,.17); g*=.5; f*=rng.uniform(1.03,1.12)
    return x
def settle(rng): # the last bits rolling to a stop, and dust
    s=1.7; t=T(s); return peak(crumbs(rng,s,46,260,1500,1.6))+.45*peak(crumbs(rng,s,40,1500,4200,1.4))+.22*peak(band(noise(rng,t),700,5000)*curve(t,(0,0),(.12,1),(s,0)))

SET=[*[(f'pick-{k}',lambda r,k=k:pick(r,k),n) for k,n in (('brick',5),('stone',5),('glass',4),('dirt',3))],('swish',swish,3),('launch',launch,2),('motor',motor,1),('boom',boom,3),('blast',lambda r:boom(r,1.9),2),('call',call,1),('whistle',whistle,1),('crack',crack,3),('rumble',rumble,1),('block',block,5),('settle',settle,3)]
LOOPS={'motor','rumble'}
def heard(x): # how loud the loudest 50 ms sound to an ear (A-weighted), in dB
    z,p,k=bilinear_zpk([0]*4,-S.TAU*np.array([20.6,20.6,107.7,737.9,12194,12194]),7.39705e9,SR); a=sosfilt(zpk2sos(z,p,k),x)**2; w=int(.05*SR); return 10*np.log10(np.convolve(a,np.ones(w)/w).max())
def level(x,to=-15.): # every take equally loud, so that only the player's mix decides; peaks that stick out are rounded off
    x=x*10**((to-heard(x))/20); return np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); keep=sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp(); os.makedirs(keep,exist_ok=True); jobs=[]
    def save(name,x): sf.write(f'{keep}/{name}.wav',x,SR); jobs.append(subprocess.Popen(['ffmpeg','-v','error','-y','-i',f'{keep}/{name}.wav','-c:a','aac','-b:a','160k' if x.ndim>1 else '96k',f'{OUT}/{name}.m4a']))
    for name,fn,n in SET:
        for i in range(n):
            x=level(fn(np.random.default_rng(1000*sum(map(ord,name))+i)),-11. if name in ('boom','blast') else -15.)
            if name not in LOOPS: m=min(len(x),480); x[-m:]*=np.linspace(1,0,m)
            save(f'{name}-{i+1}' if n>1 else name,x)
    for team,who in (('usc','trojan'),('ucla','bear')): S_=S.film(who); save(f'film-{team}',S_*(1.23 if team=='usc' else .87)) # levels match the approved mixes
    bad=[j.args[-1] for j in jobs if j.wait()]; assert not bad,bad; print(len(jobs),'sounds,',round(sum(os.path.getsize(j.args[-1]) for j in jobs)/1024),'KB')
