// node film.mjs out.jpg [w h] [venue] [quality] [t0 t1 step] [cols] [kit] [extra js]
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
import { writeFileSync, mkdirSync } from 'node:fs'; import { execSync } from 'node:child_process';
const O=JSON.parse(process.argv[2]); const {out,w=640,h=360,venue='champ',q='high',t0=0,t1=3.8,step=.1,cols=6,kit=null,js='',wc='flip',dpr=1,frames=false,strip=true}=O;
const app=await start(); const ctx=await app.browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,locale:'ko-KR'}); const g=await open(app,{context:ctx,width:w,height:h});
await g.run((venue,q,kit,js,wc)=>{ window.__WC=wc; window.__begin({mode:'cpu',lv:1}); SET.quality=q; SET.venue=venue; applySettings(); applyVenue(venue); if(kit){ GEAR[0].kit=kit; applyKits(); } if(js) eval(js); __play(.4); },venue,q,kit,js,wc);
await g.page.waitForTimeout(1500);
await g.run(()=>{ const r0=renderer.render; renderer.render=()=>{}; window.__r0=r0; __play(1.2,()=>G.phase==='flight'); G.score=[11,7]; G.phase='over'; G.winner=0; updateBoard(); const e_=performance.now()+650; while(performance.now()<e_) flipTick(); finStart('match',0); FIN.clip=null; window.__T0=CLOCK; });
const n=Math.round((t1-t0)/step)+1; const dir=out+'.d'; execSync(`rm -rf ${dir}`); mkdirSync(dir,{recursive:true}); const info=[];
await g.run(t0=>{ while(CLOCK<__T0+t0-1/60){ CLOCK+=1/60; tick(); } },t0);
for(let i=0;i<n;i++){ const t=t0+i*step; const r=await g.run((t)=>{ while(CLOCK<__T0+t-1/60-1e-6){ CLOCK+=1/60; tick(); } renderer.render=__r0; CLOCK=__T0+t; tick(); const cv=document.createElement('canvas'); cv.width=renderer.domElement.width; cv.height=renderer.domElement.height; const x=cv.getContext('2d'); x.drawImage(renderer.domElement,0,0); if(FIN.cv&&!FIN.cv.hidden) x.drawImage(FIN.cv,0,0,cv.width,cv.height); renderer.render=()=>{}; return {u:cv.toDataURL('image/jpeg',.9),on:FIN.on,ph:FIN.ph}; },t);
  writeFileSync(`${dir}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(r.u.split(',')[1],'base64')); }
if(g.errors.length) console.log('ERR',g.errors.slice(0,3)); await app.close();
if(strip) execSync(`ffmpeg -y -v error -i ${dir}/%04d.jpg -vf "tile=${cols}x${Math.ceil(n/cols)}" -frames:v 1 -q:v 3 ${out}`);
