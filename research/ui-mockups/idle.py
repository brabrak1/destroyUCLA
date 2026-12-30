"""Title screen loop: breathing fighters; the bear claws DESTROY into DEFEND, the Trojan cuts it back. python3 idle.py <dir> <fps> [times]"""
import sys,os,math,random,base64
import anim,burn,lib,numpy as np
from PIL import Image
from anim import K,P,wob,closed,form,furlimb,FR,BL,brush,reset,CT
T=12.0; BH_=3.3; TH=8.6   # loop length, the two hits
G=dict(DESTROY=0,DEFEND=0,UCLA=0); W_=dict(DESTROY=410.5,DEFEND=373.5,UCLA=234.9,SP=32.2)
VH=750
# ---- the side-on drawings, with their joints opened up
s=open('figs.py').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("    o.append(form('M320 380C220","    o.append(X['cape']); o.append(form('M320 380C220"); r("    # far arm: upper arm","    o.append('</g>')\n    # far arm: upper arm")
r("""o.append(f'<g transform="translate(176 6) scale(.425)">""","""o.append(f'<g transform="translate(176 {6+X["head"]:.3f}) rotate({X["nod"]:.3f} 420 700) scale(.425)">""")
a=s.index("    # far arm raised to strike"); b=s.index("    # torso\n",a); s=s[:a]+"    o.append(X['arm'])\n"+s[b:]
r("o.append(paw(684,322,-66,.98,palm=True))","o.append(X['paw'])")
r('translate(34 40) scale(.9)','translate(34 {40+X["near"]:.3f}) scale(.9)'); r("o[:n0]+[f'<g","o[:n0]+[f'<g")
r("translate(190 {10+dy})","translate(190 {10+dy:.3f})")
ns={'X':{}}; exec(s,ns); ns['brush']=brush; ns['tufts']=anim.tufts; X=ns['X']; figpaw=ns['paw']
rs=open('scenes2.py').read(); exec(rs[rs.index('def royce'):rs.index("b='<circle")])
br=lambda t,p=0:math.sin(6.28318*t/4+p)  # one breath every 4 s, so 3 fit the loop
# ---- Trojan
t0=TH
def cyc(*k): return K((-.01,k[0][1]),*k,(T+.01,k[-1][1]))
R=t0-1.35
hand=cyc((0,(326,612)),(R,(326,612)),(t0-.5,(134,170)),(t0-.22,(126,152)),(t0-.05,(330,236)),(t0+.09,(470,392)),(t0+.3,(446,610)),(t0+.75,(436,630)),(t0+2.1,(326,612)))
elb=cyc((0,(138,590)),(R,(138,590)),(t0-.5,(78,346)),(t0-.22,(72,332)),(t0-.05,(210,320)),(t0+.09,(262,392)),(t0+.3,(252,512)),(t0+.75,(248,520)),(t0+2.1,(138,590)))
deg=cyc((0,-41),(R,-41),(t0-.5,-92),(t0-.22,-101),(t0-.05,-72),(t0+.09,-18),(t0+.3,28),(t0+.75,31),(t0+2.1,-41))
shl=cyc((0,0),(R,0),(t0-.5,36),(t0-.22,38),(t0+.09,-12),(t0+.5,-16),(t0+2.1,0))
tx=cyc((0,0),(BH_-.5,0),(BH_+.1,-34),(BH_+.7,-26),(BH_+2,0),(R,0),(t0-.3,16),(t0+.09,78),(t0+.7,70),(t0+2.2,0)); ty=cyc((0,0),(R,0),(t0-.3,14),(t0+.09,-26),(t0+.7,-8),(t0+2.2,0)); tr=cyc((0,0),(BH_-.5,0),(BH_+.1,-3),(BH_+2,0),(R,0),(t0-.3,-4),(t0+.09,5),(t0+.7,4),(t0+2.2,0))
def tplace(t):
    b=br(t); return -70+tx(t),96+ty(t),tr(t),.82*(1+.007*b),.82*(1+.013*b)
def tpt(t,x,y): # figure space -> screen, waist (400,900) stays planted
    dx,dy,ro,sx,sy=tplace(t); a=math.radians(ro); u,v=(x-400)*sx,(y-900)*sy; return 400*.82+dx+u*math.cos(a)-v*math.sin(a),900*.82+dy+u*math.sin(a)+v*math.cos(a)
