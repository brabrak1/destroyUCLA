"""Every sound in public/sounds but one, made entirely from code: cartoony, crisp, and free of anyone else's recordings.
The exception is scream.m4a, the Wilhelm scream: a public-domain recording (CC0), commons.wikimedia.org/wiki/File:Wilhelm_Scream.ogg
python scripts/game-sounds.py [wav folder to keep] [only these names]     needs numpy, scipy, soundfile, and ffmpeg on the path"""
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

# ---- repair: blocks fly in, pop into place, and a chime when the building is whole
def fly(rng): return whoosh(rng,.42,.2,520*rng.uniform(.9,1.1),1900,1.2,1.6)
def snap(rng): # a cork-like pop with a crisp edge; the player raises its pitch as the building fills up
    t=T(.2); p=rng.uniform(.95,1.05); pop=tone(p*curve(t,(0,330),(.028,640),(.2,660)))*exp(-t/.03)*np.minimum(1,t/.0015); tok=modes(t,[(880*p,1),(1490*p,.5),(2380*p,.25)],.022)
    return peak(pop)+.55*peak(tok)+.3*peak(high(noise(rng,t),2800)*exp(-t/.0025))
def done(rng): # four rising bells, the last one held
    x=np.zeros(int(1.7*SR))
    for at,f,g,d in ((0,523.25,.7,.16),(.1,659.26,.75,.16),(.2,783.99,.8,.18),(.32,1046.5,1.,.5),(.32,659.26,.45,.45),(.32,783.99,.45,.45)): u=T(1.3); put(x,(np.sin(S.TAU*f*u)+.35*np.sin(S.TAU*2*f*u)*exp(-u/.12)+.16*np.sin(S.TAU*4*f*u)*exp(-u/.05))*exp(-u/d)*np.minimum(1,u/.002),at,g)
    return x

# ---- people
def step(rng,kind): # one footfall
    t=T(.16); p=rng.uniform(.9,1.1)
    if kind=='path': return peak(modes(t,[(235*p,1),(410*p,.5),(980*p,.22)],.018))+.5*peak(band(noise(rng,t),1300,5200)*exp(-t/.007))+.12*peak(band(noise(rng,t),900,3500)*curve(t,(0,0),(.02,0),(.045,1),(.11,0),(.16,0)))
    x=.45*peak(modes(t,[(150*p,1),(260*p,.4)],.025)) # grass: a soft pat and a double brush
    return x+peak(band(noise(rng,t),700*p,3600*p)*(curve(t,(0,0),(.008,1),(.05,.1),(.16,0))+.55*curve(t,(0,0),(.045,0),(.07,1),(.14,0),(.16,0))))
def land(rng): # both feet down
    t=T(.32); p=rng.uniform(.93,1.07); return peak(tone(p*curve(t,(0,250),(.05,120),(.32,95)))*exp(-t/.045))+.5*peak(band(noise(rng,t),500,3200)*exp(-t/.03))+.12*peak(crumbs(rng,.32,10,900,3000))
def punt(rng): # a boot connecting: a crisp slap and a rubbery boing
    t=T(.38); p=rng.uniform(.94,1.06); slap=peak(band(noise(rng,t),900,6000)*exp(-t/.009)); boing=tone(p*curve(t,(0,520),(.035,230),(.14,390),(.38,560)))*exp(-t/.085)*np.minimum(1,t/.002)
    return .85*slap+.8*boing+.3*peak(modes(t,[(330*p,1),(690*p,.5)],.03))

# ---- fire and water
def crackle(rng,s,n,strong=1.): # burning wood: dry snaps in uneven clusters, a few of them bigger pops
    x=np.zeros(int(s*SR)); hot=rng.random(max(3,int(s*2.2)))*s
    for _ in range(n):
        at=(rng.choice(hot)+rng.normal(0,.07) if rng.random()<.6 else rng.random()*s)%(s-.06); u=T(rng.uniform(.004,.016)); put(x,band(noise(rng,u),1500,11000)*exp(-u/(len(u)/SR/4)),at,rng.uniform(.12,1)**2)
    for at in rng.random(int(n/14)+1)*(s-.08): u=T(.05); f=rng.uniform(620,1500); put(x,(.8*band(noise(rng,u),700,6000)*exp(-u/.004)+1.1*np.sin(S.TAU*f*u)*exp(-u/.006)),at,strong*rng.uniform(.8,1.4))
    return x
