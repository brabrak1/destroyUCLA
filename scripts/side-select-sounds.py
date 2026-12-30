"""Cartoony effects for the two side-select clips, made entirely from code (no recordings).
python scripts/side-select-sounds.py <outdir>   needs numpy, scipy, soundfile. Writes trojan-fx.wav and bear-fx.wav, plus each sound alone.
Times are seconds in the finished films (research/ui-mockups/films), after anim.py's slow motion."""
import sys,os,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
SR=48000; TAU=2*np.pi
T=lambda s:np.arange(int(s*SR))/SR
def curve(t,*k): x,y=zip(*k); return np.interp(t,x,y)
def band(x,lo,hi,n=2): return sosfilt(butter(n,[lo,hi],'band',fs=SR,output='sos'),x)
def low(x,f,n=2): return sosfilt(butter(n,f,'low',fs=SR,output='sos'),x)
def high(x,f,n=2): return sosfilt(butter(n,f,'high',fs=SR,output='sos'),x)
def peak(x,p=1.0): return x*p/(np.abs(x).max()+1e-9)
def tone(f): return np.sin(TAU*np.cumsum(f)/SR)
def swept(x,f,q): # band-pass whose centre moves (state-variable filter)
    g=np.tan(np.pi*np.clip(f,20,SR*.45)/SR); k=1/q; a=b=0.; o=np.empty_like(x)
    for i,(v,w) in enumerate(zip(x.tolist(),g.tolist())):
        h=(v-(k+w)*a-b)/(1+w*(k+w)); m=w*h+a; a=w*h+m; l=w*m+b; b=w*m+l; o[i]=m*k
    return o
def slow(rng,n,rate): # smooth random wander, about -1..1
    m=int(n/SR*rate)+4; return np.interp(np.arange(n)/SR*rate,np.arange(m),rng.uniform(-1,1,m))
