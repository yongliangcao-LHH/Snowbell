'use strict';
// Self-contained Chrome/Edge smoke runner. Only touches an isolated test profile.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.join(__dirname,'..');
async function run(fn,folder=root){
 const exe=[process.env.SNOWBELL_BROWSER,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>f&&fs.existsSync(f));
 if(!exe)throw Error('Set SNOWBELL_BROWSER to a Chrome/Edge executable');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'snowbell-smoke-'));
 const proc=spawn(exe,['--headless=new','--user-data-dir='+dir,'--disable-extensions','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--disable-background-mode','--remote-debugging-port=0','--mute-audio','--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws,call;
 const failed=[],unhandled=[];
 try{
   const marker=path.join(dir,'DevToolsActivePort');
   for(let i=0;!fs.existsSync(marker)&&i<150&&proc.exitCode===null;i++)await delay(100);
   const port=fs.readFileSync(marker,'utf-8').split('\n')[0].trim();
   // On Windows the initial about:blank can be replaced just after the
   // debug port is published. Connect only to a tab that survives startup.
   let target,previous;
   for(let attempt=0;attempt<80&&!target;attempt++){
     const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
     const blank=tabs.find(t=>t.type==='page'&&t.url==='about:blank');
     if(blank&&blank.id===previous)target=blank;
     else{previous=blank?.id;await delay(blank?600:100)}
   }
   if(!target)throw Error('The empty test tab did not start');
   ws=new WebSocket(target.webSocketDebuggerUrl);
   await new Promise((ok,err)=>{ws.onopen=ok;ws.onerror=err});
   let serial=0;const pending=new Map(),requests=new Map();
   ws.onclose=e=>{
     for(const done of pending.values())done({error:{message:'Test browser closed ('+e.code+') '+e.reason}});
     pending.clear();
   };
   ws.onmessage=e=>{
     const msg=JSON.parse(e.data);
     if(msg.id){const done=pending.get(msg.id);pending.delete(msg.id);done?.(msg)}
     if(msg.method==='Runtime.exceptionThrown')unhandled.push(msg.params.exceptionDetails.exception?.description);
     if(msg.method==='Network.requestWillBeSent')requests.set(msg.params.requestId,msg.params.request.url);
     if(msg.method==='Network.loadingFailed'&&!msg.params.canceled)failed.push(msg.params.errorText+' '+requests.get(msg.params.requestId));
   };
   call=(method,params={})=>new Promise((res,rej)=>{
     const id=++serial;
     const timeout=setTimeout(()=>rej(Error('Timeout in '+method)),45000);
     pending.set(id,msg=>{clearTimeout(timeout);if(msg.error)rej(Error(method+' '+(params.expression||'').slice(0,84)+' '+msg.error.message));else res(msg.result)});
     ws.send(JSON.stringify({id,method,params}));
   });
   const evaluate=async expression=>{
     const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
     if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
     return result.result.value;
   };
   const open=async (suffix='')=>{
     const url=pathToFileURL(path.resolve(folder,'index.html')).href+suffix;
     await call('Page.navigate',{url});
     for(let i=0;i<160;i++){
       await delay(60);
       try{if(await evaluate('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&!!document.querySelector("#game button")'))return}
       catch{}
     }
     throw Error('Loading '+url+' failed. '+unhandled.join('\n'));
   };
   const shot=async f=>{
     const {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:85});
     fs.writeFileSync(f,Buffer.from(data,'base64'));
   };
   await call('Runtime.enable');await call('Page.enable');await call('Network.enable');
   await call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
   await fn({call,open,evaluate,delay,shot});
   if(unhandled.length||failed.length)throw Error([...unhandled,...failed].join('\n'));
 }finally{
   if(ws?.readyState===1){ws.send(JSON.stringify({id:999999,method:'Browser.close'}));ws.close()}
   for(let i=0;i<60&&proc.exitCode===null;i++)await delay(50);
   if(proc.exitCode===null)proc.kill();
   if(path.dirname(dir)===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('snowbell-smoke-'))
     fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:150});
 }
}
module.exports=run;
if(require.main===module)run(async({open,evaluate,delay})=>{
 await open('?mode=parent');console.log(await evaluate('document.title+" "+screen'));
 await evaluate('keyEl("d-begin").click()');await delay(1000);
 console.log(await evaluate('document.getElementById("di-hud")?.innerText'));
}).catch(e=>{console.error(e);process.exitCode=1});