def lick(rng,n): return np.clip(.55+.5*slow(rng,n,11)+.3*slow(rng,n,23),.08,1.4) # flames flutter fast and unevenly
def ignite(rng): # fwoof: a soft burst of flame, all air and no note, then it takes hold
    s=1.5; t=T(s); n=len(t); air=noise(rng,t); return .8*peak(band(air,350,4200)*curve(t,(0,0),(.025,1),(.14,.5),(.5,.16),(s,0))*(.7+.3*lick(rng,n)))+.75*peak(crackle(rng,s,85)*curve(t,(0,.2),(.12,1),(.8,.7),(s,0)))
def flames(rng): # a burning building, a loop whose level follows the fire: mostly crackle, over a light flutter of air
    s=7.25; t=T(s); n=len(t); return loop(.2*peak(band(noise(rng,t),380,1900)*lick(rng,n))+.1*peak(high(noise(rng,t),3500)*lick(rng,n))+peak(crackle(rng,s,330)))
def hose(rng): # water on its way, a loop: a steady rush with drops in it
    s=2.75; t=T(s); n=len(t); x=peak(band(noise(rng,t),900,5200)*(1+.15*slow(rng,n,6)))*.6+.25*peak(band(noise(rng,t),300,900)); k=np.zeros(n)
    for at in rng.random(48)*(s-.1): u=T(rng.uniform(.025,.055)); f=rng.uniform(480,1300); put(k,tone(f*(1+.9*u/u[-1]))*np.clip(np.sin(np.pi*u/u[-1]),0,1)**.7*exp(-u/.02),at,rng.uniform(.3,1))
    return loop(x+.4*peak(k))
def steam(rng): # water on a hot wall
    s=1.1; t=T(s); return peak(swept(noise(rng,t),curve(t,(0,5200),(.25,3600),(s,2200)),.8)*curve(t,(0,0),(.02,1),(.2,.55),(s,0)))+.2*peak(crumbs(rng,s,26,1800,5200,1.6))

# ---- scaffolding: hollow steel tubes and planks
TUBE=[(1,1),(2.76,.6),(5.4,.32),(8.93,.14)] # how a loose pipe rings
def pipe(rng,f,s,decay): t=T(s); return sum(a*np.sin(S.TAU*f*r*t+rng.uniform(0,6))*exp(-t/(decay/(1+k*.7))) for k,(r,a) in enumerate(TUBE))*np.minimum(1,t/.0008)
def plank(rng,s=.2): t=T(s); f=rng.uniform(190,300); return modes(t,[(f,1),(f*2.1,.5),(f*3.4,.3)],.03)+.4*peak(band(noise(rng,t),600,3200)*exp(-t/.006))
def clank(rng): # a pickaxe on a pole
    t=T(.7); f=rng.uniform(430,560); return peak(pipe(rng,f,.7,.13))+.35*peak(pipe(rng,f*1.31,.7,.09))+.6*peak(high(noise(rng,t),2500)*exp(-t/.0022))
def scaffold(rng): # one more level: a tube slides in, two quick turns of the clamp, a plank dropped on top
    x=np.zeros(int(.85*SR)); f=rng.uniform(620,760); put(x,peak(pipe(rng,f,.4,.06)),.0,.8)
    for at in (.16,.215,.27): u=T(.04); put(x,peak(high(noise(rng,u),2200)*exp(-u/.003)+.6*np.sin(S.TAU*2300*u)*exp(-u/.005)),at,.35)
    put(x,peak(plank(rng)),.42,.9); put(x,peak(pipe(rng,f*.8,.35,.04)),.43,.3); return x