def stereo(x,pan=0.): a=(np.asarray(pan)+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2

def fire(rng,s,level): # soft roar of flames with pops; level is a curve over time
    n=len(T(s)); out=[]
    for c in range(2):
        body=band(rng.standard_normal(n),90,520)*(1+.45*slow(rng,n,7))+.35*band(rng.standard_normal(n),500,2200)*(1+.7*slow(rng,n,11))
        pops=np.zeros(n)
        for i in rng.integers(0,n-2400,int(s*13)): m=int(rng.uniform(.002,.007)*SR); pops[i:i+m*4]+=rng.standard_normal(m*4)*np.exp(-np.arange(m*4)/m)*rng.uniform(.2,1)**2
        out.append(body/np.std(body)*.12+band(pops,900,5200)*.33)
    return np.stack(out,1)*level[:,None]
def whoosh(rng,s,at,lo,hi,q=1.6,sharp=2.2): # rises to `at`, then falls away
    t=T(s); u=np.where(t<at,t/at,1-(t-at)/(s-at)); f=lo*(hi/lo)**np.clip(u,0,1); return peak(swept(rng.standard_normal(len(t)),f,q)*np.clip(u,0,1)**sharp)
def ring(s,base,parts,decay,bend=0.): # struck metal
    t=T(s); return peak(sum(a*np.sin(TAU*base*r*(t+bend*(1-np.exp(-t*9))/9))*np.exp(-t/(decay/r**.55)) for r,a in parts))
BLADE=[(1,1),(1.006,.6),(2.32,.7),(3.93,.55),(5.41,.4),(7.77,.25)]

def draw(rng): # the sword going up: a metal scrape that climbs into a ring
    t=T(1.25); f=curve(t,(0,1700),(.95,5200),(1.25,5400)); x=swept(rng.standard_normal(len(t)),f,9)*(1+.35*np.sin(TAU*curve(t,(0,34),(1,70))*t)); x=peak(x)*curve(t,(0,0),(.25,.35),(.92,1),(1.0,.12),(1.25,0))
    r=ring(1.25,1480,BLADE,.5)*0; i=int(.93*SR); k=ring(.32,2350,BLADE,.16); r[i:i+len(k)]+=k*.5; return peak(x+r)
def glint(rng): # the sparkle on the blade: three quick bell notes
    out=np.zeros(int(1.1*SR))
    for j,(at,f) in enumerate([(0,2093),(.075,2637),(.15,3136)]): b=ring(.9,f,[(1,1),(2.01,.25),(3.02,.08)],.26); i=int(at*SR); m=min(len(b),len(out)-i); out[i:i+m]+=b[:m]*(.6+.2*j)
    return peak(out)
def slash(rng): # a clean cut: a very fast bright swish that falls away, and the blade singing after it. No thump
    t=T(1.6); n=len(t); air=swept(rng.standard_normal(n),curve(t,(0,5600),(.05,3800),(.2,1500),(.45,800),(1.6,700)),1.2)*curve(t,(0,0),(.006,1),(.05,.75),(.16,.22),(.38,0),(1.6,0))
    edge=high(rng.standard_normal(n),5500)*np.exp(-t/.022)*np.minimum(1,t/.002); sing=ring(1.6,2150,BLADE,.62,.012)*np.minimum(1,t/.004)
    return peak(peak(air)+.22*peak(edge)+.36*sing)
def slice_(rng): # the screen splitting apart
    t=T(1.0); z=whoosh(rng,1.0,.72,500,3800,1.4,1.5); s=peak(high(rng.standard_normal(len(t)),3000)*np.exp(-t/.03)); return peak(z+.55*s+.35*ring(1.0,1900,BLADE,.13))

def voice(rng,s,pitch,mouth,breath,rasp=.6,drift=.012): # an animal throat: heavy pulses through moving mouth resonances
    # rasp: every second pulse is weaker, as when the folds above the voice box join in. That is what sounds guttural; slow wobbles sound trembly
    t=T(s); n=len(t); f=pitch*(1+drift*slow(rng,n,3)); ph=np.cumsum(f)/SR; k=np.floor(ph).astype(int); w=rng.uniform(1-.12*rasp,1,k[-1]+1)
    p=ph%1; src=np.where(p<.55,np.sin(np.pi*p/.55)**2,0)-.32; src=np.diff(src,prepend=src[0])*SR/f/6
    grit=band(rng.standard_normal(n),150,3200); grit/=np.std(grit)
    src=src*np.where(k%2,1-.6*rasp,1)*w[k]+breath*grit*(.25+.75*(p<.5))
    o=sum(g*swept(src,np.asarray(m),q) for m,g,q in mouth)
    return high(o,75,2)
def grumble(rng): # closed-mouth warning growl
    s=1.5; t=T(s); m=[(curve(t,(0,230),(.7,330),(1.5,220)),1,2.6),(curve(t,(0,600),(.7,820),(1.5,560)),.6,3),(np.full(len(t),1700.),.2,3)]
    x=voice(rng,s,curve(t,(0,62),(.7,74),(1.5,56)),m,.25,.5); return peak(np.tanh(1.8*peak(x))*curve(t,(0,0),(.3,.75),(.75,1),(1.5,0)))
def inhale(rng):
    t=T(.55); x=swept(rng.standard_normal(len(t)),curve(t,(0,500),(.5,1900),(.55,2000)),2.2); return peak(x*curve(t,(0,0),(.42,1),(.55,0)))
def roar(rng): # deep and guttural: one heavy push as the jaw drops, held steady, then sinking into the chest
    s=2.15; t=T(s); n=len(t); env=curve(t,(0,0),(.05,.85),(.18,1),(1.0,.95),(1.45,.5),(1.85,.17),(2.15,0)); out=0
    for k,g in ((1,1),): # one throat: two voices close in pitch beat against each other and sound trembly
        pitch=k*curve(t,(0,66),(.15,112),(.5,104),(1.1,90),(1.6,70),(2.15,52))
        m=[(curve(t,(0,260),(.15,560),(1.0,500),(2.15,280)),1,2.2),(curve(t,(0,620),(.15,980),(1.0,880),(2.15,600)),.6,2.8),(curve(t,(0,1600),(.15,2050),(2.15,1700)),.2,3),(np.full(n,3100.),.07,3)]
        x=voice(rng,s,pitch,m,.2,.8); out=out+g*x/np.std(x)
    x=np.tanh(2.6*out/np.abs(out).max()); return peak((x+.9*low(x,300,1))*env) # weight in the chest
def swallow(rng): # falling into the mouth: a slide down that ends in a gulp
    s=1.45; t=T(s); fall=tone(curve(t,(0,820),(.85,150),(1.45,110)))*curve(t,(0,0),(.12,.55),(.75,.8),(.9,0),(1.45,0)); w=whoosh(rng,s,.82,300,1500,1.5,1.6)*.7
    g=np.zeros(len(t))
    for at,a,b,v in ((.93,150,420,1),(1.08,120,300,.6)): u=T(.11); i=int(at*SR); g[i:i+len(u)]+=v*tone(curve(u,(0,a),(.11,b)))*np.sin(np.pi*u/.11)**1.2
    return peak(peak(fall)*.5+w+low(g,900)*1.0)

# (sound, start in the film, gain dB, pan from, pan to)
CUES={
 'trojan':[(draw,1.95,-13,.5,.45),(glint,3.27,-13,.5,.6),((lambda r:whoosh(r,.5,.33,500,2600,1.5,2.4)),3.87,-9,.7,-.7),(slash,4.19,-5,.25,-.45),(slice_,5.6,-10,-.3,.3)],
 'bear':[(grumble,1.3,-9,0,0),(inhale,2.86,-11,0,0),((lambda r:whoosh(r,.62,.42,220,1300,1.3,2)),3.38,-13,0,0),(roar,3.78,-2.5,0,0),(swallow,5.8,-9,0,0)]}
NAMES={'trojan':['draw','glint','swing','slash','slice'],'bear':['grumble','inhale','arms','roar','swallow']}
FIRE={'trojan':(7.2,[(0,0),(.25,.8),(3.6,.7),(4.2,1.25),(5.5,.9),(6.5,0),(7.2,0)]),'bear':(7.4,[(0,0),(.25,.8),(3.3,.65),(3.9,1.1),(5.7,.9),(6.7,0),(7.4,0)])}
def film(who,each=lambda name,x:None): # the whole effects track for one film
    s,k=FIRE[who]; rng=np.random.default_rng(7 if who=='trojan' else 11); mix=fire(rng,s,curve(T(s),*k))*.32; each('fire',mix)
    for (fn,at,db,p0,p1),nm in zip(CUES[who],NAMES[who]):
        x=fn(np.random.default_rng(sum(map(ord,nm))*31))*10**(db/20); m=min(len(x),240); x[-m:]*=np.linspace(1,0,m)
        y=stereo(x,np.linspace(p0,p1,len(x))); each(nm,y); i=int(at*SR); e=min(len(mix),i+len(y)); mix[i:e]+=y[:e-i]
    return mix
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out+'/single',exist_ok=True)
    for who in CUES: mix=film(who,lambda nm,x:sf.write(f'{out}/single/{who}-{nm}.wav',x.copy(),SR)); sf.write(f'{out}/{who}-fx.wav',mix,SR,subtype='FLOAT'); print(who,'peak',round(np.abs(mix).max(),2),'seconds',len(mix)/SR)
