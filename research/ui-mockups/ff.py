exec(open('frames.py').read().split("out('t0'")[0]); from front import *
C=lambda g,x,y,s=1:pt(g,x,y,s)
def rings(k,cx,cy):
    r=random.Random(k);o=''
    for i in range(4):
        R=430+i*150+k*60
        for a0 in range(0,360,60):
            a0+=r.uniform(0,30);o+=brush([(cx+math.cos(math.radians(a0+j*6))*R*1.15,cy+math.sin(math.radians(a0+j*6))*R) for j in range(7)],24,'#fff' if (i+k)%2 else '#57bdff',i,.5)
    return o
lowarm=lambda s,h=(230,540):shoulder(0,0,.001)
def left(o=''): return o
# Trojan: far arm hangs to the hip, sword arm changes per frame (viewer's right)
hang=arm((-196,250),(-236,420),(-190,560))
def TF(yaw,elbow,hand,deg,L,w0,w1,hs,front='',sr=0,sway=0,flip=1):
    k=math.cos(math.radians(yaw))
    return trojan_front(yaw,sway)+f'<g transform="scale({k:.2f} 1)">{hang}{shoulder(-196,226,1.05)}</g>'+(front if front and front[0]=='#' else '')+helm(yaw)+arm((196*k,250),elbow,hand)+shoulder(196*k,226,1.05,sr,-1)+sword(*hand,deg,L,w0,w1,hs)+grip(*hand,deg,hs,flip)
out('f1',bg(RH,71,60)+slashes(26,7,['#ffc24a','#ff7a1f'])+C(TF(38,(250,420),(170,560),-24,560,20,20,1.05,sway=70),690,400,1.0),9)
out('f2',bg(RH,72,-30)+C(TF(0,(330,150),(250,-60),-128,620,20,18,1.1,sr=-40),720,400,1.02),14)
sw1=P('M1500 -80C1180 20 700 330 250 960L560 960C820 560 1180 220 1520 90Z','#ff7a1f')+P('M1500 -40C1160 60 720 370 320 960L500 960C780 540 1150 180 1520 50Z','#fff')
out('f3',bg(RH,73,70)+slashes(60,8,['#fff','#ffc24a'])+sw1+C(TF(0,(330,330),(170,250),138,760,26,74,1.6,sr=-10),720,390,1.04),21)
sw2=P('M1520 -60C1000 40 500 420 120 1000L330 1000C640 540 1060 190 1520 60Z','#ff7a1f')+P('M1520 -20C1000 80 560 440 200 1000L290 1000C600 520 1040 150 1520 24Z','#fff')
out('f4',bg(RH,74,50)+slashes(40,9,['#ffc24a','#ff7a1f'])+sw2+C(TF(0,(290,400),(110,400),160,640,26,56,1.45,sr=8),720,390,1.04),5)
out('g1',bg(BH,81,-60)+slashes(26,10,['#57bdff','#1f86e0'])+C(bear_front(-36,.12),750,330,1.02),9)
out('g2',bg(BH,82,40)+C(bear_front(0,.18,.98,26),720,330,1.05),14)
out('g3',bg(BH,83,-80)+slashes(60,11,['#fff','#57bdff'])+rings(0,720,430)+C(bear_front(0,1,1.42,-10,'up'),720,330,1.0),21)
out('g4',bg(BH,84,80)+slashes(60,12,['#fff','#57bdff'])+rings(1,720,430)+C(bear_front(0,1.1,1.52,-14,'up'),720,336,1.02),5)
