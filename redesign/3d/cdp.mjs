import {spawn} from 'node:child_process'; import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'; import {tmpdir} from 'node:os';
export const S=import.meta.dirname+'/';
export async function start({w=1440,h=900,media=[]}={}){
 const dir=mkdtempSync(tmpdir()+'/a11y-');
 const p=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run',`--window-size=${w},${h}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
 const url=await new Promise(r=>{let b='';p.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\S+/);if(m)r(m[0])})});
 const port=new URL(url).port; const t=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
 const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0;const wait={};
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&wait[m.id]){wait[m.id](m);delete wait[m.id]}};
 const send=(method,params={})=>new Promise((r,j)=>{const i=++id;wait[i]=m=>m.error?j(new Error(method+m.error.message)):r(m.result);ws.send(JSON.stringify({id:i,method,params}))});
 await send('Page.enable');await send('Runtime.enable');
 const size=(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
 const med=(m)=>send('Emulation.setEmulatedMedia',{features:m.map(([name,value])=>({name,value}))});
 await size(w,h); await med(media); await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description);return r.result.value};
 const K={Tab:9,Enter:13,Escape:27,Space:32,PageDown:34,PageUp:33,End:35,Home:36,ArrowDown:40};
 const key=async(k,shift)=>{const o={key:k==='Space'?' ':k,code:k,windowsVirtualKeyCode:K[k],modifiers:shift?8:0,...(k==='Enter'?{text:'\r'}:k==='Space'?{text:' '}:{})};await send('Input.dispatchKeyEvent',{type:o.text?'keyDown':'rawKeyDown',...o});await send('Input.dispatchKeyEvent',{type:'keyUp',...o,text:undefined})};
 const png=async()=>Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64');
 const shot=async(n)=>writeFileSync(S+n+'.png',await png());
 const go=async(u,ms=1200)=>{await send('Page.navigate',{url:u});await sleep(ms)};
 const ready=async(max=25000)=>{const t=Date.now();while(Date.now()-t<max){if(!await ev(`document.documentElement.classList.contains('opening')`))return Date.now()-t;await sleep(200)}return -1};
 const stop=async()=>{ws.close();const gone=new Promise(r=>p.on('exit',r));p.kill('SIGKILL');await gone;await sleep(500);try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{}};
 return{send,size,med,ev,key,shot,png,go,ready,stop,sleep};
}
