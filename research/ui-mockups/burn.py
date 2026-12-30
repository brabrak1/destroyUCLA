"""Cel-shaded fire from a rising turbulent heat field. No repeats, no sway: tongues flare, pinch, split and break off."""
import numpy as np
from PIL import Image
W,H=480,300 # simulated size; cut into bands at full size so edges stay crisp
def _lat(seed): return np.random.default_rng(seed).random((64,64,64)).astype(np.float32)
_L={}
def noise(x,y,z,seed):
    if seed not in _L: _L[seed]=_lat(seed)
    g=_L[seed]; o=0
    xi,yi,zi=np.floor(x).astype(int),np.floor(y).astype(int),np.floor(z).astype(int); f=lambda t:t*t*t*(t*(t*6-15)+10); u,v,w=f(x-xi),f(y-yi),f(z-zi)
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): o=o+g[(xi+a)&63,(yi+b)&63,(zi+c)&63]*(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)
    return o
X,Y=np.meshgrid(np.linspace(-90,1530,W,dtype=np.float32),np.linspace(-60,960,H,dtype=np.float32))
def heat(t,amp,seed,lean=0,k=1,sp=1):
    """k: tongue width, sp: rising speed. >0 is burning"""
    h=np.clip((940-Y)/900,0,1.3); x0=X/k; y0=Y/k; O=X*0
    wx=(noise(x0/250,y0/420+t*1.25*sp,O+t*.5,seed)-.5)*170*h**.8+(noise(x0/100,y0/190+t*2.3*sp,O+t*.9,seed+1)-.5)*62*np.sqrt(h)
    x=x0+(wx-lean*h)/k
    fuel=.50+.66*noise(x/190,O+t*.8,O+3,seed+2)+.34*(noise(x/70,O+t*2.4,O+7,seed+3)-.5)+.09*(noise(O+1,O+t*5,O,seed+4)-.5)
    r=1-np.abs(2*noise(x/118,y0/640+t*1.25*sp,O+t*.55,seed+5)-1); r=r**1.25
    m=noise(x/48,y0/230+t*2.5*sp,O+t*1.0,seed+6)-.5
    return fuel*amp-h*.98-(1-r)*(.12+1.02*h**.8)-m*(.08+.30*h)
LAY=(((0,-.02),(1,.13)),1.24,1.2,.9),(((2,.0),(3,.15)),.96,1.0,1.0),(((3,.0),(4,.07)),.55,.85,1.12)
def fire_png(path,t,cols,seed,amp=1,lean=0,size=(2430,1530)):
    i=np.zeros(size[::-1],np.uint8)
    for n,(bands,a,k,sp) in enumerate(LAY):
        f=np.asarray(Image.fromarray(heat(t+n*7.3,a*amp,seed+n*20,lean,k,sp).astype(np.float32)).resize(size,Image.BICUBIC))
        for c,cut in bands: i[f>cut]=c+1
    p=Image.fromarray(i); pal=[0x0b,0x07,0x09]
    for c in cols: pal+=[int(c[j:j+2],16) for j in (1,3,5)]
    p.putpalette(pal+[0]*(768-len(pal))); p.save(path)
if __name__=='__main__':
    RH=["#5a070d","#a30f16","#e2361c","#ff7a1f","#ffc24a"]; BH=["#08244f","#0f4f9f","#1f86e0","#57bdff","#c9f0ff"]
    import time; s=time.time(); o=Image.new('RGB',(1920,1010))
    for k in range(12):
        fire_png('p1/x.png',2+k/12 if k<8 else 2+(k-8)*.7,RH if k<8 else BH,51,1); o.paste(Image.open('p1/x.png').convert('RGB').resize((478,301)),((k%4)*480,(k//4)*304+0))
    o.save('p1/fire.png'); print(time.time()-s)