def tip(t,q): h=hand(t); d=math.radians(deg(t)); return tpt(t,h[0]+math.cos(d)*q,h[1]+math.sin(d)*q)
def put(g,pl,f=1,x0=400): dx,dy,ro,sx,sy=pl; return f'<g transform="translate({f*400*.82+dx:.3f} {900*.82+dy:.3f}) rotate({ro:.3f}) scale({f*sx:.5f} {sy:.5f}) translate(-400 -900)">{g}</g>'
def trojan(t):
    CT['who']='it'; b=br(t); h=hand(t); e=elb(t); X.update(cape=f'<g transform="rotate({1.3*math.sin(6.28318*t/6)+tx(t)*.05:.3f} 320 400)">',head=-3.2*br(t,-.5),nod=1.1*br(t,-.9)-tr(t)*.5)
    return put(ns['trojan'](elbow=(e[0]-2*b,e[1]-3*b),hand=(h[0],h[1]-4*b),deg=deg(t)+.9*b+.0001,shoulder=shl(t)+1.6*b),tplace(t))
def swoosh(t):
    a=max(t0-.2,t-.15); b=min(t,t0+.2); f=1-max(0,min(1,(t-t0-.04)/.2))
    if t<t0-.18 or f<=0: return ''
    if t>t0+.1: a=t0-.02+(t-t0-.1)*.6
    if b<=a+.002: return ''
    o=''
    for q0,q1,c in ((.35,1.05,'#ff7a1f'),(.58,1.01,'#ffd98a'),(.76,.99,'#fff')):
        A=[];B=[]
        for i in range(25):
            u=i/24; tt=a+(b-a)*u; A.append(tip(tt,590*q1)); B.append(tip(tt,590*(q1-(q1-q0)*u**.8*f)))
        o+=P('M'+'L'.join('%.2f %.2f'%p for p in A+B[::-1])+'Z',c)
    return o
# ---- Bear (drawn facing right, then mirrored)
b0=BH_; Q=b0-1.25
pw=cyc((0,(684,322)),(Q,(684,322)),(b0-.42,(742,214)),(b0-.24,(744,196)),(b0-.08,(800,24)),(b0+.02,(950,0)),(b0+.13,(1086,130)),(b0+.32,(1030,390)),(b0+.7,(960,430)),(b0+2,(684,322)))
el=cyc((0,(668,640)),(Q,(668,640)),(b0-.42,(712,560)),(b0-.24,(712,540)),(b0-.08,(700,300)),(b0+.02,(766,270)),(b0+.13,(826,320)),(b0+.32,(806,470)),(b0+.7,(784,520)),(b0+2,(668,640)))
pa=cyc((0,-68),(Q,-68),(b0-.24,-92),(b0-.08,-66),(b0+.02,-46),(b0+.13,-10),(b0+.32,22),(b0+.7,10),(b0+2,-68)); ps=cyc((0,.98),(Q,.98),(b0-.24,1),(b0+.02,1.3),(b0+.13,1.36),(b0+.7,1.12),(b0+2,.98))
bx=cyc((0,0),(Q,0),(b0-.3,38),(b0+.08,-196),(b0+.5,-176),(b0+2.1,0),(t0-.35,0),(t0+.15,46),(t0+.8,34),(t0+2.1,0)); by=cyc((0,0),(Q,0),(b0-.3,18),(b0+.05,-58),(b0+.5,-20),(b0+2.1,0)); bro=cyc((0,0),(Q,0),(b0-.3,4),(b0+.08,-6),(b0+.6,-4),(b0+2.1,0),(t0-.35,0),(t0+.15,3.5),(t0+2.1,0))
jw=cyc((0,0),(Q,0),(b0-.3,-15),(b0+.03,14),(b0+.6,10),(b0+2,0),(t0-.2,0),(t0+.2,-10),(t0+2.1,0)); ti=cyc((0,0),(Q,0),(b0-.3,6),(b0+.05,-7),(b0+2,0))
def bplace(t): b=br(t,.9); return 1530-0+bx(t),96+by(t),bro(t),.82*(1+.008*b),.82*(1+.014*b)
def bear(t):
    CT['who']='ib'; b=br(t,.9); p=pw(t); E=el(t); p=(p[0],p[1]-5*b); a=math.radians(pa(t)); k=ps(t)
    w=(p[0]-math.cos(a)*76*k,p[1]-math.sin(a)*76*k); S=(572,486); L=lambda u:(E[0]+(w[0]-E[0])*u,E[1]+(w[1]-E[1])*u)
    fx,fy=w[0]-E[0],w[1]-E[1]; l=math.hypot(fx,fy); c,sn=fx/l,fy/l; q=lambda u,v:(E[0]+fx*u-sn*v*k,E[1]+fy*u+c*v*k)
    X['arm']=form(furlimb(S,E,64,58,5),FR,6,4,34,70,12)+form(furlimb(E,L(.9),58*k**.5,50*k,6),FR,7,4,36,76,8)+form(closed([q(.5,-56),q(.72,-61),q(.98,-52),q(1,0),q(.98,52),q(.72,61),q(.5,56),q(.47,0)]),BL,6,3,34,72,6,P('M'+'L'.join('%.2f %.2f'%q(*z) for z in [(.68,-68),(.68,68),(.78,68),(.78,-68)])+'Z','#ffd100'))
    X['paw']=figpaw(p[0],p[1],pa(t),k,palm=True); X['near']=-5*br(t,.5)
    return put(ns['ursa'](jw(t)+1.2*br(t,.3),ti(t)+.9*br(t,.2),-4*br(t,.4)),bplace(t),-1)
