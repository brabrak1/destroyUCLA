// Draws research/progress-map.html: every building on the map, coloured by how far its upgrade is. Run again (npm run map) after the queue changes.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { loadWorld } from './world.mjs';
import { LANDMARKS } from '../src/build/campus.js';
const root = new URL('../', import.meta.url), queue = JSON.parse(readFileSync(new URL('buildings-queue.json', root))), { data, registry } = await loadWorld();
const STEP = { researching: 'Being researched', building: 'Being built', review: 'In review', 'needs-human': 'Waiting for your decision' };
const list = queue.map((e) => {
  const s = registry.byId.get(e.id), noted = existsSync(new URL(`research/${e.slug}.md`, root)), hand = e.id in LANDMARKS || !e.area;
  const state = e.status === 'approved' ? 'done' : e.status in STEP ? 'active' : hand ? 'hand' : 'plain';
  const step = state === 'done' ? 'Approved' : state === 'active' ? (e.status === 'researching' && noted ? 'Researched, waiting for its Builder' : STEP[e.status]) : state === 'hand' ? 'First hand-made version, upgrade not started' : 'Placeholder: real outline and height, standard walls and windows';
  return { n: e.name, t: e.tier, o: e.order, a: e.area, s: state, w: step, u: e.tier === 4, p: s.footprint.map((f) => f.map((v) => Math.round(v * 10) / 10)) };
});
const count = (f) => list.filter(f).length, all = list.length, by = (k, t) => count((b) => b.s === k && (!t || b.t === t));
const KIND = { done: 'Custom, approved', active: 'Custom, in progress', hand: 'Custom, first version', plain: 'Placeholder' }, kinds = Object.keys(KIND).filter((k) => k !== 'hand' || by('hand'));
const TIER = { 1: 'Landmarks', 2: 'Major buildings', 3: 'Other named buildings', 4: 'Unnamed buildings' };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bar = (t) => { const n = t ? count((b) => b.t === t) : all; return `<div class="bar">${kinds.map((k) => (by(k, t) ? `<i class="${k}" style="flex:${by(k, t)} 0 ${k === 'plain' ? 0 : 5}px" title="${KIND[k]}: ${by(k, t)} of ${n}"></i>` : '')).join('')}</div>`; };
const ring = (r) => { let d = 'M'; for (let i = 0; i < r.length; i += 2) d += `${i ? 'L' : ''}${r[i]} ${r[i + 1]}`; return `${d}Z`; };
let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const b of list) for (const r of b.p) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
const view = [x0 - 50, y0 - 40, x1 - x0 + 100, y1 - y0 + 80].map(Math.round), when = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UCLA building progress</title><style>
:root{color-scheme:light dark;--bg:#f9f9f7;--card:#fcfcfb;--ink:#0b0b0b;--soft:#52514e;--line:#dddcd6;--land:#efeee8;--done:#2a78d6;--active:#eb6834;--hand:#f4b697;--plain:#bdbbb3}
@media(prefers-color-scheme:dark){:root{--bg:#0d0d0d;--card:#1a1a19;--ink:#fff;--soft:#c3c2b7;--line:#383835;--land:#242422;--done:#3987e5;--active:#d95926;--hand:#8a4a30;--plain:#62615c}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif}main{max-width:1240px;margin:auto;padding:24px 20px 40px}
h1{font-size:22px;margin:0}p{margin:4px 0 0;color:var(--soft)}.big{font-size:34px;font-weight:650;margin:16px 0 8px}.big small{font-size:16px;font-weight:400;color:var(--soft)}
.bar{display:flex;gap:2px;height:14px}.bar i{min-width:0;border-radius:3px}.top .bar{height:22px}.done{background:var(--done)}.active{background:var(--active)}.hand{background:var(--hand)}.plain{background:var(--plain)}
.key{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.key button{display:flex;align-items:center;gap:8px;font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 12px;cursor:pointer}.key button[aria-pressed=false]{opacity:.45}.key i{width:14px;height:14px;border-radius:3px}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:16px}@media(max-width:860px){.cols{grid-template-columns:minmax(0,1fr)}}
.map{position:relative;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}svg{display:block;width:100%;height:76vh;min-height:420px;touch-action:none;cursor:grab}
.land{fill:var(--land)}path.b{stroke:var(--card);stroke-width:1;vector-effect:non-scaling-stroke;cursor:pointer}path.b.done{fill:var(--done)}path.b.active{fill:var(--active)}path.b.hand{fill:var(--hand)}path.b.plain{fill:var(--plain)}path.b:hover,path.b.on{stroke:var(--ink);stroke-width:2}path.off{opacity:.12}
text{fill:var(--ink);paint-order:stroke;stroke:var(--card);stroke-linejoin:round;text-anchor:middle;pointer-events:none;font-weight:600}
.zoom{position:absolute;right:10px;top:10px;display:grid;gap:4px}.zoom button{width:34px;height:34px;font:18px system-ui;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;cursor:pointer}
#tip{position:fixed;z-index:2;max-width:270px;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 10px;pointer-events:none;box-shadow:0 4px 16px #0003}#tip span{color:var(--soft);display:block}
aside section{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:12px}h2{font-size:15px;margin:0 0 8px}.tier{margin:10px 0}.tier div:first-child{display:flex;justify-content:space-between;margin-bottom:4px}.tier span{color:var(--soft)}
input{width:100%;font:inherit;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}#rows{list-style:none;margin:8px 0 0;padding:0;max-height:340px;overflow:auto}#rows button{all:unset;box-sizing:border-box;width:100%;display:flex;gap:8px;align-items:baseline;padding:5px 4px;border-radius:6px;cursor:pointer}#rows button:hover,#rows button:focus-visible{background:var(--land)}#rows i{flex:0 0 10px;height:10px;border-radius:2px}#rows span{color:var(--soft);display:block;font-size:13px}
</style></head><body><main><h1>UCLA building progress</h1><p>All ${all} entries are already standing and breakable in the game. The colour shows which have custom detail. Updated ${esc(when)}.</p>
<div class="top"><div class="big">${by('done')} of ${all} approved <small>${by('active')} in progress, ${by('plain')} placeholders</small></div>${bar()}</div>
<div class="key" aria-label="Show or hide on the map">${kinds.map((k) => `<button data-k="${k}" aria-pressed="true"><i class="${k}"></i>${KIND[k]} (${by(k)})</button>`).join('')}</div>
<div class="cols"><div class="map"><svg id="m" viewBox="${view.join(' ')}" role="img" aria-label="Map of UCLA buildings coloured by progress"><path class="land" d="${ring(data.boundary)}"/><g id="g"></g><g id="l"></g></svg><div class="zoom"><button data-z="0.7" aria-label="Zoom in">+</button><button data-z="1.43" aria-label="Zoom out">&minus;</button><button data-z="0" aria-label="Whole campus">&#8962;</button></div></div>
<aside><section><h2>By tier</h2>${[1, 2, 3, 4].map((t) => `<div class="tier"><div>${TIER[t]}<span>${by('done', t)} of ${count((b) => b.t === t)}</span></div>${bar(t)}</div>`).join('')}</section><section><h2>All buildings, in queue order</h2><input id="q" type="search" placeholder="Find a building" aria-label="Find a building"><ul id="rows"></ul></section></aside></div></main><div id="tip" hidden></div>
<script>
const B=${JSON.stringify(list).replace(/</g, '\\u003c')},K=${JSON.stringify(KIND)},H=${JSON.stringify(view)},T=${JSON.stringify(TIER)};let v=[...H],hidden=new Set(),on=-1;
const $=(s)=>document.querySelector(s),m=$('#m'),g=$('#g'),l=$('#l'),tip=$('#tip'),NS='http://www.w3.org/2000/svg',ring=${ring};
const paths=B.map((b,i)=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',b.p.map(ring).join(''));p.setAttribute('fill-rule','evenodd');p.dataset.i=i;g.append(p);const xs=b.p.flatMap(r=>r.filter((_,j)=>!(j%2))),ys=b.p.flatMap(r=>r.filter((_,j)=>j%2));b.c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];b.z=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));return p});
[...B.keys()].sort((a,b)=>B[b].a-B[a].a).forEach(i=>g.append(paths[i]));
function paint(){paths.forEach((p,i)=>p.setAttribute('class','b '+B[i].s+(hidden.has(B[i].s)?' off':'')+(i===on?' on':'')))}
function draw(){m.setAttribute('viewBox',v.join(' '));const r=m.getBoundingClientRect(),k=Math.max(v[2]/r.width,v[3]/r.height)||1,f=12*k,put=[];l.replaceChildren();
[...B.keys()].sort((a,b)=>(b===on)-(a===on)||(B[a].s==='plain')-(B[b].s==='plain')||B[a].t-B[b].t||B[b].a-B[a].a).forEach(i=>{const b=B[i];if(b.u&&i!==on||hidden.has(b.s))return;const w=b.n.length*f*.58,x=b.c[0],y=b.c[1]+f*.35;if(b.s==='plain'&&i!==on&&b.z<w*.8)return;if(x<v[0]||x>v[0]+v[2]||y<v[1]||y>v[1]+v[3]||put.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2+f*.3&&Math.abs(q[1]-y)<f*1.15))return;put.push([x,y,w]);const t=document.createElementNS(NS,'text');t.setAttribute('x',x);t.setAttribute('y',y);t.style.fontSize=f+'px';t.style.strokeWidth=f*.28+'px';t.textContent=b.n;l.append(t)})}
function zoom(k,x=v[0]+v[2]/2,y=v[1]+v[3]/2){k=Math.min(Math.max(k,120/v[2]),H[2]*1.3/v[2]);v=[x-(x-v[0])*k,y-(y-v[1])*k,v[2]*k,v[3]*k];draw()}
const at=(e)=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.getScreenCTM().inverse());return[p.x,p.y]};
m.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0015),...at(e))},{passive:false});
let drag=null;m.addEventListener('pointerdown',e=>{drag={p:at(e),x:e.clientX,y:e.clientY,go:false}});addEventListener('pointerup',()=>drag=null);
m.addEventListener('pointermove',e=>{if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.go=true;if(drag.go){const q=at(e);v[0]+=drag.p[0]-q[0];v[1]+=drag.p[1]-q[1];tip.hidden=true;draw()}return}const i=e.target.dataset.i;tip.hidden=i===undefined;if(i!==undefined){const b=B[i],s=document.createElement('span');s.textContent=b.w+'. '+T[b.t]+', number '+b.o+' in the queue.';tip.replaceChildren(Object.assign(document.createElement('b'),{textContent:b.n}),s);tip.style.left=Math.min(e.clientX+14,innerWidth-285)+'px';tip.style.top=Math.min(e.clientY+14,innerHeight-100)+'px'}});
m.addEventListener('pointerleave',()=>tip.hidden=true);
function go(i){on=i;const b=B[i],s=Math.max(260,b.z*3);v=[b.c[0]-s/2,b.c[1]-s*H[3]/H[2]/2,s,s*H[3]/H[2]];paint();draw()}
document.querySelectorAll('.zoom button').forEach(b=>b.onclick=()=>{if(+b.dataset.z)zoom(+b.dataset.z);else{v=[...H];on=-1;paint();draw()}});
document.querySelectorAll('.key button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,h=hidden.has(k);h?hidden.delete(k):hidden.add(k);b.setAttribute('aria-pressed',h);paint();draw()});
function rows(){const q=$('#q').value.toLowerCase();$('#rows').replaceChildren(...B.map((b,i)=>[b,i]).filter(([b])=>b.n.toLowerCase().includes(q)).map(([b,i])=>{const li=document.createElement('li'),bt=document.createElement('button'),ic=document.createElement('i'),d=document.createElement('div'),s=document.createElement('span');ic.className=b.s;s.textContent=b.s==='plain'?K.plain:b.w;d.append(b.n,s);bt.append(ic,d);bt.onclick=()=>go(i);li.append(bt);return li}))}
$('#q').oninput=rows;addEventListener('resize',draw);paint();draw();rows();
</script></body></html>`;
writeFileSync(new URL('research/progress-map.html', root), html);
console.log(`research/progress-map.html: ${by('done')} approved, ${by('active')} in progress, ${by('hand')} first versions, ${by('plain')} placeholders of ${all}`);
