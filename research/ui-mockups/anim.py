"""Continuous slash and roar. python3 anim.py <outdir> [fps] [only-times...]"""
import sys,math,random,re,os
import lib,figs
# --- make every random detail stick to the drawing instead of re-rolling when a point moves
CT={'n':0}; TC={}
def reset(): CT['n']=0; lib._n[0]=0
def brush(pts,w,col=lib.INK,seed=0,head=.25):
    CT['n']+=1; c=lib.cr(pts,14);n=len(c);r=random.Random(CT['n']*7919+seed);L=[];R=[]
    for i,(x,y) in enumerate(c):
        t=i/(n-1);q=(t/head)**.6 if t<head else ((1-t)/(1-head))**.8;h=w/2*q*r.uniform(.86,1.12)
        a=c[max(0,i-1)];b=c[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;L.append((x-dy/l*h,y+dx/l*h));R.append((x+dy/l*h,y-dx/l*h))
    return lib.P('M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in L+R[::-1])+'Z',col)
def tufts(pts,step,amp,lean,seed=1,side=1):
    CT['n']+=1; key=(CT['who'],CT['n']); c=lib.cr(pts,20); L=[0]
    for a,b in zip(c,c[1:]): L.append(L[-1]+math.dist(a,b))
    T=L[-1] or 1
    if key not in TC:
        r=random.Random(seed); s=0; q=[]
        while s<T-step*.3: w=step*r.uniform(.65,1.4); e=min(T,s+w); q.append((s/T,e/T,amp*r.uniform(.6,1.25)*math.sqrt(w/step))); s=e
        TC[key]=q
    import bisect
    def at(u):
        s=max(0,min(1,u))*T; i=min(max(1,bisect.bisect_left(L,s)),len(L)-1); t=(s-L[i-1])/((L[i]-L[i-1]) or 1); a,b=c[i-1],c[i]
        dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; return a[0]+dx*t,a[1]+dy*t,dx/l,dy/l
    o=f'L{c[0][0]:.2f} {c[0][1]:.2f}'
    for s,e,h in TC[key]:
        w=e-s; x,y,tx,ty=at(s+w*.5); nx,ny=ty*side,-tx*side; px,py=x+nx*h+tx*lean*h,y+ny*h+ty*lean*h; ax,ay,_,_=at(s+w*.35); bx,by,_,_=at(s+w*.9); ex,ey,_,_=at(e)
        o+=f'Q{ax+nx*h*.55:.2f} {ay+ny*h*.55:.2f} {px:.2f} {py:.2f}Q{bx+nx*h*.12:.2f} {by+ny*h*.12:.2f} {ex:.2f} {ey:.2f}'
    return o
CT['who']=''
lib.tufts=figs.tufts=tufts; figs.brush=brush
src=open('front.py').read().replace('%.0f','%.2f')
# crest: blend edge-on and side-on outlines instead of switching
a=src.index("    ed=[(50,-120)"); b=src.index("    # T-shaped opening"); b=src.index("    sh=sym(")
src=src[:a]+'''    ed=[(50,-120),(66,-215),(40,-300),(-20,-318),(-90,-290),(-145,-215),(-168,-110),(-172,20)]
    k2=min(1,yaw/38); k2=k2*k2*(3-2*k2)
    side=[(z*k+(t if i<3 else -t if i>3 else 0),y) for i,(z,y) in enumerate(ed)]
    front=[(20,-120),(30,-205),(28,-278),(4,-330),(-26,-282),(-32,-205),(-26,-150),(-20,-118)]
    top=[(p[0]*(1-k2)+q[0]*k2,p[1]*(1-k2)+q[1]*k2) for p,q in zip(front,side)]
    d='M%.2f %.2f'%top[0]+tufts(top,30,26,.5,3,-1)+'L0 -100Z'
    o.append(form(d,CR,6,5,24,52,14,''.join(brush([(x*.55,-120),(x*.8,-210),(x,-300)],6,'#230307',i) for i,x in enumerate([-18,2,18,-18-42*k2,-18-82*k2]))))
'''+src[b:]
src=src.replace("    if j>.3:\n        o.append(P(","    if True:\n        tg=max(0,min(1,(j-.2)/.2)); o.append(f'<g opacity=\"{tg:.3f}\">'); o.append(P(").replace("    q=lambda *p:'M'+'L'.join('%.1f %.1f'%k for k in V(*p))+'Z'\n    for s in (1,-1): # lower teeth","    o.append('</g>')\n    q=lambda *p:'M'+'L'.join('%.1f %.1f'%k for k in V(*p))+'Z'\n    for s in (1,-1): # lower teeth"); assert "tg=max" in src and "'</g>')\n    q=" in src
ns={}; exec(src,ns)
# exec'd front pulled names from figs (already patched)
g=ns; P=lib.P; closed=figs.closed; limb=figs.limb; form=figs.form
helm,trojan_front,shoulder,arm,sword,grip,bearhead=[g[k] for k in 'helm trojan_front shoulder arm sword grip bearhead'.split()]
FR,BL,YL=figs.FR,figs.BL,figs.YL; paw,hatch=figs.paw,figs.hatch
RH=["#5a070d","#a30f16","#e2361c","#ff7a1f","#ffc24a"]; BH=["#08244f","#0f4f9f","#1f86e0","#57bdff","#c9f0ff"]
W,Hh=1440,900
# --- curves
class K:
    """monotone cubic through (time,value) keys: no overshoot, no sudden starts"""
    def __init__(s,*k):
        s.t=[a for a,_ in k]; s.v=[b if isinstance(b,tuple) else (b,) for _,b in k]; n=len(k); s.m=[]
        for c in range(len(s.v[0])):
            h=[s.t[i+1]-s.t[i] for i in range(n-1)]; d=[(s.v[i+1][c]-s.v[i][c])/h[i] for i in range(n-1)]; m=[0]*n
            for i in range(1,n-1):
                if d[i-1]*d[i]>0: w1,w2=2*h[i]+h[i-1],h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
            s.m.append(m)
    def __call__(s,t):
        t=max(s.t[0],min(s.t[-1],t)); i=0
        while i<len(s.t)-2 and t>s.t[i+1]: i+=1
        h=s.t[i+1]-s.t[i]; u=(t-s.t[i])/h; o=[]
        for c in range(len(s.v[0])):
            m=s.m[c]; o.append((2*u**3-3*u*u+1)*s.v[i][c]+(u**3-2*u*u+u)*h*m[i]+(-2*u**3+3*u*u)*s.v[i+1][c]+(u**3-u*u)*h*m[i+1])
        return tuple(o) if len(o)>1 else o[0]
def wob(t,f,p=0): return math.sin(t*f*6.283+p)*.6+math.sin(t*f*1.73*6.283+p*2.1+1)*.4
# --- fire: same tongues all the way through; waves climb them and embers rise
def fire(cols,seed,t,lean,amp=1,x0=-140,x1=1580,base=930,h=1000,n=14):
    r=random.Random(seed);o=''
    for li,c in enumerate(cols):
        H=h*(1-.12*li);k=int(n*(1+.3*li)); sp=.62+.1*li
        for i in range(k):
            x=x0+(x1-x0)*(i+r.uniform(.1,.9))/k;w=(x1-x0)/k*r.uniform(1.0,1.7);T=H*r.uniform(.45,1.05);s=r.choice((-1,1));l=lean*r.uniform(.4,1.8);ph=r.uniform(0,6.283);f=r.uniform(.8,1.25)*sp
            T*=amp*(1+.13*math.sin(6.283*t*f*.9+ph)+.06*math.sin(6.283*t*f*2.1+ph*2)); l+=26*math.sin(6.283*t*f*.7+ph*1.7)
            q=lambda px,u:(px+w*.52*u*math.sin(6.283*(t*f*1.15-u*.95)+ph),base-T*u)
            p=lambda *a:' '.join('%.2f %.2f'%q(*z) for z in a)
            o+=P(f'M{x-w*.62:.2f} {base}C{p((x-w*.9,.3),(x-w*.1+s*w*.5,.42),(x-w*.12+s*w*.25,.62))}C{p((x-w*.1+s*w*.1,.78),(x+l+s*w*.2,.84),(x+l,1))}C{p((x+l+s*w*.35+w*.2,.8),(x+w*.42+s*w*.1,.66),(x+w*.36+s*w*.2,.5))}C{p((x+w*.32,.36),(x+w*.95,.28))} {x+w*.62:.2f} {base}Z',c)
            if r.random()<.45 and li<4:
                u=(r.random()+t*r.uniform(.28,.5))%1; z=w*r.uniform(.1,.2)*math.sin(math.pi*u)**.7; ex=x+l*u+30*math.sin(6.283*t*.6+ph)*u; ey=base-T*.55-u*620
                if z>.6: o+=P(f'M{ex:.2f} {ey+z*2:.2f}C{ex-z*1.6:.2f} {ey+z:.2f} {ex+z*.2:.2f} {ey-z:.2f} {ex+z*.6:.2f} {ey-z*2.4:.2f}C{ex+z*1.5:.2f} {ey-z*.4:.2f} {ex+z*1.6:.2f} {ey+z*1.4:.2f} {ex:.2f} {ey+z*2:.2f}Z',c)
            else: r.random();r.random();r.random()
        o+=P(f'M{x0-40} {base-H*.12:.0f}H{x1+40}V{base+60}H{x0-40}Z',c)
    return o
import burn,base64
def blaze(cols,seed,t,lean,amp):
    p=f'/{OUT_["d"]}/.fire{os.getpid()}.png'; burn.fire_png(p,t+4,cols,seed,amp,lean); d=base64.b64encode(open(p,'rb').read()).decode()
    return f'<image href="data:image/png;base64,{d}" x="-90" y="-60" width="1620" height="1020" preserveAspectRatio="none"/>'+sparks(t,seed+9,cols[2:],lean)
def sparks(t,seed,cols,lean,n=46):
    r=random.Random(seed);o=''
    for _ in range(n):
        x0=r.uniform(-60,1500);life=r.uniform(1.1,2.4);ph=r.random();z=r.uniform(7,17);c=r.choice(cols);w=[r.uniform(0,6.283) for _ in range(3)];f=r.uniform(.7,1.4)
        cyc=t/life+ph; u=cyc%1; j=int(cyc); x0+=((j*37)%11-5)*22
        pos=lambda u:(x0+lean*1.6*u+46*u*math.sin(6.283*u*f*1.6+w[0])+16*math.sin(6.283*u*f*3.7+w[1]),930-u**.85*r_h)
        r_h=r.uniform(620,1080); a=pos(u);b=pos(max(0,u-.035)); s_=z*min(1,u*8)*(1-u)**.5*(.72+.28*math.sin(6.283*t*r.uniform(5,8)+w[2]))
        dx,dy=a[0]-b[0],a[1]-b[1];l=math.hypot(dx,dy) or 1;nx,ny=-dy/l*s_*.5,dx/l*s_*.5
        o+=P(f'M{a[0]+dx/l*s_:.2f} {a[1]+dy/l*s_:.2f}L{a[0]+nx:.2f} {a[1]+ny:.2f}L{b[0]:.2f} {b[1]:.2f}L{a[0]-nx:.2f} {a[1]-ny:.2f}Z',c)
    return o
OUT_={'d':'tmp'}
def rays(t,seed,cols,k,n=54,cx=720,cy=420):
    """speed lines streaming outward, strength k"""
    if k<.02: return ''
    r=random.Random(seed);o=''
    for _ in range(n):
        a=r.uniform(0,6.283);u=(r.random()+t*r.uniform(1.6,2.6))%1;w=r.uniform(.004,.016)*k*math.sin(math.pi*u);q=430+u*420;e=q+700;c=r.choice(cols)
        f=lambda z,b:'%.1f %.1f'%(cx+math.cos(b)*z,cy+math.sin(b)*z*.8)
        o+=P(f'M{f(q,a)}L{f(e,a-w)}L{f(e,a+w)}Z',c)
    return o
def frame(name,b,cam,out):
    s,dx,dy,rot=cam
    open(f'{out}/{name}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {Hh}" width="100%" height="100%"><filter id="rough" x="0" y="0" width="{W}" height="{Hh}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter><rect width="{W}" height="{Hh}" fill="#0b0709"/><g filter="url(#rough)"><rect x="-60" y="-60" width="1560" height="1020" fill="#0b0709"/>{b}</g></svg>')
at=lambda b,s,dx=0,dy=0,rot=0,cx=720,cy=450:f'<g transform="translate({cx+dx:.3f} {cy+dy:.3f}) rotate({rot:.3f}) scale({s:.4f}) translate({-cx} {-cy})">{b}</g>'
# ================= Trojan
TT=5.6; HIT=3.31; TW=K((0,0),(3.75,3.0),(4.5,3.5),(5.6,4.4))
hy_=K((0,58),(.35,58),(1.25,0),(9,0)); by_=K((0,52),(.5,52),(1.5,0),(9,0))
hand_=K((0,(150,560)),(.6,(150,565)),(1.5,(250,440)),(2.35,(306,-6)),(2.95,(318,-34)),(3.08,(306,-40)),(3.2,(210,40)),(3.32,(104,232)),(3.5,(74,338)),(3.9,(84,346)),(5.2,(92,338)))
elb_=K((0,(250,420)),(.6,(250,424)),(1.5,(336,452)),(2.35,(352,196)),(2.95,(364,180)),(3.08,(360,176)),(3.2,(338,220)),(3.32,(300,330)),(3.5,(284,400)),(3.9,(286,406)),(5.2,(288,400)))
deg_=K((0,-22),(.6,-23),(1.5,-34),(2.35,-62),(2.95,-48),(3.06,-50),(3.2,-122),(3.32,-180),(3.5,-206),(3.9,-200),(5.2,-201))
w1_=K((0,20),(2.9,19),(3.2,46),(3.35,66),(3.6,54),(5.2,50)); hs_=K((0,1.0),(2.9,1.08),(3.2,1.35),(3.35,1.55),(3.6,1.42),(5.2,1.38)); L_=K((0,560),(2.9,580),(3.3,620),(5.2,590))
sr_=K((0,0),(1.4,-4),(2.35,-34),(3.0,-40),(3.35,4),(5.2,6)); cam_=K((0,1.02),(1.4,1.0),(2.9,.93),(3.1,.95),(3.4,1.08),(3.8,1.05),(5.2,1.08)); lean_=K((0,0),(1.5,0),(2.9,3.2),(3.1,3),(3.34,-5),(3.8,-3.4),(5.2,-3.2))
sway_=K((0,30),(1.0,90),(1.8,10),(3.0,-20),(3.4,90),(4.2,20),(5.2,0)); fl_=K((0,.86),(1.5,.92),(3.0,.8),(3.4,1.22),(4.4,1.05),(5.2,1.05)); dy_=K((0,0),(2.4,-8),(3.0,-22),(3.36,14),(3.9,6),(5.2,8))
def blade(t,q): # point q along the blade, in figure space
    (x,y),d,s=hand_(t),math.radians(deg_(t)),hs_(t); return x+math.cos(d)*q*s,y+math.sin(d)*q*s
def trail(t):
    a=max(3.02,t-.17); b=min(t,3.5)
    fade=1-max(0,min(1,(t-3.3)/.42))
    if t<3.04 or b<=a+.004 and fade<=0: return ''
    if t>3.42: a=3.25+(t-3.42)*.55; b=3.5
    if b<=a or fade<=0: return ''
    n=22; o=''
    for q0,q1,c in ((.30,1.04,'#ff7a1f'),(.52,1.0,'#ffd98a'),(.72,.985,'#ffffff')):
        A=[];B=[]
        for i in range(n+1):
            u=i/n; tt=a+(b-a)*u; e=u**.8*fade; hi=blade(tt,L_(tt)*q1); mid=q1-(q1-q0)*e; lo=blade(tt,L_(tt)*mid); A.append(hi);B.append(lo)
        o+=P('M'+'L'.join('%.2f %.2f'%p for p in A+B[::-1])+'Z',c)
    return o
def glint(t):
    k=math.sin(math.pi*max(0,min(1,(t-2.42)/.5)))
    if k<=.01: return ''
    x,y=blade(t,150+390*max(0,min(1,(t-2.42)/.5))); r=78*k; q=9*k
    return P(''.join(('M' if i==0 else 'L')+'%.2f %.2f'%(x+math.cos(a)*z,y+math.sin(a)*z) for i in range(8) for a,z in [(i*math.pi/4+.2,(r if i%4==0 else r*.55) if i%2==0 else q)])+'Z','#fff')
def trojan(rt):
    t=TW(rt); reset(); CT['who']='t'; hy,by=hy_(t),by_(t); br=math.sin(6.283*rt*.42); k=math.cos(math.radians(by)); H=hand_(t); E=elb_(t); d=deg_(t); s=hs_(t)
    ex=lambda p:(p[0],p[1]+br*2)
    hang=arm((-196,250),(-240+br*2,420),(-192+br*3,560))
    body=trojan_front(by,sway_(t)+12*math.sin(6.283*rt*.7))+f'<g transform="scale({k:.4f} 1)">{hang}{shoulder(-196,226+br*2,1.05)}</g>'
    a_=arm((196*k,250),ex(E),ex(H))+shoulder(196*k,226+br*2,1.05,sr_(t),-1)
    w=sword(*ex(H),d,L_(t)/1.0,20,w1_(t),s)+grip(*ex(H),d,s,-1) # his left hand, seen from the back
    head=f'<g transform="translate(0 {br*1.6:.3f}) rotate({lean_(t)*.8:.3f})">{helm(hy)}</g>'
    # fierce look: the arm only passes the face during the cut
    fig=f'<g transform="translate({720-6*lean_(t):.3f} {398+dy_(t):.3f}) rotate({lean_(t):.3f} 0 400) scale(1.02)">{trail(t) if t<3.2 else ""}{body}{head}{trail(t) if t>=3.2 else ""}{a_}{w}{glint(t)}</g>'
    z=cam_(t); sh=max(0,1-abs(t-3.34)/.5)**2 if t>3.2 else 0
    c=(z,9*sh*wob(rt,5),8*sh*wob(rt,4.6,2),.35*sh*wob(rt,4,4))
    k=K((0,0),(3.05,0),(3.22,1),(3.7,.75),(4.6,0),(9,0))(t)
    fl=max(0,1-abs(t-HIT)/.05) if t<HIT else max(0,1-(t-HIT)/.13)
    b=at(blaze(RH,51,rt,40,fl_(t)),1+(z-1)*.45,c[1]*.5,c[2]*.5)+rays(rt,8,['#fff','#ffc24a','#ff7a1f'],k)+at(fig,*c)
    if fl>.01: b+=f'<rect x="-60" y="-60" width="1560" height="1020" fill="#fff1d6" opacity="{fl**1.4*.42:.3f}"/>'
    return b,c
# ================= Bear
BT=5.8; BW=K((0,0),(3.4,2.72),(4.05,3.12),(5.8,4.7))
bh_=K((0,-40),(.35,-40),(1.3,0),(9,0)); bb_=K((0,-36),(.55,-36),(1.6,0),(9,0))
jaw_=K((0,.10),(.9,.12),(1.6,.24),(2.3,.13),(2.72,.05),(3.06,1.02),(3.4,1.12),(4.3,1.05),(5.3,1.14))
hs__=K((0,.98),(1.6,1.0),(2.3,.97),(2.72,.93),(3.1,1.42),(3.5,1.5),(5.3,1.55)); hdy_=K((0,24),(1.6,26),(2.3,34),(2.72,50),(3.1,-12),(5.3,-14))
up_=K((0,0),(1.9,0),(2.6,.12),(3.1,.96),(3.35,1.03),(3.8,1),(5.3,1)); bcam=K((0,1.0),(1.6,1.03),(2.7,1.06),(3.1,1.0),(4.3,1.03),(5.3,1.07)); by__=K((0,0),(1.6,0),(2.7,26),(3.1,-6),(5.3,0)); bfl=K((0,.84),(1.6,.9),(2.7,.74),(3.15,1.24),(4.2,1.12),(5.3,1.12))
def furlimb(a,b,wa,wb,seed,lean=.8):
    dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;u=(dx/l,dy/l);n=(-u[1],u[0]); q=lambda s,w:(a[0]+dx*s+n[0]*w,a[1]+dy*s+n[1]*w)
    wm=(wa+wb)/2*1.1
    pts=[q(0,wa),q(.5,wm),q(.95,wb),q(1.1,0),q(.95,-wb),q(.5,-wm),q(0,-wa),q(-.12,0)]
    return 'M%.2f %.2f'%pts[0]+tufts(pts+[pts[0]],36,14,lean,seed,-1)+'Z'
def beararm(a):
    # shoulder swings out, forearm sweeps outward then up
    sa=math.radians(74-72*a); fa=math.radians(98-184*a); S=(262,262); U=212-12*a; F=250
    E=(S[0]+math.cos(sa)*U,S[1]+math.sin(sa)*U); w=(E[0]+math.cos(fa)*F,E[1]+math.sin(fa)*F); L=lambda t:(E[0]+(w[0]-E[0])*t,E[1]+(w[1]-E[1])*t)
    c,s=math.cos(fa),math.sin(fa); q=lambda u,v:(E[0]+c*u-s*v,E[1]+s*u+c*v)
    o=form(furlimb(S,E,62,60,8),FR,6,6,44,96,12)+form(furlimb(E,L(.86),60,50,9),FR,6,5,36,80,10)
    o+=form(closed([q(118,-56),q(170,-62),q(238,-54),q(246,0),q(238,54),q(170,62),q(118,56),q(110,0)]),BL,6,4,44,90,6,P('M'+'L'.join('%.2f %.2f'%q(*z) for z in [(166,-70),(166,70),(190,70),(190,-70)])+'Z','#ffd100'))
    ps=1.05+.3*a; p=q(F+84*ps-30,0); return o+paw(p[0],p[1],math.degrees(fa),ps,palm=True)
def bear(rt):
    t=BW(rt); reset(); CT['who']='b'; ns_=g; yaw=bb_(t); V=g['proj'](yaw); m=lambda p:closed(V(*p)); sym=g['sym']; furry=figs.furry; o=[]; br=math.sin(6.283*rt*.45); a=up_(t)
    o.append(form(g['furry']([(-150,60),(-290,120),(-350,300),(-340,620),(-300,820),(300,820),(340,620),(350,300),(290,120),(150,60)],44,26,.7,3,-1),FR,7,8,130,260,16,''.join(hatch(x,y,95,50,6,13,6,'#22100e',9,s) for x,y,s in [(-300,300,1),(-290,430,2),(250,300,3),(256,430,4)]),ink=8))
    B=brush
    o.append(form(m(sym([(0,240,60),(110,200,50),(196,220,20),(226,330,0),(222,470,0),(206,600,0),(212,820,0),(0,830,40)])),BL,8,6,120,250,14,P(m(sym([(0,470,70),(120,462,50),(240,430,0),(240,492,0),(120,524,50),(0,534,70)])),'#ffd100')+P(m([(-2,470,70),(-120,462,50),(-240,430,0),(-240,492,0),(-120,524,50),(-2,533,70)]),'#a87c08')+B(V((0,330,70),(0,440,75),(0,600,70),(0,820,60)),9)+B(V((-190,400,10),(-110,446,55),(-10,430,72)),9)+B(V((10,430,72),(110,446,55),(190,396,10)),9)+hatch(-190,560,75,64,7,-10,5),ink=8))
    ar=beararm(a+.012*wob(rt,2.2)*a)
    o.append(ar+f'<g transform="scale(-1 1)">{ar}</g>')
    for s in (-1,1): o.append(f'<g transform="scale({s} 1) translate({6*a:.2f} {br*2-10*a:.2f}) rotate({-13*a:.2f} 190 260)">'+form(closed([(150,176),(236,166),(318,214),(356,300),(340,360),(270,316),(190,300),(136,310)]),BL,7,6,54,120,14,B([(210,200),(270,230),(310,290)],7))+form(closed([(340,360),(356,320),(276,280),(190,266),(132,282),(136,310),(190,300),(270,316)]),YL,4,4,40,100,5)+'</g>')
    o.append(form('M-190 150'+tufts([(-190,150),(-170,260),(-90,340),(0,372+br*4),(90,340),(170,260),(190,150)],42,36,.1,18,1)+'Z',FR,6,4,90,180,10,''.join(B([(x,210),(x+6,260),(x*.9,310)],9,'#22100e',i) for i,x in enumerate((-110,-60,-8,50,104)))))
    r=max(0,min(1,(t-2.95)/.2))
    o.append(f'<g transform="translate({r*3.5*wob(rt,3.1):.3f} {hdy_(t)+br*2+r*3.5*wob(rt,3.6,1):.3f}) rotate({r*.9*wob(rt,2.2,2):.3f}) scale({hs__(t)*(1+.008*r*wob(rt,3.3)):.4f})">{bearhead(bh_(t),jaw_(t)+.05*r*wob(rt,3.8,3))}</g>')
    z=bcam(t); fig=f'<g transform="translate(720 {334+by__(t):.3f}) scale(1.02)">{"".join(o)}</g>'
    e=K((0,0),(2.9,0),(3.12,1),(3.6,.7),(4.6,.45),(5.3,.35))(t); c=(z,7*e*wob(rt,4.6),6*e*wob(rt,4.2,2),.3*e*wob(rt,5,4))
    k=K((0,0),(2.85,0),(3.1,1),(4.4,.8),(5.3,.7))(t); ri=''
    for i in range(12): # sound rings leave the mouth and thin out as they grow
        u=(t-2.98-i*.2)/.95
        if 0<u<1:
            R=(150+u*980)
            rr=random.Random(i)
            for h in range(6):
                a0=h*60+rr.uniform(0,30); ri+=B([(720+math.cos(math.radians(a0+j*7))*R*1.15,470+math.sin(math.radians(a0+j*7))*R) for j in range(7)],30*math.sin(math.pi*min(1,u*1.15))**.8 if u<.87 else 0.01,'#fff' if i%2 else '#57bdff',0,.5)
    b=at(blaze(BH,82,rt,-40,bfl(t)),1+(z-1)*.45,c[1]*.5,c[2]*.5)+rays(rt,11,['#fff','#57bdff'],k)+ri+at(fig,*c)
    return b,c
FN={'t':(trojan,TT),'b':(bear,BT)}
def init(d): OUT_['d']=d.lstrip('/'); trojan(0); bear(0) # settle tuft counts on the opening pose
def job(a):
    nm,i,t,out=a; b,c=FN[nm][0](t); frame(f'{nm}{i:04d}',b,c,out)
if __name__=='__main__':
    from multiprocessing import Pool
    out=os.path.abspath(sys.argv[1]); fps=float(sys.argv[2]); os.makedirs(out,exist_ok=True); T=[float(x) for x in sys.argv[3:]]; J=[]
    for nm in FN: J+=[(nm,i,t,out) for i,t in enumerate(T or [i/fps for i in range(int(round(FN[nm][1]*fps)))])]
    with Pool(8,init,(out,)) as p: p.map(job,J,4)
    for f in os.listdir(out):
        if f.startswith('.fire'): os.remove(out+'/'+f)
    print(len(J))