# ---- the word
def cx_(w): return W_[w]+W_['SP']+W_['UCLA']
mix=cyc((0,0),(b0+.02,0),(b0+.5,1),(t0+.02,1),(t0+.5,0)) # UCLA slides so the name stays centred
def ux(t): m=mix(t); return 720+((1-m)*cx_('DESTROY')+m*cx_('DEFEND'))/2-W_['UCLA']
def word(w,x,col,ex=''): return f'<text x="{x:.2f}" y="106" text-anchor="{"start" if w=="UCLA" else "end"}" font-family="G" font-size="92" fill="{col}" stroke="{lib.INK}" stroke-width="12" stroke-linejoin="round" paint-order="stroke" {ex}>{w}</text>'
def hexmix(a,b,u): u=max(0,min(1,u)); return '#'+''.join('%02x'%round(int(a[i:i+2],16)*(1-u)+int(b[i:i+2],16)*u) for i in (1,3,5))
def tear(t,t1,old,new,lines,hot,sw,dirn,fall):
    """lines: cuts as (x0,y0,x1,y1) in sweep order. Pieces of `old` drop away, `new` shows through the opening cuts"""
    u=t-t1; e=ux(t)-W_['SP']; pr=max(0,min(1,(u+.06)/sw)); o=''; rr=random.Random(5)
    n=len(lines); jag=[[rr.uniform(-5,5) for _ in range(15)] for _ in lines]
    pts=lambda i,off:[(lines[i][0]+(lines[i][2]-lines[i][0])*z/14,lines[i][1]+(lines[i][3]-lines[i][1])*z/14+jag[i][z]+off) for z in range(15)]
    path=lambda p:'M'+'L'.join('%.2f %.2f'%q for q in p)+'Z'
    # opening: each cut widens until the whole new word shows
    g=max(0,min(1,(u-.0)/.42)); g=g*g*(3-2*g); cl=''
    for i in range(n):
        a=lines[i]; m=max(1,int(14*pr)); hi=pts(i,-(2+75*g))[:m+1]; lo=pts(i,2+75*g)[:m+1]; cl+=path(hi+lo[::-1])
    o+=f'<clipPath id="nw"><path d="{cl}"/></clipPath><g clip-path="url(#nw)">{word(new,e,hexmix(hot,"#ffffff",(u-.35)/.9))}</g>' if g<1 else word(new,e,hexmix(hot,'#ffffff',(u-.35)/.9))
    if u<1.15:
        for i in range(n+1):
            top=pts(i-1,0) if i else [(lines[0][0],-160),(lines[0][2],-160)]; bot=pts(i,0) if i<n else [(lines[-1][0],320),(lines[-1][2],320)]
            v=max(0,u-.03-.035*i); dx,dy,ro=fall(i,n); op=1-max(0,min(1,(v-.22)/.36))
            if op>0: o+=f'<clipPath id="pc{i}"><path d="{path(top+bot[::-1])}"/></clipPath><g opacity="{op:.3f}" transform="translate({dx*v:.2f} {dy*v+780*v*v:.2f}) rotate({ro*v:.2f} 600 75)"><g clip-path="url(#pc{i})">{word(old,e0(t1),"#ffffff")}</g></g>'
    return o
