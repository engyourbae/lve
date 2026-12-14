import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const PORT=4178; const srv=spawn('npx',['vite','preview','--port',String(PORT),'--strictPort','--bypass-lock'],{stdio:'ignore',detached:true});
for (let i=0;i<60;i++){try{if((await fetch(`http://localhost:${PORT}/lve/`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
const b=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:844,height:350},hasTouch:true}); const page=await ctx.newPage();
await page.addInitScript(()=>{const levels={};for(let i=1;i<=7;i++)levels[`1-${i}`]={stars:3};const pl=['suryasprout','barabiji','pakuperisai','embunmadu','akarjerat','petirpandan','meriamnangka','kabutmelati','rotanranger','lutio'];const zs=['abdul','udin','budi','joko','siti','roni','dedi','agus','tono','pakrt','bangjago','boskampung'];const lv=[];for(const c of[1,2])for(let i=1;i<=7;i++)lv.push(`level:${c}-${i}`);localStorage.setItem('lve.progress.v1',JSON.stringify({v:1,levels,seen:[...pl.map(x=>`plant:${x}`),...zs.map(x=>`zombie:${x}`),...lv]}));
 const live=new Map(); window.__live=live; const name=(t)=>t===window?'window':t===document?'document':t&&t.nodeName?t.nodeName.toLowerCase()+(t.id?'#'+t.id:''):(t&&t.constructor&&t.constructor.name)||'?';
 const add=EventTarget.prototype.addEventListener, rem=EventTarget.prototype.removeEventListener;
 EventTarget.prototype.addEventListener=function(type,fn,opt){ if(fn){const cap=typeof opt==='boolean'?opt:!!(opt&&opt.capture); const once=!!(opt&&typeof opt==='object'&&opt.once); let m=live.get(this); if(!m){m=new Map();live.set(this,m);} const k=type+'|'+cap; let s=m.get(k); if(!s){s=new Set();m.set(k,s);} if(!once) s.add(fn); s.__n=name(this);} return add.call(this,type,fn,opt); };
 EventTarget.prototype.removeEventListener=function(type,fn,opt){ const cap=typeof opt==='boolean'?opt:!!(opt&&opt.capture); const m=live.get(this); const s=m&&m.get(type+'|'+cap); if(s)s.delete(fn); return rem.call(this,type,fn,opt); };
 window.__report=()=>{const out={}; for(const [t,m] of live){ if(t instanceof Node && !t.isConnected && t!==document) continue; for(const [k,s] of m){ if(s.size){const kk=name(t)+' '+k; out[kk]=(out[kk]||0)+s.size;} } } return out; };
});
await page.goto(`http://localhost:${PORT}/lve/?qa=perf`);
const round=async()=>{
  await page.getByRole('button',{name:/Main · Adventure/}).click();
  await page.locator('.stage-card').filter({hasText:/Hujan/}).first().click();
  await page.getByRole('button',{name:'Pilih kartu'}).click();
  await page.getByRole('button',{name:'Mulai',exact:true}).click();
  const skip=page.getByRole('button',{name:'Lewati'}); if(await skip.isVisible().catch(()=>false))await skip.click();
  await page.locator('canvas').waitFor(); await page.waitForTimeout(700);
  await page.getByRole('button',{name:'Jeda permainan'}).click();
  await page.getByRole('button',{name:'Keluar ke menu'}).click();
  await page.getByRole('button',{name:'Keluar',exact:true}).click();
  await page.getByRole('button',{name:/Main · Adventure/}).waitFor();
};
await round(); const r1=await page.evaluate(()=>window.__report());
for(let i=0;i<4;i++) await round(); const r5=await page.evaluate(()=>window.__report());
const diff={}; for(const k of new Set([...Object.keys(r1),...Object.keys(r5)])){const d=(r5[k]||0)-(r1[k]||0); if(d) diff[k]=d;}
console.log(JSON.stringify({setelah1:r1,selisihSetelah5:diff},null,1));
process.kill(-srv.pid); await b.close(); process.exit(0);
