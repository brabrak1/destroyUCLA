import json,sys,datetime
S=sys.argv[1]; src=open(S+'/canvas/gen.py').read(); exec(src.split('# A\n')[0]); b=json.load(open(S+'/art/b.json'))
exec("D="+src.split("\nD=")[1].split("\n")[0])
CLASH,STAND='/_blob/62d8e829feddffff2c98fb2558d279de','/_blob/cfee4d780178c92bb66e6a7b537159b2'
FR=dict(tv='8df9b993d3d01a0ec122e0f8d9ca7dec',bv='fa9bafe8d3102bd746b9eca1c04633a8',te='818a6a1b817c797223b9d98033939653',be='29311e038fbc056a84169c91d275f488',ts='401b17daaf3ed5146470145cd57db8a4',bs='c16a8237e27d53c121019d1dc3193c6d')
FR={k:'/_blob/'+v for k,v in FR.items()}
FULL='position: absolute; left: 0; top: 0; width: 1440px; height: 900px'
LINK='border: 0; background: none; color: #ffffff; font: inherit; font-size: 22px; font-weight: 600; padding: 10px 4px; cursor: pointer; text-align: left'
def begin(st): return f'<button class="press" onClick="{{{{toChoose}}}}" style="border: 0; background: #ffd100; color: #0b0709; font: inherit; font-weight: 800; font-style: italic; cursor: pointer; {st}">Begin</button>'
CTRL=f'<button class="press" onClick="{{{{openHelp}}}}" style="{LINK}">Controls and settings</button>'
titleA=f'''{img(CLASH,'A Trojan in gold armour and a roaring armoured bear clash between red and blue flames',FULL)}
<div style="position: absolute; left: 0; top: 636px; width: 1440px; height: 264px; background: #0b0709; clip-path: polygon(0 0, 50% 44px, 100% 0, 100% 100%, 0 100%)"></div>
<div style="position: absolute; left: 48px; right: 48px; bottom: 62px; display: flex; justify-content: space-between; align-items: center">
<h1 style="margin: 0; font-size: 158px; line-height: .84; font-weight: 800; font-style: italic; text-transform: uppercase; white-space: nowrap">Destroy UCLA</h1>
{begin('width: 380px; height: 116px; font-size: 76px; line-height: 1')}</div>
<div style="position: absolute; left: 48px; right: 48px; bottom: 6px; display: flex; justify-content: space-between; align-items: center"><p style="margin: 0; font-size: 16px; font-weight: 500; color: #b9b2b4">{CRED}</p>{CTRL}</div>'''
titleB=f'''<video ref="{{{{idle}}}}" src="/_blob/b8a5bbd7761475ed9277ada32327ab95" poster="/_blob/0829b456bd01970dedc70671991f740e" preload="auto" loop muted playsinline aria-label="A Trojan and a bear face off at Royce Hall. The bear claws the word Destroy into Defend, and the Trojan cuts it back." style="position: absolute; left: 0; top: 0; width: 1440px; height: 750px; object-fit: cover"></video>
<h1 style="position: absolute; left: 0; top: 0; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap">Destroy UCLA</h1>
<div style="position: absolute; left: 0; top: 742px; width: 1440px; height: 158px; box-sizing: border-box; padding: 0 48px; background: #0b0709; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: center">
<p style="margin: 0; max-width: 340px; font-size: 16px; line-height: 1.35; font-weight: 500; color: #b9b2b4">{CRED}</p>
{begin('justify-self: center; width: 380px; height: 104px; font-size: 70px; line-height: 1')}<span style="justify-self: end">{CTRL}</span></div>'''
choose=f'''<button class="side" aria-label="Trojans: attack the campus" onClick="{{{{pickTrojans}}}}" style="position: absolute; left: 0; top: 0; width: 1440px; height: 440px; border: 0; padding: 0; background: #7a0610; color: #ffffff; font: inherit; cursor: pointer; clip-path: polygon(0 0, 100% 0, 100% 300px, 0 420px)">
{img(CT,'','position: absolute; left: 0; top: -80px; width: 1440px; height: 560px')}
<span style="position: absolute; right: 0; top: 48px; padding: 16px 48px 14px 40px; background: #a80f18; display: flex; flex-direction: column; align-items: flex-end"><span style="font-size: 104px; line-height: .9; font-weight: 800; font-style: italic; text-transform: uppercase">Trojans</span><span style="font-size: 30px; font-weight: 600; color: #ffd98a">Attack the campus</span></span></button>
<button class="side" aria-label="Bruins: defend the campus" onClick="{{{{pickBruins}}}}" style="position: absolute; left: 0; top: 440px; width: 1440px; height: 460px; border: 0; padding: 0; background: #0a3768; color: #ffffff; font: inherit; cursor: pointer; clip-path: polygon(0 150px, 100% 30px, 100% 100%, 0 100%)">
{img(CB,'','position: absolute; left: 0; top: -20px; width: 1440px; height: 560px')}
<span style="position: absolute; left: 0; bottom: 84px; padding: 16px 44px 14px 48px; background: #1c6db5; display: flex; flex-direction: column; align-items: flex-start"><span style="font-size: 104px; line-height: .9; font-weight: 800; font-style: italic; text-transform: uppercase">Bruins</span><span style="font-size: 30px; font-weight: 600">Defend the campus</span></span></button>
<h1 style="position: absolute; left: 0; top: 390px; width: 1440px; margin: 0; text-align: center; transform: rotate(-4.76deg); font-size: 126px; line-height: 120px; font-weight: 800; font-style: italic; text-transform: uppercase; white-space: nowrap; pointer-events: none">Choose your side</h1>
<div style="position: absolute; left: 0; bottom: 0; width: 1440px; box-sizing: border-box; padding: 4px 48px; background: #0b0709; display: flex; justify-content: space-between; align-items: center"><button class="press" onClick="{{{{toTitle}}}}" style="{LINK}">Back</button>{CTRL}</div>'''
paths=''.join(f'<path d="{b[k]["d"]}" fill="{"#ff4a3a" if a else "#4aa8ff"}" stroke="{{{{stroke.{i}}}}}" stroke-width="3" stroke-linejoin="round"></path>' for i,k,n,p,a,d,s in D)
row='''<button class="row" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}" style="width: 100%; min-height: 54px; border: 0; padding: 5px 16px; background: {{o.rowBg}}; color: {{o.rowFg}}; font: inherit; text-align: left; display: flex; align-items: center; gap: 14px; cursor: pointer"><span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 22px; line-height: 1.1; font-weight: 700">{{o.name}}</span><span style="font-size: 16px; line-height: 1.25; font-weight: 500; color: {{o.rowSub}}">{{o.note}}</span></span><span style="font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums">{{o.pctText}}</span></button>'''
deploy=f'''<div style="{FULL}; background: #0b0709; display: grid; grid-template-columns: 1020px 420px">
<div style="position: relative; width: 1020px; height: 900px; overflow: hidden">
{img(MAP,'Aerial map of the UCLA campus with every building outlined','position: absolute; left: 0; top: 0; width: 1020px; height: 900px')}
<svg width="1020" height="900" viewBox="0 0 1020 900" aria-hidden="true" style="position: absolute; left: 0; top: 0">{paths}</svg>
<sc-for list="{{{{markers}}}}" as="o" hint-placeholder-count="6">
<button aria-label="{{{{o.label}}}}" aria-pressed="{{{{o.pressed}}}}" onClick="{{{{o.pick}}}}" style="position: absolute; left: {{{{o.px}}}}; top: {{{{o.py}}}}; transform: {{{{o.shift}}}}; border: 0; padding: 0; background: none; font: inherit; color: #ffffff; display: flex; flex-direction: {{{{o.dir}}}}; align-items: center; gap: 5px; cursor: pointer">
<span style="position: relative; width: 44px; height: 44px; display: grid; place-items: center; font-size: 22px; font-weight: 700"><span class="{{{{o.pulse}}}}" style="position: absolute; left: 7px; top: 7px; width: 30px; height: 30px; box-sizing: border-box; border: 3px solid {{{{o.tone}}}}; transform: rotate(45deg)"></span><span style="position: absolute; left: 7px; top: 7px; width: 30px; height: 30px; box-sizing: border-box; background: {{{{o.tone}}}}; border: 2px solid #ffffff; border-radius: {{{{o.round}}}}; transform: rotate(45deg)"></span><span style="position: relative">{{{{o.count}}}}</span></span>
<span style="background: {{{{o.chipBg}}}}; color: {{{{o.chipFg}}}}; padding: 3px 9px; font-size: 18px; font-weight: 700; white-space: nowrap">{{{{o.name}}}}</span></button>
</sc-for>
<div style="position: absolute; left: 32px; top: 28px; display: flex; flex-direction: column; gap: 2px"><h1 style="margin: 0; font-size: 60px; line-height: .95; font-weight: 800; font-style: italic">{{{{heading}}}}</h1><p style="margin: 0; font-size: 22px; font-weight: 600">4 buildings under attack, 2 being rebuilt</p></div>
<div style="position: absolute; left: 32px; bottom: 26px; display: flex; flex-direction: column; gap: 10px; font-size: 18px; font-weight: 600">
<span style="display: flex; align-items: center; gap: 12px"><span style="width: 15px; height: 15px; margin: 0 3px; background: #c4141f; border: 2px solid #ffffff; box-sizing: border-box; transform: rotate(45deg)"></span>Trojans attacking</span>
<span style="display: flex; align-items: center; gap: 12px"><span style="width: 21px; height: 21px; background: #1c6db5; border: 2px solid #ffffff; box-sizing: border-box; border-radius: 50%"></span>Bruins rebuilding</span>
<span style="font-size: 15px; font-weight: 500; color: #c9c2c5">© OpenStreetMap contributors. Aerial: USDA NAIP</span></div></div>
<div style="height: 900px; box-sizing: border-box; background: #0b0709; display: flex; flex-direction: column">
<div style="position: relative; height: 142px; flex: none; overflow: hidden"><sc-if value="{{{{isBruin}}}}" hint-placeholder-val="{{{{true}}}}">{img(CB,'','position: absolute; left: -90px; top: -46px; width: 617px; height: 240px')}<span style="position: absolute; left: 0; bottom: 0; padding: 7px 16px; background: #1c6db5; font-size: 40px; line-height: 1; font-weight: 800; font-style: italic; text-transform: uppercase">Bruins</span></sc-if><sc-if value="{{{{isTrojan}}}}" hint-placeholder-val="{{{{false}}}}">{img(CT,'','position: absolute; left: -197px; top: -60px; width: 617px; height: 240px')}<span style="position: absolute; right: 0; bottom: 0; padding: 7px 16px; background: #a80f18; font-size: 40px; line-height: 1; font-weight: 800; font-style: italic; text-transform: uppercase">Trojans</span></sc-if></div>
<div style="flex: 1; display: flex; flex-direction: column; gap: 3px">
<h2 style="margin: 0; padding: 12px 16px 5px; font-size: 18px; line-height: 1; font-weight: 700; color: #ff8a7a">Under attack</h2>
<sc-for list="{{{{attacked}}}}" as="o" hint-placeholder-count="4">{row}</sc-for>
<h2 style="margin: 0; padding: 12px 16px 5px; font-size: 18px; line-height: 1; font-weight: 700; color: #8cc8ff">Being rebuilt</h2>
<sc-for list="{{{{fixing}}}}" as="o" hint-placeholder-count="2">{row}</sc-for></div>
<div style="flex: none; padding: 16px 20px 14px; background: #1d171a; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><span style="font-size: 34px; line-height: 1; font-weight: 700">{{{{s.name}}}}</span><span style="font-size: 20px; font-weight: 600; white-space: nowrap">{{{{s.pctText}}}} standing</span></div>
<div style="height: 12px; background: #5a0a10"><div style="height: 12px; width: {{{{s.bar}}}}; background: #ffd100"></div></div>
<button class="side" aria-live="polite" onClick="{{{{drop}}}}" style="min-height: 78px; border: 0; background: {{{{accent}}}}; color: #ffffff; font: inherit; font-size: {{{{ctaSize}}}}; font-weight: 800; font-style: italic; cursor: pointer">{{{{cta}}}}</button>
<button class="press" onClick="{{{{toChoose}}}}" style="{LINK.replace('text-align: left','text-align: center')}">Change sides</button></div></div></div>'''
helpd=f'''<div style="{FULL}; background: rgba(11,7,9,.86); display: grid; place-items: center"><div role="dialog" aria-label="Controls and settings" style="width: 860px; box-sizing: border-box; padding: 40px 48px 36px; background: #1d171a; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 56px">
<div><h2 style="margin: 0 0 14px; font-size: 44px; line-height: 1; font-weight: 800; font-style: italic">Controls</h2><dl style="margin: 0; display: grid; grid-template-columns: 110px 1fr; gap: 8px 14px; font-size: 21px; line-height: 1.25; font-weight: 500">{''.join(f'<dt style="font-weight: 700; color: #ffd100">{k}</dt><dd style="margin: 0">{v}</dd>' for k,v in [('W A S D','Move'),('Shift','Run'),('Space','Jump'),('Mouse','Aim, hold to use a tool'),('1 2 3','Choose a tool'),('F','Kick a rival'),('M','Deploy map'),('Esc','Pause')])}</dl></div>
<div><h2 style="margin: 0 0 14px; font-size: 44px; line-height: 1; font-weight: 800; font-style: italic">Settings</h2><div style="display: flex; flex-direction: column; gap: 20px; font-size: 21px; font-weight: 600">
<label style="display: flex; flex-direction: column; gap: 8px">Mouse speed<input type="range" min="1" max="10" value="5" style="width: 100%; height: 28px; accent-color: #ffd100"></label>
<label style="display: flex; flex-direction: column; gap: 8px">Field of view<input type="range" min="50" max="90" value="62" style="width: 100%; height: 28px; accent-color: #ffd100"></label>
<label style="display: flex; align-items: center; gap: 12px; min-height: 44px"><input type="checkbox" checked="{{{{true}}}}" style="width: 24px; height: 24px; accent-color: #ffd100">Show building names</label></div></div>
<button class="press" onClick="{{{{closeHelp}}}}" style="grid-column: 1 / -1; justify-self: start; min-width: 180px; height: 60px; border: 0; background: #ffd100; color: #0b0709; font: inherit; font-size: 30px; font-weight: 800; font-style: italic; cursor: pointer">Done</button></div></div>'''
helpd=helpd.replace(' checked="{{true}}"',' checked')
half=lambda c,cl,mv: f'<div class="{c}" style="{FULL}; clip-path: polygon({cl}); transform: translate({mv})">{img(FR["te"],"",FULL)}</div>'
fx=f'''<div aria-hidden="true" style="{FULL}; overflow: hidden; background: #0b0709; visibility: {{{{fxVis}}}}; pointer-events: none"><video ref="{{{{filmT}}}}" src="{FR['tv']}" poster="{FR['ts']}" preload="{{{{preload}}}}" muted playsinline onEnded="{{{{filmEnd}}}}" style="{FULL}; object-fit: cover; opacity: {{{{filmTOn}}}}"></video><video ref="{{{{filmB}}}}" src="{FR['bv']}" poster="{FR['bs']}" preload="{{{{preload}}}}" muted playsinline onEnded="{{{{filmEnd}}}}" style="{FULL}; object-fit: cover; opacity: {{{{filmBOn}}}}"></video></div>
<sc-if value="{{{{still}}}}" hint-placeholder-val="{{{{false}}}}"><img src="{{{{stillSrc}}}}" alt="" style="{FULL}"></sc-if>
<sc-if value="{{{{split}}}}" hint-placeholder-val="{{{{false}}}}">{half('cutA','0 0, 64% 0, 36% 100%, 0 100%','-1100px, 420px')}{half('cutB','64% 0, 100% 0, 100% 100%, 36% 100%','1100px, -420px')}</sc-if>
<sc-if value="{{{{zoom}}}}" hint-placeholder-val="{{{{false}}}}"><div class="clear" style="{FULL}; overflow: hidden; background: #2a0208; opacity: 0; pointer-events: none"><img class="zoom" src="{FR['be']}" alt="" style="{FULL}; transform-origin: 720px 560px; transform: scale(34)"></div></sc-if>
<sc-if value="{{{{playing}}}}" hint-placeholder-val="{{{{false}}}}"><button class="press" onClick="{{{{skip}}}}" style="position: absolute; right: 32px; bottom: 28px; min-height: 48px; padding: 0 22px; border: 0; background: #0b0709; color: #ffffff; font: inherit; font-size: 22px; font-weight: 700; cursor: pointer">Skip</button></sc-if>'''
CSS='''.side,.press{transition:filter .15s}.side:hover,.press:hover{filter:brightness(1.16)}.row:hover{filter:brightness(1.25)}
@keyframes pulse{from{transform:rotate(45deg) scale(1);opacity:1}to{transform:rotate(45deg) scale(2.2);opacity:0}}
.pulse{animation:pulse 1.6s ease-out infinite}
@keyframes away{from{transform:translate(0,0)}}
.cutA,.cutB{animation:away 1s cubic-bezier(.6,0,.75,.6)}
@keyframes swallow{from{transform:scale(1)}}
.zoom{animation:swallow .95s cubic-bezier(.6,0,.95,.5) both}
@keyframes clear{0%,68%{opacity:1}100%{opacity:0}}
.clear{animation:clear 1.4s ease-in-out}
@media (prefers-reduced-motion: reduce){.pulse,.cutA,.cutB,.zoom,.clear{animation:none}.side,.press{transition:none}}'''
items=[dict(id=i,name=n,pct=p,a=a,d=d,x=b[k]['c'][0],y=b[k]['c'][1],left=s=='l') for i,k,n,p,a,d,s in D]
def state(start,team): return '''state = { screen: '%s', team: '%s', phase: '', sel: 'royce', help: false, dropping: false };
SRC = %s;
idle = (el) => { if (!el) return; el.muted = true; if (!this.calm()) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } };
filmT = (el) => { this.vT = el; if (el) el.muted = true; };
filmB = (el) => { this.vB = el; if (el) el.muted = true; };
componentWillUnmount() { clearTimeout(this.timer); }
calm() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
later(fn, ms) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }
go(screen) { clearTimeout(this.timer); [this.vT, this.vB].forEach((v) => v && v.pause()); this.setState({ screen, phase: '', dropping: false }); }
start(team) {
  if (this.calm()) { this.setState({ screen: 'fx', team, phase: 'still' }); this.later(() => this.go('deploy'), 1200); return; }
  const v = team === 'trojans' ? this.vT : this.vB;
  this.setState({ screen: 'fx', team, phase: 'film' });
  if (!v) { this.go('deploy'); return; }
  v.currentTime = 0;
  const p = v.play();
  if (p && p.catch) p.catch(() => { if (this.state.phase === 'film') this.reveal(); });
  this.later(() => this.reveal(), 15000);
}
reveal() {
  if (this.state.phase !== 'film') return;
  const tr = this.state.team === 'trojans';
  this.setState({ phase: tr ? 'split' : 'zoom' });
  this.later(() => this.go('deploy'), tr ? 980 : 1400);
}'''%(start,team,json.dumps(FR))
LOGIC='''const st = this.state, D = %s, T = st.team === 'bruins', sel = st.sel, fxOn = st.screen === 'fx';
const pl = (n, w) => (n === 0 ? 'no ' + w + 's' : n + ' ' + w + (n === 1 ? '' : 's'));
const it = D.map((o) => { const on = o.id === sel, atk = o.a > 0, note = atk ? pl(o.a, 'Trojan') + ' attacking, ' + pl(o.d, 'Bruin') + ' there' : pl(o.d, 'Bruin') + ' rebuilding';
  return { ...o, on, atk, note, pressed: on ? 'true' : 'false', count: atk ? o.a : o.d, pctText: o.pct + '%%', bar: o.pct + '%%', label: o.name + ', ' + o.pct + '%% standing, ' + note, pulse: atk ? 'pulse' : 'still', tone: atk ? '#c4141f' : '#1c6db5', round: atk ? '0' : '50%%',
    rowBg: on ? '#ffffff' : '#1d171a', rowFg: on ? '#0b0709' : '#ffffff', rowSub: on ? '#4a4246' : '#c9c2c5', chipBg: on ? '#ffffff' : '#0b0709', chipFg: on ? '#0b0709' : '#ffffff', px: o.x + 'px', py: o.y + 'px', dir: o.left ? 'row-reverse' : 'row', shift: o.left ? 'translate(calc(-100%% + 22px), -50%%)' : 'translate(-22px, -50%%)', pick: () => this.setState({ sel: o.id, dropping: false }) }; });
const s = it.find((o) => o.on), stroke = {}; D.forEach((o) => { stroke[o.id] = o.id === sel ? '#ffffff' : '#0b0709'; });
return { onTitle: st.screen === 'title', onChoose: st.screen === 'choose', onDeploy: st.screen === 'deploy' || st.phase === 'split' || st.phase === 'zoom', helpOpen: st.help, openHelp: () => this.setState({ help: true }), closeHelp: () => this.setState({ help: false }),
  toTitle: () => this.go('title'), toChoose: () => this.go('choose'), pickTrojans: () => this.start('trojans'), pickBruins: () => this.start('bruins'), skip: () => this.go('deploy'),
  playing: fxOn && st.phase === 'film', still: st.phase === 'still', stillSrc: T ? this.SRC.be : this.SRC.te, split: st.phase === 'split', zoom: st.phase === 'zoom', fxVis: fxOn && st.phase === 'film' ? 'visible' : 'hidden', idle: this.idle, filmT: this.filmT, filmB: this.filmB, filmTOn: T ? 0 : 1, filmBOn: T ? 1 : 0, filmEnd: () => this.reveal(), preload: st.screen === 'title' ? 'metadata' : 'auto',
  isBruin: T, isTrojan: !T, heading: T ? 'Where will you defend?' : 'Where will you strike?', accent: T ? '#1c6db5' : '#a80f18', markers: it, attacked: it.filter((o) => o.atk), fixing: it.filter((o) => !o.atk), stroke, s,
  drop: () => { this.setState({ dropping: true }); this.later(() => this.setState({ dropping: false }), 2200); }, ctaSize: st.dropping ? '30px' : '40px', cta: st.dropping ? 'Dropping in at ' + s.name : T ? (s.a > 0 ? 'Deploy to defend' : 'Deploy to rebuild') : 'Deploy to attack' };'''%json.dumps(items)