def topple(rng): # it leans with a creak, then everything goes at once, and one last pipe wobbles to rest
    s=2.9; x=np.zeros(int(s*SR)); u=T(.5); saw=(np.cumsum(curve(u,(0,46),(.3,85),(.5,60)))/SR%1)*2-1; put(x,peak(band(saw,500,1900)*curve(u,(0,0),(.1,.6),(.4,1),(.5,0))),0,.3)
    for at in np.sort(.42+rng.beta(1.5,2.4,26)*1.35): put(x,peak(pipe(rng,rng.uniform(340,980),.6,rng.uniform(.04,.13))),at,rng.uniform(.25,.8)*(1.2-.35*at))
    for at in .5+rng.random(9)*.95: put(x,peak(plank(rng)),at,rng.uniform(.4,.9))
    at,g,f=1.75,.5,rng.uniform(520,640)
    while g>.05: put(x,peak(pipe(rng,f,.3,.05)),at,g); at+=.16*(g/.5)**.45; g*=.78
    return x

# ---- the last of a building: it cracks, holds its breath, the floors drop one on another faster and faster, then all of it lands
def finale(rng):
    s=6.; t=T(s); n=len(t); x=np.zeros(n); land_=3.05
    put(x,peak(crack(rng)),0,.75); u=T(1.); put(x,peak(np.tanh(2*tone(curve(u,(0,118),(.6,74),(1,66))))*curve(u,(0,0),(.2,1),(.7,.6),(1,0))),.12,.3)
    at,gap,k=.85,.42,0
    while at<land_-.3: # floors
        v=T(.55); p=1.12-.035*k; put(x,peak(np.tanh(2*tone(p*curve(v,(0,240),(.05,125),(.55,70)))*exp(-v/.11)))+.6*peak(band(noise(rng,v),220,2400)*exp(-v/.05)),at,.2+.022*k); at+=gap; gap=max(.13,gap*.84); k+=1
    fall=curve(t,(0,0),(.8,.1),(land_-.2,1),(land_-.13,.05),(land_,.05),(land_+.02,1),(land_+.3,.7),(4.8,.15),(s,0)); x+=.26*peak(band(noise(rng,t),180,2600)*(1+.5*slow(rng,n,14))*fall)
    put(x,boom(rng,1.7),land_,1.35); v=T(1.2); put(x,np.tanh(2.2*tone(curve(v,(0,210),(.12,105),(1.2,62)))*exp(-v/.3)),land_,.6) # the slam
    rest=s-land_-.2; r=T(rest); put(x,peak(crumbs(rng,rest,120,240,2600,1.9)),land_+.15,.42); put(x,peak(low(high(noise(rng,r),500),5200)*curve(r,(0,0),(.25,1),(1.1,.45),(rest,0))),land_+.1,.24) # rubble and a wave of dust
    return x*curve(t,(0,1),(s*.85,1),(s,0))

# ---- menus: small wooden pops that belong with the repair sounds
def ui(rng,kind):
    def pop(f0,f1,s=.12,d=.022): t=T(s); return peak(tone(curve(t,(0,f0),(.025,f1),(s,f1)))*exp(-t/d)*np.minimum(1,t/.0012))+.35*peak(modes(t,[(f1*1.7,1),(f1*2.9,.5)],.012))
    x=np.zeros(int({'deploy':.95,'choose':.4,'nope':.32}.get(kind,.16)*SR))
    if kind=='tap': put(x,pop(420,640),0)
    if kind=='back': put(x,pop(560,360),0)
    if kind=='tick': put(x,peak(modes(T(.05),[(1500,1),(2600,.4)],.007)),0)
    if kind=='nope':
        for at,f in ((0,250),(.12,196)): put(x,pop(f*1.05,f,.18,.045),at)
    if kind=='choose': # a pin going into the map
        put(x,pop(520,880),0); u=T(.3); put(x,(np.sin(S.TAU*1318.5*u)+.3*np.sin(S.TAU*2637*u)*exp(-u/.03))*exp(-u/.07)*np.minimum(1,u/.002),.045,.4)
    if kind=='deploy': # off you go: a quick rush, a stamp, and two notes up
        put(x,peak(whoosh(rng,.26,.2,600,3200,1.2,2.)),0,.4); u=T(.3); put(x,peak(np.tanh(2*tone(curve(u,(0,300),(.05,140),(.3,105)))*exp(-u/.07)))+.4*peak(band(noise(rng,u),500,4000)*exp(-u/.012)),.2,1.)
        for at,f in ((.2,392.),(.31,587.33)): v=T(.6); put(x,(np.sin(S.TAU*f*v)+.4*np.sin(S.TAU*2*f*v)*exp(-v/.09)+.2*np.sin(S.TAU*3*f*v)*exp(-v/.05))*exp(-v/.16)*np.minimum(1,v/.002),at,.5)
    return x

