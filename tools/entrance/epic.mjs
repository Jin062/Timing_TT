// the shop pictures of the entrances, drawn by the game itself: node epic.mjs <out folder>
import { start, open } from '../../tests/game/harness.mjs';
import { writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process'; import { tmpdir } from 'node:os';
const out=process.argv[2], app=await start(), P=[['walk',2.16,'crop=1180:1180:860:210'],['calm',3.4,'crop=1400:1400:590:20'],['photo',3.0,'crop=1270:1270:1240:90'],['lamp',3.56,'crop=1270:1270:330:90'],['tunnel',3.5,'crop=1270:1270:1290:90'],['floor',3.4,'crop=1280:1280:640:90']].filter(q=>!process.argv[3]||process.argv[3].split(',').includes(q[0]));
for(const [id,at,crop] of P){ const ctx=await app.browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:2,locale:'ko-KR'}), g=await open(app,{context:ctx,width:1280,height:720});
  await g.run(id=>{ __begin({mode:'cpu',lv:1}); __play(.3); SET.quality='high'; applySettings(); $('n0').textContent='나'; walInit(); window.__r=renderer.render; renderer.render=()=>{}; GEAR[0].ent=id; W.own.push('acc:ent:'+id); G.phase='serveWait'; G.score=[0,0]; applyKits(); renderer.setPixelRatio(2); entPlay(); for(let i=0;i<5;i++) tick(); window.__T0=CLOCK; },id);
  await g.page.waitForTimeout(700);
  const u=await g.run(at=>{ while(CLOCK<__T0+at){ CLOCK+=1/60; tick(); } renderer.setPixelRatio(2); renderer.render=__r; if(ENT.W) ENT.W.key=null; tick(); const c=document.createElement('canvas'); c.width=2560; c.height=1440; c.getContext('2d').drawImage(renderer.domElement,0,0,2560,1440); return c.toDataURL('image/png'); },at);
  const f=`${tmpdir()}/ent-${id}.png`; writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
  execSync(`ffmpeg -y -v error -i ${f} -vf scale=800:450 -c:v libwebp -quality 86 ${out}/ent-${id}.webp && ffmpeg -y -v error -i ${f} -vf "${crop},scale=440:440" -c:v libwebp -quality 86 ${out}/ent-${id}-s.webp`); await ctx.close(); }
await app.close();
