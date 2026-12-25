// frames of the entrance: node efilm.mjs '{"out":..,"ts":[..],"cols":4,"w":640,"h":360,"kit":..,"q":..}'
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
import { writeFileSync, mkdirSync } from 'node:fs'; import { execSync } from 'node:child_process';
const O=JSON.parse(process.argv[2]); const {out,w=640,h=360,venue='champ',q='high',cols=4,kit=null,js='',dpr=1,strip=true,fps=0,who=0}=O; let ts=O.ts||[];
const app=await start(); const ctx=await app.browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,locale:'ko-KR'}); const g=await open(app,{context:ctx,width:w,height:h}); g.page.on('console',m=>{ if(/error|warn/.test(m.type())) console.log('PAGE',m.text().slice(0,900)); });
await g.run((venue,q,kit,js,ent)=>{ window.__begin({mode:'cpu',lv:1}); SET.quality=q; SET.venue=venue; applySettings(); applyVenue(venue); if(kit){ GEAR[0].kit=kit; } GEAR[0].ent=ent; walInit(); W.own.push('acc:ent:'+ent); $('n0').textContent='탁구왕민트'; if(js) eval(js); applyKits(); __play(.2,()=>G.phase!=='serveWait'); },venue,q,kit,js,O.ent||'walk');
await g.page.waitForTimeout(1500);
const dur=await g.run(who=>{ window.__r0=renderer.render; renderer.render=()=>{}; if(who){ GEAR[1].ent='walk'; } G.phase='serveWait'; G.score=[0,0]; entPlay(); for(let i=0;i<5;i++) tick(); window.__T0=CLOCK; return [FIN.ph,ENT.W&&ENT.W.K.dur]; },who); console.log(JSON.stringify(dur));
if(fps) ts=Array.from({length:Math.floor((dur[1]+(O.tail||0))*fps)},(_,i)=>i/fps);
const dir=out+'.d'; execSync(`rm -rf ${dir}`); mkdirSync(dir,{recursive:true}); let i=0;
for(const t of ts){ const u=await g.run(t=>{ while(CLOCK<__T0+t-1/60-1e-6){ CLOCK+=1/60; tick(); } renderer.render=__r0; CLOCK=__T0+t; if(ENT.W) ENT.W.key=null; tick(); const cv=document.createElement('canvas'); cv.width=renderer.domElement.width; cv.height=renderer.domElement.height; const x=cv.getContext('2d'); x.drawImage(renderer.domElement,0,0); if(FIN.cv&&!FIN.cv.hidden) x.drawImage(FIN.cv,0,0,cv.width,cv.height); renderer.render=()=>{}; return cv.toDataURL('image/jpeg',.9); },t);
  writeFileSync(`${dir}/${String(i++).padStart(4,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64')); }
if(g.errors.length) console.log('ERR',g.errors.slice(0,3)); await app.close();
if(strip) execSync(`ffmpeg -y -v error -i ${dir}/%04d.jpg -vf "tile=${cols}x${Math.ceil(ts.length/cols)}" -frames:v 1 -q:v 3 ${out}`);