# ---- the campus behind it all: a long stereo loop, built round a circle so that it has no seam
class Air:
    def __init__(s,rng,length): s.rng,s.s,s.n=rng,length,int(length*SR); s.x=np.zeros((s.n,2)); s.wet=np.zeros((s.n,2))
    def put(s,y,at,pan=0.,g=1.,far=.5): i=(int(at*SR)+np.arange(len(y)))%s.n; y=S.stereo(y*g,pan); np.add.at(s.x,i,y*(1-far)); np.add.at(s.wet,i,y*far)
    def turn(s,rate): # a smooth wander that ends where it began
        k=max(2,int(rate*s.s)); p=s.rng.uniform(-1,1,k); i=np.arange(s.n)*k/s.n; a=i.astype(int); w=(1-np.cos((i-a)*np.pi))/2; return p[a%k]*(1-w)+p[(a+1)%k]*w
    def bed(s,lo,hi,g,rate,depth): # wide noise
        over=SR
        for c in (0,1): y=band(noise(s.rng,np.zeros(s.n+over)),lo,hi); w=np.sqrt(np.linspace(0,1,over)); z=y[:s.n].copy(); z[:over]=z[:over]*w+y[s.n:]*w[::-1]; s.x[:,c]+=g*z/z.std()*.2
        m=1+depth*s.turn(rate); s.x*=m[:,None]
    def done(s,tail=1.6,dull=4200.):
        m=int(tail*SR); r=s.rng.standard_normal((m,2))*exp(-np.arange(m)/SR/(tail/5))[:,None]; r=np.stack([low(r[:,c],dull,1) for c in (0,1)],1); r/=np.sqrt((r**2).sum(0)); return s.x+np.fft.irfft(np.fft.rfft(s.wet,axis=0)*np.fft.rfft(r,s.n,axis=0),s.n,axis=0)
def bird(rng,kind): # one phrase
    x=np.zeros(int(2.2*SR)); at=0.
    if kind==0: # a robin-like run of slurred whistles
        for _ in range(rng.integers(4,8)): d=rng.uniform(.09,.2); u=T(d); f=rng.uniform(2300,3600); put(x,tone(f+rng.uniform(-700,700)*np.sin(np.pi*u/d*rng.choice([1,1.5])))*np.sin(np.pi*u/d)**.7,at,rng.uniform(.6,1)); at+=d+rng.uniform(.03,.1)
    elif kind==1: # a sparrow: two clear notes and a trill
        f=rng.uniform(3300,4200)
        for r in (1,.84): u=T(.16); put(x,tone(np.full(len(u),f*r))*np.sin(np.pi*u/.16)**.6,at,.8); at+=.2
        for _ in range(9): u=T(.04); put(x,tone(curve(u,(0,f*1.25),(.04,f*.8)))*np.sin(np.pi*u/.04),at,.6); at+=.058
    else: # chips
        for _ in range(rng.integers(2,5)): u=T(.05); put(x,tone(curve(u,(0,5200),(.012,6100),(.05,3900)))*np.sin(np.pi*u/.05),at,.7); at+=rng.uniform(.13,.3)
    return x[:int(min(2.2,at+.1)*SR)]
