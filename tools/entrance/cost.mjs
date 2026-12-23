// low quality: time of one drawn frame, entrance against the match picture, alternating
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
const app=await start(), out={}; for(const [w,h] of [[1280,720],[390,844]]){ const g=await open(app,{width:w,height:h}); await g.page.setViewportSize({width:w,height:h});
out[w+'x'+h]=await g.run(()=>{ __begin({mode:'cpu',lv:1}); SET.quality='low'; applySettings(); GEAR[0].ent='walk'; walInit(); W.own.push('acc:ent:walk'); __play(.5); const gl=renderer.getContext(), px=new Uint8Array(4), one=()=>{ const t=performance.now(); renderer.info.reset&&0; tick(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); return performance.now()-t; };
 const run=(n)=>{ const a=[]; for(let i=0;i<n;i++){ CLOCK+=1/60; a.push(one()); } return a; }, med=a=>a.sort((x,y)=>x-y)[a.length>>1], M=[],E=[[],[],[]]; G.serveAt=1e9;
 for(let r=0;r<5;r++){ G.phase='serveWait'; G.serveAt=1e9; G.score=[0,0]; run(2); M.push(...run(10)); [.5,1.6,3.6].forEach((t,k)=>{ if(FIN.on) finEnd(); entPlay(); const rr=renderer.render; renderer.render=()=>{}; for(let i=0;i<5;i++) tick(); const T0=CLOCK; while(CLOCK<T0+t){ CLOCK+=1/60; tick(); } renderer.render=rr; run(1); E[k].push(...run(7)); }); finEnd(); }
 return {match:med(M),ent:E.map(med)}; }); if(g.errors.length) console.log(g.errors.slice(0,2)); } console.log(JSON.stringify(out)); await app.close();
