import json,sys,os
S=sys.argv[1]; out=S+'/canvas/project/'; os.makedirs(out,exist_ok=True)
CLASH,STAND,CT,CB,MAP=['/_blob/'+x for x in ('62d8e829feddffff2c98fb2558d279de','cfee4d780178c92bb66e6a7b537159b2','49127db7b3b9921b0d2241a66a5b84e7','27c21ac48122e1967d04ae82bf28beea','1017c628a1f4e317fabc1a2c7079b006')]
BC="font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif"
def page(name,title,body,css='',logic='return {};',state='',fonts='Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,800'):
    open(out+name+'.dc.html','w').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={fonts}&display=swap">
<style>
body{{margin:0;background:#0b0709}}
a{{color:#fff;text-decoration:none}}a:hover{{color:#ffd100}}
a:focus-visible,button:focus-visible{{outline:3px solid #ffd100;outline-offset:3px}}
{css}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1440,"height":900}}}}'>
class Component extends DCLogic {{
{state}
renderVals() {{ {logic} }}
}}
</script>
</body>
</html>
''')
CRED='Unofficial fan project, not affiliated with UCLA or USC. Map data © OpenStreetMap contributors.'
menu=lambda: f'''<div style="display: flex; gap: 32px; justify-content: center"><a href="#controls" style="color: #ffffff; font-size: 22px; font-weight: 600; padding: 9px 4px">Controls</a><a href="#settings" style="color: #ffffff; font-size: 22px; font-weight: 600; padding: 9px 4px">Settings</a></div>'''
img=lambda u,alt,st: f'<img src="{u}" alt="{alt}" style="{st}">'
# A
def side(href,bg,fg,sub,h,s,clip,al): return f'''<a class="side" href="{href}" style="width: 360px; height: 116px; box-sizing: border-box; padding: 14px 36px; background: {bg}; color: {fg}; clip-path: {clip}; display: flex; flex-direction: column; justify-content: center; text-align: {al}"><span style="font-size: 46px; line-height: 1; font-weight: 800; font-style: italic; white-space: nowrap">{h}</span><span style="font-size: 21px; line-height: 1.3; font-weight: 600; color: {sub}">{s}</span></a>'''
hov='.side{transition:filter .15s}.side:hover{filter:brightness(1.18)}@media (prefers-reduced-motion: reduce){.side{transition:none}}'
page('Main','Welcome: Clash',f'''<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: #0b0709; {BC}; color: #ffffff">
{img(CLASH,'A Trojan in gold armour with a sword and a roaring armoured bear clash between red and blue flames','position: absolute; left: 0; top: 0; width: 1440px; height: 900px')}
<div style="position: absolute; left: 0; top: 636px; width: 1440px; height: 264px; background: #0b0709; clip-path: polygon(0 0, 50% 44px, 100% 0, 100% 100%, 0 100%)"></div>
<div style="position: absolute; left: 0; right: 0; bottom: 60px; padding: 0 36px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px">
{side('DeployTrojans.dc.html','#a80f18','#ffffff','#ffd98a','Join the Trojans','Tear the campus down','polygon(0 0, 100% 0, calc(100% - 32px) 100%, 0 100%)','left')}
<div style="display: flex; flex-direction: column; align-items: center; gap: 6px"><h1 style="margin: 0; font-size: 122px; line-height: .86; font-weight: 800; font-style: italic; text-transform: uppercase; white-space: nowrap; color: #ffffff">Campus Chaos</h1>{menu()}</div>
{side('DeployBruins.dc.html','#1c6db5','#ffffff','#ffffff','Join the Bruins','Hold the line and rebuild','polygon(0 0, 100% 0, 100% 100%, 32px 100%)','right')}
</div>
<p style="position: absolute; left: 0; right: 0; bottom: 16px; margin: 0; text-align: center; font-size: 15px; font-weight: 500; color: #b9b2b4">{CRED}</p>
</div>''',hov)
# B
page('Standoff','Welcome: Stand-off at Royce',f'''<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: #0b0709; {BC}; color: #ffffff">
{img(STAND,'A Trojan with a sword and a bear with raised claws square up while flames rise in front of the towers of Royce Hall','position: absolute; left: 0; top: 0; width: 1440px; height: 900px')}
<h1 style="position: absolute; left: 0; top: 26px; width: 1440px; margin: 0; text-align: center; font-family: Graduate, Rockwell, serif; font-weight: 400; font-size: 90px; line-height: 1; color: #ffffff">CAMPUS CHAOS</h1>
<div style="position: absolute; left: 0; top: 742px; width: 1440px; height: 158px; background: #0b0709; display: grid; grid-template-columns: 540px 360px 540px">
<a class="side" href="DeployTrojans.dc.html" style="background: #990000; color: #ffffff; padding: 0 48px; display: flex; flex-direction: column; justify-content: center"><span style="font-family: Graduate, Rockwell, serif; font-size: 50px; line-height: 1.1">Trojans</span><span style="font-size: 24px; font-weight: 600; color: #ffd98a">Attack with pickaxe, RPG and missile strike</span></a>
<div style="display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 0 20px">{menu()}<p style="margin: 0; text-align: center; font-size: 15px; line-height: 1.3; font-weight: 500; color: #b9b2b4">{CRED}</p></div>
<a class="side" href="DeployBruins.dc.html" style="background: #1c6db5; color: #ffffff; padding: 0 48px; display: flex; flex-direction: column; justify-content: center; text-align: right"><span style="font-family: Graduate, Rockwell, serif; font-size: 50px; line-height: 1.1">Bruins</span><span style="font-size: 24px; font-weight: 600; color: #ffffff">Defend with the wrench and eight builders</span></a>
</div></div>''',hov,fonts='Barlow+Condensed:wght@500;600;700&amp;family=Graduate')
# C
page('CutIn','Welcome: Cut-in',f'''<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: #0b0709; {BC}; color: #ffffff">
<a class="side" href="DeployTrojans.dc.html" style="position: absolute; left: 0; top: 0; width: 1440px; height: 440px; background: #7a0610; color: #ffffff; clip-path: polygon(0 0, 100% 0, 100% 300px, 0 420px)">
{img(CT,'Close-up of a Trojan warrior glaring through a gold helmet','position: absolute; left: 0; top: -80px; width: 1440px; height: 560px')}
<span style="position: absolute; right: 0; top: 48px; padding: 16px 48px 14px 40px; background: #a80f18; display: flex; flex-direction: column; align-items: flex-end"><span style="font-size: 104px; line-height: .9; font-weight: 800; font-style: italic; text-transform: uppercase">Trojans</span><span style="font-size: 30px; font-weight: 600; color: #ffd98a">Attack the campus</span></span></a>
<a class="side" href="DeployBruins.dc.html" style="position: absolute; left: 0; top: 440px; width: 1440px; height: 460px; background: #0a3768; color: #ffffff; clip-path: polygon(0 150px, 100% 30px, 100% 100%, 0 100%)">
{img(CB,'Close-up of a snarling bear with a blue eye','position: absolute; left: 0; top: -20px; width: 1440px; height: 560px')}
<span style="position: absolute; left: 0; bottom: 84px; padding: 16px 44px 14px 48px; background: #1c6db5; display: flex; flex-direction: column"><span style="font-size: 104px; line-height: .9; font-weight: 800; font-style: italic; text-transform: uppercase">Bruins</span><span style="font-size: 30px; font-weight: 600; color: #ffffff">Defend the campus</span></span></a>
<h1 style="position: absolute; left: 0; top: 390px; width: 1440px; margin: 0; text-align: center; transform: rotate(-4.76deg); font-size: 148px; line-height: 120px; font-weight: 800; font-style: italic; text-transform: uppercase; white-space: nowrap; color: #ffffff; letter-spacing: 6px">Campus Chaos</h1>
<div style="position: absolute; right: 0; bottom: 0; width: 1440px; box-sizing: border-box; padding: 6px 48px; background: #0b0709; display: flex; justify-content: space-between; align-items: center"><p style="margin: 0; font-size: 16px; font-weight: 500; color: #b9b2b4">{CRED}</p>{menu()}</div>
</div>''',hov)
# Deploy
b=json.load(open(S+'/art/b.json'))
D=[('boelter','Boelter Hall','Boelter Hall',44,4,2,'r'),('royce','Royce Hall','Royce Hall',62,3,1,'r'),('pauley','Edwin W. Pauley Pavilion','Pauley Pavilion',81,2,0,'l'),('bunche','Bunche Hall','Bunche Hall',90,1,0,'r'),('ackerman','Ackerman Union','Ackerman Union',55,0,2,'r'),('powell','Powell Library','Powell Library',73,0,3,'r')]
def deploy(name,bruin):
    acc,dark,art=('#1c6db5','#0a3768',CB) if bruin else ('#a80f18','#7a0610',CT)
    paths=''.join(f'<path d="{b[k]["d"]}" fill="{"#ff4a3a" if a else "#4aa8ff"}" stroke="{{{{stroke.{i}}}}}" stroke-width="3" stroke-linejoin="round"></path>' for i,k,n,p,a,d,s in D)
    items=[dict(id=i,name=n,pct=p,a=a,d=d,x=b[k]['c'][0],y=b[k]['c'][1],left=s=='l') for i,k,n,p,a,d,s in D]
    logic='''const T=%s, D=%s, sel=this.state.sel;
const pl=(n,w)=>n===0?'No '+w+'s':n+' '+w+(n===1?'':'s');
const it=D.map(o=>({...o,on:o.id===sel,pressed:o.id===sel?'true':'false',attacked:o.a>0,fixing:o.a===0,count:o.a>0?o.a:o.d,pctText:o.pct+'%%',bar:o.pct+'%%',
label:o.name+', '+o.pct+'%% standing, '+(o.a>0?pl(o.a,'Trojan')+' attacking':pl(o.d,'Bruin')+' rebuilding'),
note:o.a>0?pl(o.a,'Trojan')+' attacking, '+pl(o.d,'Bruin').toLowerCase().replace('bruin','Bruin')+' there':pl(o.d,'Bruin')+' rebuilding',
rowBg:o.id===sel?'#ffffff':'#1d171a',rowFg:o.id===sel?'#0b0709':'#ffffff',rowSub:o.id===sel?'#4a4246':'#c9c2c5',
chipBg:o.id===sel?'#ffffff':'#0b0709',chipFg:o.id===sel?'#0b0709':'#ffffff',px:o.x+'px',py:o.y+'px',dir:o.left?'row-reverse':'row',shift:o.left?'translate(calc(-100%% + 22px), -50%%)':'translate(-22px, -50%%)',
pick:()=>this.setState({sel:o.id})}));
const s=it.find(o=>o.on), stroke={}; D.forEach(o=>{stroke[o.id]=o.id===sel?'#ffffff':'#0b0709';});
return {attacked:it.filter(o=>o.attacked),fixing:it.filter(o=>o.fixing),markers:it,stroke,s,cta:T?(s.a>0?'Deploy to defend':'Deploy to rebuild'):'Deploy to attack'};'''%('true' if bruin else 'false',json.dumps(items))
    row=lambda col:f'''<button class="row" aria-pressed="{{{{o.pressed}}}}" onClick="{{{{o.pick}}}}" style="width: 100%; min-height: 54px; border: 0; padding: 5px 16px; background: {{{{o.rowBg}}}}; color: {{{{o.rowFg}}}}; font: inherit; text-align: left; display: flex; align-items: center; gap: 14px; cursor: pointer"><span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 22px; line-height: 1.1; font-weight: 700">{{{{o.name}}}}</span><span style="font-size: 16px; line-height: 1.25; font-weight: 500; color: {{{{o.rowSub}}}}">{{{{o.note}}}}</span></span><span style="font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums">{{{{o.pctText}}}}</span></button>'''
    who='Bruins' if bruin else 'Trojans'
    page(name,f'Deploy as the {who}',f'''<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: #0b0709; {BC}; color: #ffffff; display: grid; grid-template-columns: 1020px 420px">
<div style="position: relative; width: 1020px; height: 900px; overflow: hidden">
{img(MAP,'Aerial map of the UCLA campus with every building outlined','position: absolute; left: 0; top: 0; width: 1020px; height: 900px')}
<svg width="1020" height="900" viewBox="0 0 1020 900" aria-hidden="true" style="position: absolute; left: 0; top: 0">{paths}</svg>
<sc-for list="{{{{markers}}}}" as="o" hint-placeholder-count="6">
<button aria-label="{{{{o.label}}}}" aria-pressed="{{{{o.pressed}}}}" onClick="{{{{o.pick}}}}" style="position: absolute; left: {{{{o.px}}}}; top: {{{{o.py}}}}; transform: {{{{o.shift}}}}; border: 0; padding: 0; background: none; font: inherit; color: #ffffff; display: flex; flex-direction: {{{{o.dir}}}}; align-items: center; gap: 5px; cursor: pointer">
<span style="position: relative; width: 44px; height: 44px; display: grid; place-items: center; font-size: 22px; font-weight: 700">
<sc-if value="{{{{o.attacked}}}}" hint-placeholder-val="{{{{true}}}}"><span class="pulse" style="position: absolute; left: 7px; top: 7px; width: 30px; height: 30px; box-sizing: border-box; border: 3px solid #ff4a3a; transform: rotate(45deg)"></span><span style="position: absolute; left: 7px; top: 7px; width: 30px; height: 30px; box-sizing: border-box; background: #c4141f; border: 2px solid #ffffff; transform: rotate(45deg)"></span></sc-if>
<sc-if value="{{{{o.fixing}}}}" hint-placeholder-val="{{{{false}}}}"><span style="position: absolute; left: 5px; top: 5px; width: 34px; height: 34px; box-sizing: border-box; background: #1c6db5; border: 2px solid #ffffff; border-radius: 50%"></span></sc-if>
<span style="position: relative">{{{{o.count}}}}</span></span>
<span style="background: {{{{o.chipBg}}}}; color: {{{{o.chipFg}}}}; padding: 3px 9px; font-size: 18px; font-weight: 700; white-space: nowrap">{{{{o.name}}}}</span></button>
</sc-for>
<div style="position: absolute; left: 32px; top: 28px; display: flex; flex-direction: column; gap: 2px"><h1 style="margin: 0; font-size: 60px; line-height: .95; font-weight: 800; font-style: italic">{'Where will you defend?' if bruin else 'Where will you strike?'}</h1><p style="margin: 0; font-size: 22px; font-weight: 600; color: #ffffff">4 buildings under attack, 2 being rebuilt</p></div>
<div style="position: absolute; left: 32px; bottom: 26px; display: flex; flex-direction: column; gap: 10px; font-size: 18px; font-weight: 600">
<span style="display: flex; align-items: center; gap: 12px"><span style="width: 15px; height: 15px; margin: 0 3px; background: #c4141f; border: 2px solid #fff; box-sizing: border-box; transform: rotate(45deg)"></span>Trojans attacking</span>
<span style="display: flex; align-items: center; gap: 12px"><span style="width: 21px; height: 21px; background: #1c6db5; border: 2px solid #fff; box-sizing: border-box; border-radius: 50%"></span>Bruins rebuilding</span>
<span style="font-size: 15px; font-weight: 500; color: #c9c2c5">© OpenStreetMap contributors. Aerial: USDA NAIP</span></div>
</div>
<div style="height: 900px; box-sizing: border-box; background: #0b0709; display: flex; flex-direction: column">
<div style="position: relative; height: 142px; flex: none; overflow: hidden; background: {dark}">{img(art,'','position: absolute; left: '+('-90px; top: -46px' if bruin else '-197px; top: -60px')+'; width: 617px; height: 240px')}<span style="position: absolute; {'left: 0' if bruin else 'right: 0'}; bottom: 0; padding: 7px 16px; background: {acc}; font-size: 40px; line-height: 1; font-weight: 800; font-style: italic; text-transform: uppercase">{who}</span></div>
<div style="flex: 1; display: flex; flex-direction: column; gap: 3px">
<h2 style="margin: 0; padding: 12px 16px 5px; font-size: 18px; line-height: 1; font-weight: 700; color: #ff8a7a">Under attack</h2>
<sc-for list="{{{{attacked}}}}" as="o" hint-placeholder-count="4">{row('')}</sc-for>
<h2 style="margin: 0; padding: 12px 16px 5px; font-size: 18px; line-height: 1; font-weight: 700; color: #8cc8ff">Being rebuilt</h2>
<sc-for list="{{{{fixing}}}}" as="o" hint-placeholder-count="2">{row('')}</sc-for>
</div>
<div style="flex: none; padding: 16px 20px 18px; background: #1d171a; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><span style="font-size: 34px; line-height: 1; font-weight: 700">{{{{s.name}}}}</span><span style="font-size: 20px; font-weight: 600; white-space: nowrap">{{{{s.pctText}}}} standing</span></div>
<div style="height: 12px; background: #5a0a10"><div style="height: 12px; width: {{{{s.bar}}}}; background: #ffd100"></div></div>
<button class="side" style="min-height: 78px; border: 0; background: {acc}; color: #ffffff; font: inherit; font-size: 40px; font-weight: 800; font-style: italic; cursor: pointer">{{{{cta}}}}</button>
<a href="Main.dc.html" style="color: #ffffff; font-size: 19px; font-weight: 600; text-align: center; padding: 10px 0">Change sides</a>
</div></div></div>''',hov+'''
.row:hover{filter:brightness(1.25)}
@keyframes pulse{from{transform:rotate(45deg) scale(1);opacity:1}to{transform:rotate(45deg) scale(2.2);opacity:0}}
.pulse{animation:pulse 1.6s ease-out infinite}
@media (prefers-reduced-motion: reduce){.pulse{animation:none}}''',logic,"state = { sel: 'royce' };")
deploy('DeployBruins',True); deploy('DeployTrojans',False)
import datetime
B=lambda x,y,t:{'x':x,'y':y,'w':1440,'h':900,'title':t,'is_interactive':True}
json.dump({'v':3,'createdOnFiles':{'v':1,'at':datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')},'title':'Campus Chaos welcome and deploy mockups','launch':{'view':'canvas'},'pages':[],
 'boards':{'Main.dc.html':B(0,0,'A. Clash'),'Standoff.dc.html':B(1520,0,'B. Stand-off at Royce'),'CutIn.dc.html':B(3040,0,'C. Cut-in'),'DeployBruins.dc.html':B(0,1340,'Deploy: Bruins'),'DeployTrojans.dc.html':B(1520,1340,'Deploy: Trojans')},
 'order':['Main.dc.html','Standoff.dc.html','CutIn.dc.html','DeployBruins.dc.html','DeployTrojans.dc.html'],
 'notes':{'t1':{'x':0,'y':-240,'text':'Welcome screen: pick one','kind':'title1','maxW':2960},'t2':{'x':0,'y':1100,'text':'Deploy screen, one for each side','kind':'title1','maxW':2960}},'designSystems':[]},open(out+'canvas.json','w'),indent=1)
