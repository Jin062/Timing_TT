import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
const app=await start(); const ctx=await app.browser.newContext({viewport:{width:960,height:540}}); const g=await open(app,{context:ctx,width:960,height:540});
const r=await g.run(()=>{ window.__begin({mode:'cpu',lv:1}); __play(.3); const R={}, go=id=>{ if(FIN.on) finEnd(); window.__WC=id; G.score=[11,7]; G.phase='over'; G.winner=0; finStart('match',0); FIN.clip=null; return CLOCK; };
 // low quality frame time, alternating
 SET.quality='low'; applySettings(); const gl=renderer.getContext(), px=new Uint8Array(4), T_={flip:[],none:[]}; for(let k=0;k<3;k++) for(const id of ['none','flip']){ const T0=go(id); for(const t of [.3,.9,1.4,2.0,2.5,2.8,3.3]){ if(id==='none'&&t>2) continue; while(CLOCK<T0+t){ CLOCK+=1/60; const r0=renderer.render; renderer.render=()=>{}; tick(); renderer.render=r0; } for(let i=0;i<4;i++){ const a=performance.now(); tick(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); T_[id].push(performance.now()-a); } } }
 const med=a=>a.sort((x,y)=>x-y)[a.length>>1]; R.lowMs={def:+med(T_.none).toFixed(1),flip:+med(T_.flip).toFixed(1)};
 renderer.render=()=>{};
 // racket in hand and joints
 const p=players[0]; let T0=go('flip'), mx=0; while(CLOCK<T0+4.05){ CLOCK+=1/60; tick(); }
 R.grip=mx;
 // skip
 R.skip=[]; for(const t of [.6,1.3,2.2,3.0,3.8]){ T0=go('flip'); while(CLOCK<T0+t){ CLOCK+=1/60; tick(); } const c=CLOCK; window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true})); let n=0; while(FIN.on&&n<120){ CLOCK+=1/60; tick(); n++; } R.skip.push(+(CLOCK-c).toFixed(2)); }
 R.score=G.score.join(); T0=go('flip'); let n=0; while(FIN.on&&n<900){ CLOCK+=1/60; tick(); n++; } R.whole=+(CLOCK-T0).toFixed(2); R.mc=p.mc; return R; }).catch(e=>String(e).slice(0,600));
console.log(JSON.stringify(r)); console.log(g.errors.slice(0,3)); await app.close();