def e0(t1): return ux(t1-.05)-W_['SP']
def scars(t,t1,lines,sw,col,wd):
    u=t-t1; pr=max(0,min(1,(u+.08)/sw)); f=1-max(0,min(1,(u-.12)/.5)); o=''
    if pr<=0 or f<=0: return ''
    for x0,y0,x1,y1 in lines:
        X0,Y0,X1,Y1=x0-(x1-x0)*.1,y0-(y1-y0)*.1,x1+(x1-x0)*.12,y1+(y1-y0)*.12; tail=max(0,min(.9,(u-.05)/.6)); A=[];B=[]
        for z in range(21):
            q=tail+(pr-tail)*z/20 if pr>tail else pr; h=wd*f*math.sin(math.pi*z/20)**.6; bow=-14*math.sin(math.pi*q); A.append((X0+(X1-X0)*q,Y0+(Y1-Y0)*q+bow-h)); B.append((X0+(X1-X0)*q,Y0+(Y1-Y0)*q+bow+h))
        for m,c in ((1,col),(.5,'#ffffff')): o+=P('M'+'L'.join('%.2f %.2f'%((a[0]+b[0])/2,(a[1]+b[1])/2+(-1 if j<21 else 1)*abs(a[1]-b[1])/2*m) for j,(a,b) in enumerate(list(zip(A,B))+list(zip(A,B))[::-1]))+'Z',c)
    return o
CL=[(840,2+i*27,372,48+i*27) for i in range(4)]; CUTL=[(372,28,800,122)]
def shards(t,t1,cols,cx,sg):
    u=t-t1; o=''
    if not 0<u<.9: return o
    rr=random.Random(int(t1*10))
    for i in range(34):
        x=rr.uniform(390,790);y=rr.uniform(30,110);vx=sg*rr.uniform(80,520)+rr.uniform(-120,120);vy=rr.uniform(-330,120);z=rr.uniform(5,15)*(1-u/.9);a=rr.uniform(0,6)+u*rr.uniform(-9,9);X_,Y_=x+vx*u,y+vy*u+640*u*u
        o+=P('M'+'L'.join('%.2f %.2f'%(X_+math.cos(a+j*2.1)*z*(1.5 if j==0 else .7),Y_+math.sin(a+j*2.1)*z*(1.5 if j==0 else .7)) for j in range(3))+'Z',cols[i%len(cols)])
    return o
def title(t):
    U=word('UCLA',ux(t),'#ffffff')
    if t<b0-.1 or t>t0+1.3: return word('DESTROY',ux(t)-W_['SP'],'#ffffff')+U
    if t<b0+1.6: return tear(t,b0,'DESTROY','DEFEND',CL,'#57bdff',.2,-1,lambda i,n:(-60-38*i,-70+34*i,(-1)**i*(14+5*i)))+U
    if t<t0-.1: return word('DEFEND',ux(t)-W_['SP'],'#ffffff')+U
    return tear(t,t0,'DEFEND','DESTROY',CUTL,'#ff7a1f',.16,1,lambda i,n:(150,-120,16) if i==0 else (-90,40,-13))+U
# ---- fire that loops: the heat of the last seconds melts into the heat that starts the loop
RH=["#5a070d","#a30f16","#e2361c","#ff7a1f","#ffc24a"]; BHc=["#08244f","#0f4f9f","#1f86e0","#57bdff","#c9f0ff"]
def loopfire(t,seed,amp,layers,tag,clear):
    size=(2160,1360); idx=np.zeros(size[::-1],np.uint8); F=2.0; w=max(0,(t-(T-F))/F); w=w*w*(3-2*w)
    for n,(bands,a,k,sp) in enumerate(layers):
        A=a*amp; h=burn.heat(t+4+n*7.3,A,seed+n*20,0,k,sp)
        if w>0: h=h*(1-w)+burn.heat(t-T+4+n*7.3,A,seed+n*20,0,k,sp)*w
        h=np.asarray(Image.fromarray(h.astype(np.float32)).resize(size,Image.BICUBIC))
        for c,cut in bands: idx[h>cut]=c+1
    # red meets blue along a wandering seam
    yy=np.arange(size[1])/size[1]; seam=(720+90+26*np.sin(yy*9+6.28318*t/3)+15*np.sin(yy*21-6.28318*t/2))/1620*size[0]
    idx=np.where((np.arange(size[0])[None,:]>seam[:,None])&(idx>0),idx+5,idx).astype(np.uint8)
    im=Image.fromarray(idx); pal=[0x0b,0x07,0x09]
    for c in RH+BHc: pal+=[int(c[j:j+2],16) for j in (1,3,5)]
    im.putpalette(pal+[0]*(768-len(pal))); p=f'{OUT[0]}/.f{os.getpid()}.png'; im.save(p,**({'transparency':0} if clear else {})); return '<image href="data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode()+f'" x="-90" y="-216" width="1620" height="1020" preserveAspectRatio="none"/>'