def quad(rng): # a sunny, empty campus: air in the trees and birds near and far
    a=Air(rng,30); a.bed(260,900,.16,.25,.5); b=Air(rng,30); b.bed(2200,5500,.045,.4,.75); a.x+=b.x; where=[(-.7,0),(.55,1),(.1,2),(.85,0),(-.35,1)]
    for i,at in enumerate(np.linspace(0,30,15,endpoint=False)+rng.uniform(0,1.3,15)): pan,k=where[rng.integers(5)]; a.put(peak(bird(rng,k)),at,pan,rng.uniform(.09,.24),rng.uniform(.35,.75))
    return a.done(1.3,6500)
AIR=(('air-quad',quad),); PAD=1. # seconds of the loop repeated at each end of the file

SET=[*[(f'pick-{k}',lambda r,k=k:pick(r,k),n) for k,n in (('brick',5),('stone',5),('glass',4),('dirt',3))],('swish',swish,3),('launch',launch,2),('motor',motor,1),('boom',boom,3),('blast',lambda r:boom(r,1.9),2),('call',call,1),('whistle',whistle,1),('crack',crack,3),('rumble',rumble,1),('block',block,5),('settle',settle,3),
     ('fly',fly,3),('snap',snap,5),('done',done,1),('ignite',ignite,2),('flames',flames,1),('hose',hose,1),('steam',steam,3),
     ('step-grass',lambda r:step(r,'grass'),5),('step-path',lambda r:step(r,'path'),5),('land',land,2),('punt',punt,3),
     ('clank',clank,3),('scaffold',scaffold,3),('topple',topple,2),('finale',finale,2),*[(f'ui-{k}',lambda r,k=k:ui(r,k),1) for k in ('tap','back','tick','choose','deploy','nope')]]
LOOPS={'motor','rumble','flames','hose'}
def heard(x): # how loud the loudest 50 ms sound to an ear (A-weighted), in dB
    z,p,k=bilinear_zpk([0]*4,-S.TAU*np.array([20.6,20.6,107.7,737.9,12194,12194]),7.39705e9,SR); a=sosfilt(zpk2sos(z,p,k),x)**2; w=int(.05*SR); return 10*np.log10(np.convolve(a,np.ones(w)/w).max())
def level(x,to=-15.): # every take equally loud, so that only the player's mix decides; peaks that stick out are rounded off
    x=x*10**((to-heard(x))/20); return np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); keep=sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp(); os.makedirs(keep,exist_ok=True); jobs=[]; only=set(sys.argv[2:])
    def save(name,x): assert np.isfinite(x).all(),name; sf.write(f'{keep}/{name}.wav',x,SR); jobs.append(subprocess.Popen(['ffmpeg','-v','error','-y','-i',f'{keep}/{name}.wav','-c:a','aac','-b:a','160k' if x.ndim>1 else '96k',f'{OUT}/{name}.m4a']))
    for name,fn,n in SET:
        if only and name not in only: continue
        for i in range(n):
            x=level(fn(np.random.default_rng(1000*sum(map(ord,name))+i)),-11. if name in ('boom','blast','finale') else -15.)
            if name not in LOOPS: m=min(len(x),480); x[-m:]*=np.linspace(1,0,m)
            save(f'{name}-{i+1}' if n>1 else name,x)
    for name,fn in AIR:
        if only and name not in only: continue
        x=fn(np.random.default_rng(sum(map(ord,name)))); x*=10**((-26-10*np.log10((low(high(x,150).mean(1),9000)**2).mean()))/20); m=int(PAD*SR); save(name,np.vstack([x[-m:],x,x[:m]]))
    for team,who in (('usc','trojan'),('ucla','bear')) if not only else (): S_=S.film(who); save(f'film-{team}',S_*(1.23 if team=='usc' else .87)) # levels match the approved mixes
    bad=[j.args[-1] for j in jobs if j.wait()]; assert not bad,bad; print(len(jobs),'sounds,',round(sum(os.path.getsize(j.args[-1]) for j in jobs)/1024),'KB')
