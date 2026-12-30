// node snap.mjs <dir> <w> <h> <tabs> : every svg in dir -> png, through one headless Chrome
import {spawn} from 'child_process';import fs from 'fs';
const [dir,w,h,n]=[process.argv[2],+process.argv[3],+process.argv[4],+process.argv[5]],port=9337;
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir='+process.cwd()+'/prof2','about:blank'],{stdio:'ignore'});
let ok;for(let i=0;i<60&&!ok;i++){await new Promise(r=>setTimeout(r,250));ok=await fetch(`http://127.0.0.1:${port}/json/version`).catch(()=>0)}
const q=fs.readdirSync(dir).filter(f=>f.endsWith('.svg')).sort();
await Promise.all(Array.from({length:n},async()=>{const t=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const W={};ws.onmessage=e=>{const m=JSON.parse(e.data);W[m.id]?.(m)};const c=(method,params={})=>new Promise(r=>{W[++id]=r;ws.send(JSON.stringify({id,method,params}))});
await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});const tree=(await c('Page.getFrameTree')).result.frameTree.frame.id;
for(let f;f=q.shift();){await c('Page.setDocumentContent',{frameId:tree,html:'<style>body{margin:0;background:#0b0709}svg{display:block;width:100vw;height:100vh}</style>'+fs.readFileSync(dir+'/'+f,'utf8')});if(process.argv[6])await c('Runtime.evaluate',{expression:"document.fonts.load('92px G').then(()=>1)",awaitPromise:true});const r=await c('Page.captureScreenshot',{format:'png'});if(!r.result){console.log('FAIL',f,r.error);continue}fs.writeFileSync(dir+'/'+f.replace('.svg','.png'),Buffer.from(r.result.data,'base64'))}}));
ch.kill();process.exit(0);