OUT=['.']
def sparks(t):
    rr=random.Random(3);o=''
    for i in range(44):
        x0=rr.uniform(-40,1480);n=rr.choice((5,6,7,8));ph=rr.random();z=rr.uniform(6,14);f=rr.choice((1,2));w=rr.uniform(0,6.28);H=rr.uniform(500,860); cy=t/T*n+ph;u=cy%1;j=int(cy)%n;x0+=((j*37)%11-5)*22
        pos=lambda u:(x0+34*u*math.sin(6.28318*u*f+w),770-u**.85*H); a=pos(u);b=pos(max(0,u-.03));s_=z*min(1,u*8)*(1-u)**.5*(.75+.25*math.sin(6.28318*t*rr.choice((4,5,6))+w)); dx,dy=a[0]-b[0],a[1]-b[1];l=math.hypot(dx,dy) or 1;nx,ny=-dy/l*s_*.5,dx/l*s_*.5
        o+=P(f'M{a[0]+dx/l*s_:.2f} {a[1]+dy/l*s_:.2f}L{a[0]+nx:.2f} {a[1]+ny:.2f}L{b[0]:.2f} {b[1]:.2f}L{a[0]-nx:.2f} {a[1]-ny:.2f}Z',(RH if x0<720 else BHc)[2+i%3])
    return o
FONT=open('grad.b64').read()
def scene(t):
    reset(); fl=1+.16*math.exp(-((t-b0-.15)/.35)**2)+.16*math.exp(-((t-t0-.1)/.35)**2)
    L=burn.LAY; back=loopfire(t,51,.86*fl,L,'a',False); front=loopfire(t,151,.40*fl,(L[1],L[2]),'b',True)
    sun='<circle cx="720" cy="400" r="292" fill="#8a0d12"/><path d="M720 108A292 292 0 0 1 720 692Z" fill="#0c3f86"/><circle cx="726" cy="396" r="252" fill="#fff1cf"/>'
    lit=hexmix('#ff8a1f','#ffc24a',.5+.3*math.sin(6.28318*t/1.5)+.2*math.sin(6.28318*t/.8))
    sh=lambda c:max(0,1-abs(t-c-.05)/.35)**2*(t>c-.05); q=7*(sh(b0)+sh(t0)); dx,dy=q*wob(t,5),q*wob(t,4.4,2)
    g=back+sun+f'<g transform="translate(0 -20)"><path d="M300 690H1140V800H300Z" fill="#0b0709"/>{royce("#0b0709",lit)}</g>'+front+sparks(t)
    tr_=trojan(t); be=bear(t); ti_=title(t); fx=scars(t,b0,CL,.2,'#57bdff',9)+scars(t,t0,CUTL,.16,'#ff7a1f',13)+shards(t,b0,['#fff','#57bdff','#c9f0ff'],0,-1)+shards(t,t0,['#fff','#ffc24a','#ff7a1f'],0,1)
    rough=lambda b,n:f'<g filter="url(#rough)">{b}</g>'
    return f'<g transform="translate({dx:.3f} {dy:.3f})">'+rough(g,0)+ti_+rough(swoosh(t)+tr_+be+fx,1)+'</g>'
def frame(i,t):
    open(f'{OUT[0]}/i{i:04d}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 {VH}" width="100%" height="100%"><style>@font-face{{font-family:G;src:url(data:font/woff2;base64,{FONT})}}</style><filter id="rough" x="-40" y="-40" width="1520" height="{VH+80}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter><rect width="1440" height="{VH}" fill="#0b0709"/>{scene(t)}</svg>')
def init(d): OUT[0]=d; reset(); trojan(0); bear(0)
def job(a): frame(*a)
if __name__=='__main__':
    from multiprocessing import Pool
    out=os.path.abspath(sys.argv[1]); fps=float(sys.argv[2]); os.makedirs(out,exist_ok=True); ts=[float(x) for x in sys.argv[3:]] or [i/fps for i in range(int(T*fps))]
    with Pool(8,init,(out,)) as p: p.map(job,list(enumerate(ts)),4)
    for f in os.listdir(out):
        if f.startswith('.f'): os.remove(out+'/'+f)