def flow(name,title,start,team,art):
    body=f'''<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: #0b0709; {BC}; color: #ffffff">
<sc-if value="{{{{onTitle}}}}" hint-placeholder-val="{{{{{'true' if start=='title' else 'false'}}}}}">{art}</sc-if>
<sc-if value="{{{{onChoose}}}}" hint-placeholder-val="{{{{{'true' if start=='choose' else 'false'}}}}}">{choose}</sc-if>
<sc-if value="{{{{onDeploy}}}}" hint-placeholder-val="{{{{{'true' if start=='deploy' else 'false'}}}}}">{deploy}</sc-if>
{fx}
<sc-if value="{{{{helpOpen}}}}" hint-placeholder-val="{{{{false}}}}">{helpd}</sc-if>
</div>'''
    page(name,title,body,CSS,LOGIC,state(start,team),'Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,800&family=Graduate')
flow('Main','Destroy UCLA: title','title','trojans',titleB); flow('Standoff','Destroy UCLA: title, unused option A','title','trojans',titleA); flow('CutIn','Destroy UCLA: choose your side','choose','trojans',titleB)
flow('DeployBruins','Destroy UCLA: deploy as the Bruins','deploy','bruins',titleB); flow('DeployTrojans','Destroy UCLA: deploy as the Trojans','deploy','trojans',titleB)
B=lambda x,y,t:{'x':x,'y':y,'w':1440,'h':900,'title':t,'is_interactive':True}
json.dump({'boards':{'Main.dc.html':B(0,0,'1. Title'),'Standoff.dc.html':B(1520,0,'Title, option A (not used)'),'CutIn.dc.html':B(3040,0,'2. Choose your side'),'DeployBruins.dc.html':B(0,1340,'3. Deploy as the Bruins'),'DeployTrojans.dc.html':B(1520,1340,'3. Deploy as the Trojans')},'notes':{'t1':{'x':0,'y':-240,'text':'Press Play on the title to run the whole flow','kind':'title1','maxW':4480},'t2':{'x':0,'y':1100,'text':'Deploy screen, one for each side','kind':'title1','maxW':2960}}},open(S+'/canvas/patch.json','w'))
