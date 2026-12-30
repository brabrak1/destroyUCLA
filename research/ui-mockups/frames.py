import re; src=open('scenes2.py').read().split("svg('n-clash'")[0]; exec(src)
def out(n,b,seed): 
    svg(n,b,1440,900); t=open(n+'.svg').read().replace('seed="4"',f'seed="{seed}"'); open(n+'.svg','w').write(t)
T=lambda g,x=330,y=70,s=1.12:pt(g,x,y,s)
bg=lambda c,k,l:flames(-80,1520,920,1000,c,k,14,l)
def slashes(n,seed,cols,cx=720,cy=420):
    r=random.Random(seed);o=''
    for _ in range(n):
        a=r.uniform(0,6.283);q=r.uniform(420,640);w=r.uniform(.004,.016);o+=P(f'M{cx+math.cos(a)*q:.0f} {cy+math.sin(a)*q*.7:.0f}L{cx+math.cos(a-w)*1500:.0f} {cy+math.sin(a-w)*1500:.0f}L{cx+math.cos(a+w)*1500:.0f} {cy+math.sin(a+w)*1500:.0f}Z',r.choice(cols))
    return o
arc1=P('M40 -10C420 -150 930 -30 1010 470C860 210 520 40 40 -10Z','#ff7a1f')+P('M150 4C480 -110 880 0 990 440C840 200 540 60 150 4Z','#fff')
arc2=P('M250 -70C920 -120 1200 420 800 1010C960 540 800 120 250 -70Z','#ff7a1f')+P('M380 -46C930 -50 1130 420 800 960C930 520 790 160 380 -46Z','#fff')
out('t0',bg(RH,51,40)+T(trojan()),4)
out('t1',bg(RH,52,-40)+T(trojan(elbow=(62,330),hand=(120,176),deg=-142,shoulder=38)),9)
out('t2',bg(RH,53,70)+slashes(40,1,['#fff','#ffc24a'])+T(trojan(elbow=(262,392),hand=(470,392),deg=-18,shoulder=-12,trail=arc1)),14)
out('t3',P('M-80 -80H1520V980H-80Z','#fff6e0')+P('M1130 -60L1210 -60L420 960L250 960Z','#c4141f')+P('M1180 -60L1196 -60L330 960L300 960Z','#0a0508')+slashes(50,2,['#0a0508'],720,450),5)
out('t4',bg(RH,54,60)+slashes(30,3,['#ffc24a','#ff7a1f'])+T(trojan(elbow=(250,520),hand=(440,640),deg=32,shoulder=-16,trail=arc2)),21)
def roar(seed,k):
    r=random.Random(seed);o=''
    for i in range(6):
        R=215+i*92+k*46;a0=152+r.uniform(-5,5);n=9;st=(58+i*2)/(n-1)
        pts=[(655+math.cos(math.radians(a0+j*st))*R*1.12+r.uniform(-5,5),392+math.sin(math.radians(a0+j*st))*R+r.uniform(-5,5)) for j in range(n)]
        o+=brush(pts,26-i*2,'#ffffff' if (i+k)%2 else '#57bdff',i,.5)
    return o
U=lambda g,x=1270,y=80,s=1.12:fl(g,x,y,s)
out('b0',bg(BH,61,-40)+U(ursa(-21,7,6)),4)
out('b1',bg(BH,62,40)+U(ursa(-16,-13,-6)),9)
out('b2',bg(BH,63,-80)+slashes(36,4,['#fff','#57bdff'])+U(ursa(9,-5,0))+roar(1,0),14)
out('b3',bg(BH,64,80)+slashes(36,5,['#fff','#57bdff'])+U(ursa(14,-8,-3),1262,72,1.15)+roar(2,1),21)
