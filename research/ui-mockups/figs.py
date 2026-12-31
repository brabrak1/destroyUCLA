import sys,math,random; sys.path.insert(0,'.'); from lib import *
def closed(pts,n=10):
    m=len(pts);o=[]
    for i in range(m):
        a,b,c,d=pts[i-1],pts[i],pts[(i+1)%m],pts[(i+2)%m]
        for s in range(n):
            t=s/n;o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
    return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in o)+'Z'
def brush(pts,w,col=INK,seed=0,head=.25):
    """one ink stroke: swells early, tapers to nothing, slightly uneven"""
    c=cr(pts,14);n=len(c);r=random.Random(seed+int(pts[0][0]*7+pts[0][1]));L=[];R=[]
    for i,(x,y) in enumerate(c):
        t=i/(n-1);q=(t/head)**.6 if t<head else ((1-t)/(1-head))**.8;h=w/2*q*r.uniform(.86,1.12)
        a=c[max(0,i-1)];b=c[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;L.append((x-dy/l*h,y+dx/l*h));R.append((x+dy/l*h,y-dx/l*h))
    return P('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in L+R[::-1])+'Z',col)
def hatch(x,y,ang,ln,n,gap,w,col=INK,curve=6,seed=1):
    r=random.Random(seed);a=math.radians(ang);ux,uy=math.cos(a),math.sin(a);o=''
    for i in range(n):
        sx,sy=x-uy*gap*i+r.uniform(-3,3),y+ux*gap*i+r.uniform(-3,3);l=ln*r.uniform(.55,1.1)*(1-.35*abs(i/n-.4)*2)
        o+=brush([(sx,sy),(sx+ux*l*.5-uy*curve,sy+uy*l*.5+ux*curve),(sx+ux*l,sy+uy*l)],w*r.uniform(.7,1.2),col,i,.12)
    return o
def form(d,pal,f=5,b=5,mid=26,dk=54,dy=10,extra='',ink=5,line=True):
    """front rim (clash light), back rim (team flame), then lit / mid / dark bands"""
    rim,back,lit,md,dark=pal;i,j,k=uid(),uid(),uid()
    o=P(d,INK,stroke=INK,stroke_width=ink,stroke_linejoin='round',transform='translate(-1.5 2.5)') if line else ''
    o+=f'<clipPath id="{i}"><path d="{d}"/></clipPath><clipPath id="{j}"><path d="{d}" transform="translate({-f} {f*.4})"/></clipPath><clipPath id="{k}"><path d="{d}" transform="translate({b} {-b*.3})"/></clipPath>'
    return o+f'<g clip-path="url(#{i})">{P(d,rim)}<g clip-path="url(#{j})">{P(d,back)}<g clip-path="url(#{k})">{P(d,lit)}<path d="{d}" fill="{md}" transform="translate({-mid} {dy})"/><path d="{d}" fill="{dark}" transform="translate({-dk} {dy*1.8})"/>{extra}</g></g></g>'
SK=('#ffe6bd','#ff4a2a','#d07a42','#8a3d22','#3b1512'); GD=('#fff6d2','#ff4a2a','#e3a32a','#93500f','#3a1608'); CR=('#ff9a7a','#ff4a2a','#b5121c','#6b0610','#230307')
FR=('#ffe3b4','#3fa8ff','#a9622c','#5e3219','#22100e'); BL=('#e4f5ff','#3fa8ff','#2f86cf','#174f8c','#071a38'); YL=('#fff6d2','#3fa8ff','#ffd100','#b08408','#4a3206')
def limb(pts,n=14):
    c=cr([(x,y) for x,y,_ in pts],n); N=len(c); L=[];R=[]; k=len(pts)-1
    W=[w for _,_,w in pts]
    for i,(x,y) in enumerate(c):
        t=min(i/n,k-1e-6); q=int(t); f=t-q; f=f*f*(3-2*f); w=W[q]*(1-f)+W[q+1]*f
        a=c[max(0,i-1)];b=c[min(N-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1
        L.append((x-dy/l*w,y+dx/l*w));R.append((x+dy/l*w,y-dx/l*w))
    return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in L+R[::-1])+'Z'
def trojan(elbow=(138,590),hand=(326,612),deg=-41,shoulder=0,trail=''):
    o=[]; m=closed
    # cape blown back
    o.append(form('M320 380C220 372 130 410 60 480C-10 550 -90 560 -180 530C-140 600 -110 634 -60 650C-120 716 -170 726 -230 726C-160 800 -60 812 20 786C10 860 -30 910 -80 960L330 960L380 440Z',CR,6,6,30,90,18,''.join(brush(p,9,'#230307',3) for p in [[(260,400),(130,480),(20,610),(-50,720)],[(270,440),(180,560),(100,720),(70,910)],[(220,390),(90,470),(-30,560),(-140,590)]])))
    # far arm: upper arm, forearm to the hip, bracer
    o.append(form(limb([(566,440,44),(606,520,42),(616,596,33)]),SK,5,3,18,42,8))
    o.append(form(limb([(616,580,34),(592,650,36),(540,716,25)]),SK,5,3,16,36,8)); o.append(form(limb([(606,626,36),(580,668,34),(552,704,28)]),GD,5,3,18,38,6))
    # far pauldron
    for y in (34,0): o.append(form(m([(520,404+y),(568,392+y),(612,414+y),(634,470+y),(600,462+y),(552,456+y)]),GD,5,3,22,52,8))
    # skirt strips and hips
    o.append(form('M296 760L548 756L566 960L280 960Z',CR,5,3,60,130,6))
    for i in range(6): x=290+i*44; o.append(form(f'M{x} 786L{x+42} 786L{x+46+i} 960L{x-4+i} 960Z',GD if i%2 else CR,4,2,12,26,4,ink=4))
    # the chestplate: one hammered shell, chest and stomach modelled as planes and engraved lines
    sh='M292 402C326 432 374 448 420 448C468 446 506 430 532 398C556 408 566 432 570 462C574 500 590 520 588 552C584 612 560 680 556 770C500 800 344 804 288 776C284 690 258 618 244 556C236 520 252 500 254 466C256 434 268 410 292 402Z'
    pl=P('M424 470C470 452 530 452 566 486C580 530 552 566 500 574C460 578 432 566 424 548Z','#f0bb45')+P('M524 462C552 468 572 490 574 516C572 548 548 566 516 572C546 540 550 500 524 462Z','#fff6d2')
    pl+=P('M412 470C364 450 300 454 266 492C258 534 286 566 340 574C378 578 404 566 412 548Z','#b8741a')+P('M392 474C404 500 402 540 376 570C396 568 408 560 412 548L412 470Z','#e3a32a')
    pl+=P('M428 584C460 592 500 590 530 578C526 640 512 700 508 780L428 790Z','#d9951c')+P('M530 578C548 572 566 562 578 548C574 620 552 690 548 780L520 784C520 700 530 640 530 578Z','#fff6d2')
    pl+=brush([(266,540),(300,572),(350,582),(412,560)],10)+brush([(426,560),(480,586),(540,574),(578,540)],10)+brush([(419,456),(422,520),(418,600),(422,700),(418,790)],8)
    for y in (628,682,736): pl+=brush([(424,y),(464,y+9),(506,y-4)],6)+brush([(412,y),(376,y+8),(338,y-6)],6)+brush([(430,y+9),(466,y+16),(500,y+4)],3,'#fff6d2')
    pl+=brush([(520,600),(512,680),(514,770)],6)+brush([(326,600),(334,680),(330,770)],6)+hatch(262,590,74,60,6,-9,5,seed=4)+hatch(282,500,-14,50,5,-9,4,seed=6)
    pl+=brush([(296,414),(350,452),(420,464),(488,450),(534,410)],8,'#fff6d2',3)+brush([(290,424),(350,466),(420,478),(490,464),(540,420)],5)
    o.append(form(sh,GD,7,5,90,190,12,pl,ink=6))
    o.append(form('M284 758C350 790 490 790 560 754L562 794C490 828 350 830 282 800Z',CR,5,3,50,130,5)); o.append(form(m([(420,768),(446,790),(422,816),(396,792)]),GD,4,2,10,22,5))
    # neck: rises under the helmet, slopes into the shoulders, with the long muscle from behind the ear to the collarbone
    o.append(form('M300 214C314 258 322 300 319 340C317 366 312 384 306 402L340 428L500 424C488 398 473 372 470 334L464 220Z',SK,4,4,20,46,8,P('M352 262C372 312 396 354 432 398L398 412C368 366 344 318 334 268Z','#8a3f24')+brush([(348,276),(372,330),(408,384),(430,402)],5)+brush([(330,300),(334,340),(326,372)],3.5)))
    o.append(form(m([(292,384),(340,366),(410,392),(478,372),(536,384),(520,424),(430,452),(330,434)]),CR,5,4,40,110,10,brush([(312,394),(370,424),(430,430)],7)+brush([(440,408),(490,404),(520,394)],6)))
    o.append(f'<g transform="translate(176 6) scale(.425)">{warrior(True)}</g>')
    # near arm
    ex,ey=elbow; hx,hy=hand; mx,my=(184+ex)/2,(430+ey)/2; wx,wy=hx-26,hy+8; L=lambda t:(ex+(wx-ex)*t,ey+(wy-ey)*t)
    if trail: o.append(trail)
    if deg==-41:
        o.append(form(limb([(184,430,52),(150,512,54),(136,596,38)]),SK,5,6,26,58,10,brush([(176,486),(182,530),(160,580)],7)+brush([(126,500),(112,550),(122,592)],6)+hatch(118,520,66,40,5,-9,4,seed=5)))
        o.append(form(limb([(138,584,40),(206,634,42),(300,622,26)]),SK,5,5,18,42,10)); o.append(form(limb([(158,600,46),(214,634,44),(276,626,32)]),GD,5,5,24,52,8,brush([(176,590),(168,622),(182,660)],5)+brush([(252,600),(256,626),(266,652)],5)))
    else:
        o.append(form(limb([(184,430,52),(mx,my,54),(ex,ey,40)]),SK,5,6,26,58,10)); o.append(form(limb([(ex,ey,41),(*L(.45),41),(*L(1),27)]),SK,5,5,18,42,10)); o.append(form(limb([(*L(.12),46),(*L(.5),44),(*L(.88),32)]),GD,5,5,24,52,8))
    c,d=math.cos(math.radians(deg)),math.sin(math.radians(deg))
    def pt(t,s): return (hx+t*c-s*d,hy+t*d+s*c)
    q=lambda *a:'M'+'L'.join('%.1f %.1f'%pt(*p) for p in a)+'Z'
    o.append(P(q((36,-19),(490,-17),(590,2),(490,19),(36,20)),INK,stroke=INK,stroke_width=9,stroke_linejoin='round'))
    o.append(P(q((36,-19),(490,-17),(590,2),(36,2)),'#ffffff')+P(q((36,2),(590,2),(490,19),(36,20)),'#7d8aa0')+P(q((36,10),(470,10),(490,19),(36,20)),'#39404f')+P(q((60,-8),(410,-5),(420,-1),(60,-1)),'#c3ccda')+P(q((270,-18),(310,-18),(292,2),(252,2)),'#ffd9c4'))
    o.append(form(q((14,-52),(30,-56),(38,0),(30,56),(14,52),(20,0)),GD,4,3,8,16,5)); o.append(form(q((-88,-8),(16,-9),(16,9),(-88,8)),CR,3,2,6,12,3)); x,y=pt(-94,0); o.append(form(m([(x-14,y),(x,y-14),(x+14,y),(x,y+14)]),GD,3,2,7,14,4))
    H=lambda pts:m([pt(*p) for p in pts]); B=lambda pts,w,c=INK:brush([pt(*p) for p in pts],w,c)
    # the sword hand from outside: thumb behind the grip by the guard, fingers curling away under it, back of the hand on top
    o.append(form(H([(-10,-40),(4,-43),(15,-33),(19,-17),(17,-2),(8,6),(-6,0)]),SK,3,3,10,22,5,B([(7,-26),(15,-23)],3),ink=5))
    for t,l,w in ((-53,23,9),(-35,29,10),(-16,31,10.5),(3,27,10)):
        o.append(form(H([(t-w,-6),(t+w,-6),(t+w*1.04,l-13),(t+w*.7,l-2),(t,l+1),(t-w*.7,l-2),(t-w*1.04,l-13)]),SK,3,3,10,22,5,B([(t-w*.7,l-9),(t,l-6),(t+w*.7,l-9)],3),ink=5))
    o.append(form(H([(-76,-20),(-68,-44),(-38,-52),(-6,-46),(10,-30),(14,-8),(11,5),(3,9),(-6,5),(-16,11),(-26,6),(-35,9),(-45,3),(-54,5),(-64,-3)]),SK,4,5,20,42,7,''.join(B([(t-6,1),(t,-4),(t+6,1)],3) for t in (-53,-35,-16,2))+B([(-26,-10),(-34,-28)],3)+B([(-8,-10),(-20,-30)],3)+B([(-44,-12),(-48,-28)],3),ink=5))
    np=len(o)
    # near pauldron: three lapped plates
    for k,(x,y,w) in enumerate([(-22,66,.94),(-12,34,1),(0,0,1)]):
        T=lambda px,py:(190+(px-190)*w+x,400+(py-400)*w+y)
        o.append(form(m([T(*p) for p in [(212,372),(262,384),(288,424),(282,462),(222,450),(160,456),(106,486),(106,436),(144,392)]]),GD,5,6,36,84,12,brush([T(124,456),T(186,428),T(270,440)],5)))
    if shoulder: g=''.join(o[np:]); o=o[:np]+[f'<g transform="rotate({shoulder} 200 420)">{g}</g>']
    return ''.join(o)
def paw(cx,cy,ang,s,pal=FR,palm=False):
    """one furry mass with five toes; claws grow from under the fur at each toe tip"""
    c,d=math.cos(math.radians(ang)),math.sin(math.radians(ang)); T=lambda x,y:(cx+(x*c-y*d)*s,cy+(x*d+y*c)*s); m=lambda p:closed([T(*q) for q in p]); B=lambda p,w,col=INK:brush([T(*q) for q in p],w*s,col); o=''
    toes=[(46,-60,-20,17),(74,-34,-9,19),(84,-1,0,20),(76,33,9,19),(48,60,20,17)]
    def L(i):
        x0,y0,a,r=toes[i]; e,f=math.cos(math.radians(a)),math.sin(math.radians(a)); return (lambda x,y:T(x0+x*e-y*f,y0+x*f+y*e)),r
    for i in range(5): # claws first, so the toes overlap their roots
        t,r=L(i); w=r*.5; g=lambda *p:'%.1f %.1f'%t(*p)
        o+=P(f'M{g(0,-w)}Q{g(36,-w*1.9)} {g(68,18)}Q{g(34,w*.9)} {g(0,w)}Z','#fbf3e2',stroke=INK,stroke_width=5*s,stroke_linejoin='round')+P(f'M{g(4,w*.1)}Q{g(38,0)} {g(68,18)}Q{g(34,w*.9)} {g(0,w)}Z','#8a7a6c')+P(f'M{g(20,-w*.95)}Q{g(38,-w*.8)} {g(52,3)}Q{g(36,-w*.35)} {g(20,-w*.5)}Z','#ffffff')
    out=[(-78,-44),(-30,-56),(8,-70)]
    for i,(x,y,a,r) in enumerate(toes):
        e,f=math.cos(math.radians(a)),math.sin(math.radians(a)); R=lambda u,v:(x+u*e-v*f,y+u*f+v*e)
        out+=[R(6,-r*.86),R(r*.98,-r*.3),R(r*.98,r*.36),R(6,r*.86)]
        if i<4: n=toes[i+1]; out.append(((x+n[0])/2-13,(y+n[1])/2))
    out+=[(8,70),(-30,58),(-78,46)]
    x=''
    for i in range(4): # clefts between the toes
        p,n=toes[i],toes[i+1]; mx,my=(p[0]+n[0])/2,(p[1]+n[1])/2; x+=B([(mx-10,my),(mx-26,my*.86),(mx-46,my*.72)],7)
    if palm:
        x+=P(m([(-34,-2),(-26,-36),(2,-46),(26,-26),(32,0),(26,26),(2,46),(-26,36)]),'#1b0c0c')+P(m([(-18,-20),(-4,-34),(14,-24),(20,-4),(4,-10)]),'#6b3a34')+P(m([(-52,16),(-46,4),(-36,12),(-38,28),(-48,28)]),'#1b0c0c')
        for i in range(5):
            t,r=L(i); q=[t(u*r,v*r) for u,v in [(-.55,0),(-.3,-.5),(.25,-.52),(.6,0),(.25,.52),(-.3,.5)]]; x+=P(closed(q),'#1b0c0c')+P(closed([t(u*r,v*r) for u,v in [(-.1,-.3),(.22,-.34),(.4,-.06),(.1,-.12)]]),'#6b3a34')
    else:
        for i in range(5): # lit knuckles and short fur strokes
            t,r=L(i); x+=brush([t(-20,-r*.45),t(-6,-r*.62),t(8,-r*.42)],7*s,pal[0])+brush([t(2,r*.1),t(10,r*.16)],3*s)
        x+=''.join(B([(u,v),(u+13,v+3),(u+24,v+1)],4,'#22100e') for u,v in [(-52,-22),(-46,4),(-54,26),(-20,-34),(-14,-8),(-18,18),(-22,38)])
    o+=form(m(out),pal,4,4,22,52,8,x,ink=5)
    # fur overlapping the wrist
    o+=''.join(B([(-88,v),(-68,v+2),(-44+abs(v)*.1,v*1.1)],13,col) for v,col in [(-34,pal[2]),(-16,pal[3]),(4,pal[2]),(22,pal[3]),(36,pal[4])])
    return o
def furry(pts,step,amp,lean,seed,side=1): # closed smooth outline with a tufted edge
    return 'M%.0f %.0f'%pts[0]+tufts(pts+[pts[0]],step,amp,lean,seed,side)+'Z'
def ursa(jaw=0,tilt=0,dy=0):
    o=[];m=closed
    # hump and back
    o.append(form(furry([(420,250),(310,216),(194,264),(88,356),(22,480),(-10,640),(-30,960),(520,960),(600,500)],44,24,.8,3,-1),FR,6,7,110,190,16,''.join(hatch(x,y,a,46,5,13,6,'#22100e',9,s) for x,y,a,s in [(110,330,110,1),(40,470,100,2),(10,620,95,3),(180,280,120,4)])))
    # far arm raised to strike
    o.append(form(furry([(540,440),(600,470),(690,560),(720,640),(690,700),(610,690),(540,620)],34,13,.9,5,-1),FR,6,3,30,64,12,brush([(600,520),(650,590),(660,660)],8)))
    o.append(form(furry([(720,650),(740,560),(738,450),(716,370),(640,366),(616,440),(600,540),(620,650),(670,700)],34,13,.9,6,-1),FR,7,4,36,76,8,brush([(690,420),(700,520),(680,620)],8)+hatch(630,470,84,60,6,-10,5,seed=3)))
    o.append(form('M722 470L744 560L734 606L612 590L606 520L622 456Z',BL,6,3,34,72,6,P('M600 520L750 536L750 552L600 536Z','#ffd100')))
    # torso
    o.append(form(m([(190,420),(180,560),(220,740),(230,960),(600,960),(618,760),(640,600),(618,450),(500,390),(330,380)]),BL,7,5,80,190,14,P('M160 640C300 700 500 700 660 628L660 676C500 750 300 750 160 690Z','#ffd100')+P('M160 640C300 700 420 706 440 704L440 752C300 748 200 716 160 690Z','#a87c08')+brush([(420,470),(436,560),(424,660)],9)+brush([(436,560),(520,590),(610,540)],8)+brush([(424,566),(320,600),(230,560)],8)+brush([(430,760),(436,850),(428,950)],8)+hatch(250,560,70,64,8,-10,5,seed=9)))
    # chest fur
    o.append(form('M330 380'+tufts([(560,410),(520,470),(450,540),(390,480),(320,400)],36,26,-.3,8,1)+'Z',FR,5,3,30,80,10))
    o.append(form('M190 470'+tufts([(610,452),(590,540),(500,590),(400,600),(290,570),(190,470)],40,34,-.2,18,1)+'Z',FR,5,3,60,150,10,hatch(300,500,75,50,8,-14,5,'#22100e',8,2)))
    o.append(f'<g transform="rotate({tilt} 330 330) translate(190 {10+dy}) scale(.465)">{bear(True,jaw)}</g>')
    o.append(paw(684,322,-66,.98,palm=True))
    n0=len(o)
    # near arm: forearm, bracer, paw
    o.append(form(furry([(150,560),(90,640),(110,730),(200,770),(330,760),(380,700),(350,640),(250,640)],36,14,.9,9,1),FR,6,5,26,64,14,hatch(150,700,10,60,5,-10,5,seed=5)))
    o.append(form(m([(196,630),(180,700),(204,772),(320,768),(336,700),(320,636)]),BL,6,4,36,80,8,P('M170 690L350 690L350 712L170 712Z','#ffd100')))
    o.append(paw(410,706,-4,1.04))
    o.append(form(furry([(200,440),(250,520),(262,620),(210,690),(120,690),(50,620),(36,520),(80,440)],38,15,.9,10,-1),FR,6,7,44,100,14,brush([(196,500),(214,580),(180,660)],9)+brush([(100,520),(92,590),(120,660)],8)+hatch(70,560,70,56,6,-10,5,seed=6)))
    # pauldron
    o.append(form(m([(170,334),(262,352),(312,420),(304,486),(220,466),(120,480),(34,524),(26,440),(80,364)]),BL,7,7,54,120,16,brush([(150,352),(118,400),(100,470)],6)))
    o.append(form(m([(304,486),(312,458),(230,430),(120,444),(28,494),(34,524),(120,480),(220,466)]),YL,4,4,40,100,5))
    arm=''.join(o[n0:]); o=o[:n0]+[f'<g transform="translate(34 40) scale(.9)">{arm}</g>']
    return ''.join(o)
def flames(x0,x1,base,h,cols,seed,n=9,lean=30,dens=1):
    """layered tongues, darkest and tallest at the back; each tongue is an S curve with a hooked tip"""
    r=random.Random(seed);o=''
    for li,c in enumerate(cols):
        H=h*(1-.12*li);k=int(n*(1+.3*li)*dens)
        for i in range(k):
            x=x0+(x1-x0)*(i+r.uniform(.1,.9))/k;w=(x1-x0)/k*r.uniform(1.0,1.7);t=H*r.uniform(.45,1.05);s=r.choice((-1,1));l=lean*r.uniform(.4,1.8)
            o+=P(f'M{x-w*.62:.0f} {base}C{x-w*.9:.0f} {base-t*.3:.0f} {x-w*.1+s*w*.5:.0f} {base-t*.42:.0f} {x-w*.12+s*w*.25:.0f} {base-t*.62:.0f}C{x-w*.1+s*w*.1:.0f} {base-t*.78:.0f} {x+l+s*w*.35:.0f} {base-t*.8:.0f} {x+l:.0f} {base-t:.0f}C{x+l+s*w*.75+w*.2:.0f} {base-t*.78:.0f} {x+w*.42+s*w*.1:.0f} {base-t*.66:.0f} {x+w*.36+s*w*.2:.0f} {base-t*.5:.0f}C{x+w*.32:.0f} {base-t*.36:.0f} {x+w*.95:.0f} {base-t*.28:.0f} {x+w*.62:.0f} {base}Z',c)
            if r.random()<.3 and li<3:
                yy=base-t*r.uniform(1.06,1.2);q=w*r.uniform(.12,.22);o+=P(f'M{x+l:.0f} {yy+q*2:.0f}C{x+l-q*1.6:.0f} {yy+q:.0f} {x+l+q*.2:.0f} {yy-q:.0f} {x+l+q*.6:.0f} {yy-q*2.4:.0f}C{x+l+q*1.5:.0f} {yy-q*.4:.0f} {x+l+q*1.6:.0f} {yy+q*1.4:.0f} {x+l:.0f} {yy+q*2:.0f}Z',c)
        o+=P(f'M{x0-40} {base-H*.12:.0f}H{x1+40}V{base+4}H{x0-40}Z',c)
    return o
RF=['#3d050a','#8a0d12','#d8271c','#ff6a1f','#ffc24a']; BF=['#05173a','#0c3f86','#1a7ad8','#4fb9ff','#c9f0ff']
