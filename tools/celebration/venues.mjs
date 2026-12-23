import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
import { writeFileSync, mkdirSync } from 'node:fs'; import { execSync } from 'node:child_process';
const [,,W,H,out,win='0',part='0/1',only='']=process.argv, w=+W,h=+H; const app=await start(); const ctx=await app.browser.newContext({viewport:{width:w,height:h},locale:'ko-KR'}); const g=await open(app,{context:ctx,width:w,height:h});
await g.run(ID=>{ window.__WC=ID; window.__begin({mode:'cpu',lv:1}); __play(.3); window.__r0=renderer.render; },process.env.WCID||'flip'); const [a,b]=part.split('/').map(Number);
const vs=(await g.run(()=>Object.keys(VENUES))).filter((v,i)=>only?only.split(',').includes(v):i%b===a); mkdirSync(out,{recursive:true}); execSync(`rm -f ${out}/${a}_*`); let i=0;
for(const v of vs){ await g.run((v,win)=>{ finEnd&&FIN.on&&finEnd(); SET.venue=v; applyVenue(v); scene.updateMatrixWorld(true); renderer.render=()=>{}; G.score=win?[7,11]:[11,7]; G.phase='over'; G.winner=win; finStart('match',win); FIN.clip=null; window.__T0=CLOCK; },v,+win);
 await g.page.waitForTimeout(300);
 for(const t of [.3,1.2,2.2,3.0,4.0]){ const u=await g.run(t=>{ while(CLOCK<__T0+t-1/60-1e-6){ CLOCK+=1/60; tick(); } renderer.render=__r0; CLOCK=__T0+t; tick(); const cv=document.createElement('canvas'); cv.width=renderer.domElement.width; cv.height=renderer.domElement.height; const x=cv.getContext('2d'); x.drawImage(renderer.domElement,0,0); if(FIN.cv&&!FIN.cv.hidden) x.drawImage(FIN.cv,0,0,cv.width,cv.height); renderer.render=()=>{}; return cv.toDataURL('image/jpeg',.88); },t); writeFileSync(`${out}/${a}_${String(i++).padStart(3,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64')); }
 console.log(v); }
if(g.errors.length) console.log('ERR',g.errors.slice(0,3)); await app.close();
execSync(`ffmpeg -y -v error -framerate 1 -start_number 0 -i ${out}/${a}_%03d.jpg -vf "tile=5x${vs.length}" -frames:v 1 -q:v 3 ${out}/sheet${a}.jpg`);
