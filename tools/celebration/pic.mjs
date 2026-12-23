// the shop pictures of the win celebrations, drawn by the game itself: node pic.mjs <out folder> [id]
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
import { writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const out=process.argv[2], app=await start(), S0={flip:[3.05,300],kick:[3.75,300],moon:[2.95,290],wall:[4.0,200]}, S=process.argv[3]?{[process.argv[3]]:S0[process.argv[3]]}:S0;
await Promise.all(Object.entries(S).map(async([id,[t,x]])=>{ const ctx=await app.browser.newContext({viewport:{width:1280,height:720},locale:'ko-KR'}), g=await open(app,{context:ctx,width:1280,height:720});
 await g.run(id=>{ window.__WC=id; __begin({mode:'cpu',lv:1}); __play(.3); SET.quality='high'; applySettings(); $('n0').textContent='나'; window.__r=renderer.render; renderer.render=()=>{}; G.score=[11,7]; G.phase='over'; G.winner=0; finStart('match',0); FIN.clip=null; window.__T0=CLOCK; },id);
 await g.page.waitForTimeout(700);
 const u=await g.run(t=>{ while(CLOCK<__T0+t){ CLOCK+=1/60; tick(); } renderer.render=__r; tick(); const c=document.createElement('canvas'); c.width=1280; c.height=720; c.getContext('2d').drawImage(renderer.domElement,0,0,1280,720); return c.toDataURL('image/png'); },t);
 const f=`/tmp/w/pic_${id}.png`; writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
 execSync(`ffmpeg -y -v error -i ${f} -vf scale=800:450 -c:v libwebp -quality 86 ${out}/fin-${id}.webp && ffmpeg -y -v error -i ${f} -vf "crop=700:700:${x}:10,scale=440:440" -c:v libwebp -quality 86 ${out}/fin-${id}-s.webp`); })); await app.close();
