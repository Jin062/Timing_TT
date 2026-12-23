// the shop picture of the entrance, drawn by the game itself: node pic.mjs <out folder>
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
import { writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const out=process.argv[2], app=await start(), ctx=await app.browser.newContext({viewport:{width:1280,height:720},locale:'ko-KR'}), g=await open(app,{context:ctx,width:1280,height:720});
await g.run(()=>{ __begin({mode:'cpu',lv:1}); __play(.3); SET.quality='high'; applySettings(); $('n0').textContent='나'; walInit(); window.__r=renderer.render; renderer.render=()=>{}; GEAR[0].ent='walk'; W.own.push('acc:ent:walk'); G.phase='serveWait'; G.score=[0,0]; applyKits(); entPlay(); for(let i=0;i<5;i++) tick(); window.__T0=CLOCK; });
await g.page.waitForTimeout(700);
const u=await g.run(()=>{ while(CLOCK<__T0+4.1){ CLOCK+=1/60; tick(); } renderer.render=__r; tick(); const c=document.createElement('canvas'); c.width=1280; c.height=720; c.getContext('2d').drawImage(renderer.domElement,0,0,1280,720); return c.toDataURL('image/png'); });
writeFileSync('/tmp/w/pic.png',Buffer.from(u.split(',')[1],'base64')); await app.close();
execSync(`ffmpeg -y -v error -i /tmp/w/pic.png -vf scale=800:450 -c:v libwebp -quality 86 ${out}/ent-walk.webp && ffmpeg -y -v error -i /tmp/w/pic.png -vf "crop=700:700:285:10,scale=440:440" -c:v libwebp -quality 86 ${out}/ent-walk-s.webp`);
