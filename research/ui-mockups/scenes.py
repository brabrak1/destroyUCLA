from figs import *
def svg(n,b,w,h): open(n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><filter id="rough" x="0" y="0" width="{w}" height="{h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4.5"/></filter><rect width="{w}" height="{h}" fill="#0b0709"/><g filter="url(#rough)"><rect x="-60" y="-60" width="{w+120}" height="{h+120}" fill="#0b0709"/>{b}</g></svg>')
RH=["#5a070d","#a30f16","#e2361c","#ff7a1f","#ffc24a"]; BH=["#08244f","#0f4f9f","#1f86e0","#57bdff","#c9f0ff"]
fl=lambda g,x,y,s:f'<g transform="translate({x} {y}) scale({-s} {s})">{g}</g>'
pt=lambda g,x,y,s:f'<g transform="translate({x} {y}) scale({s})">{g}</g>'
svg('n-clash',flames(-60,715,900,1080,RH,3,9,50)+flames(735,1500,900,1080,BH,12,9,-50)+trojan()+fl(ursa(),1480,0,1)+flames(560,712,930,330,RF[2:],21,4,20)+flames(728,860,930,330,BF[2:],22,4,-20),1440,900)
def royce(col,win):
    o=P('M430 700V470H560V700ZM880 700V470H1010V700Z',col)+P('M300 700V520H1140V700Z',col)
    for x in (560,790): o+=P(f'M{x} 700V210H{x+90}V700ZM{x-8} 210H{x+98}V196H{x-8}ZM{x} 196L{x+8} 178H{x+82}L{x+90} 196Z',col)+''.join(P(f'M{x+14+k*23} 268V238a8 8 0 0 1 16 0V268Z',win) for k in range(3))+''.join(P(f'M{x+40} {y}V{y-22}a5 5 0 0 1 10 0V{y}Z',win) for y in (350,420,490))
    return o+P('M650 700V392L720 340L790 392V700Z',col)+''.join(P(f'M{662+k*41} 500V440a17 17 0 0 1 34 0V500Z',win) for k in range(3))
b='<circle cx="720" cy="400" r="292" fill="#8a0d12"/><path d="M720 108A292 292 0 0 1 720 692Z" fill="#0c3f86"/><circle cx="726" cy="396" r="252" fill="#fff1cf"/>'
b=flames(-60,640,760,820,RF,31,8,50)+flames(800,1500,760,820,BF,32,8,-50)+b+pt(royce('#0b0709','#ff8a1f'),0,-20,1)+flames(400,716,760,300,RF[1:],33,7,25)+flames(724,1040,760,300,BF[1:],34,7,-25)
b+=pt(trojan(),-70,96,.82)+fl(ursa(),1530,96,.82)
svg('n-standoff',b,1440,900)
svg('n-cut-trojan',flames(-60,1500,600,760,RF,41,13,60)+pt(warrior(True),-70,-330,1.5),1440,560)
svg('n-cut-bear',flames(-60,1500,600,700,BF,42,13,-60)+fl(bear(True),1800,-190,1.35),1440,560)
