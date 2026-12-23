// feet and hands of every win celebration: how far a planted foot drifts, how deep anything goes below the floor, how far the racket is from the hand
import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
const app=await start(), g=await open(app,{width:480,height:270});
console.log((await g.run(()=>{ __begin({mode:'cpu',lv:1}); __play(.3); renderer.render=()=>{}; const R=[];
 for(const id of Object.keys(FIN_SHOP)) for(const lefty of [false,true]){ if(FIN.on) finEnd(); window.__WC=id; G.phase='over'; G.winner=0; const p=players[0]; p.setGearHand(lefty); finStart('match',0); FIN.clip=null; const M=p.mc, L=[id+(lefty?' L':' R')], D=WC[id].dur; let low=9;
  const at=(t,i)=>{ M.t=t; p.pose(CLOCK,0,0); p.root.updateMatrixWorld(true); const q=p.root.getWorldQuaternion(new T.Quaternion()).multiply(M.foot[i]), a=p.root.localToWorld(M.an[i].clone()); return [a.clone().add(new T.Vector3(0,-.07,.12).applyQuaternion(q)),a.clone().add(new T.Vector3(0,-.07,-.05).applyQuaternion(q))]; };
  for(const i of [0,1]){ let s=null; const end=t=>{ if(s&&t-s.t>.12&&s.m>.012) L.push(`f${i} ${s.t.toFixed(2)}-${t.toFixed(2)} ${(s.m*100).toFixed(1)}cm`); s=null; };
   for(let t=0;t<D;t+=.025){ const [b,h]=at(t,i); low=Math.min(low,b.y,h.y); if(b.y<.012){ if(!s) s={t,b,m:0}; s.m=Math.max(s.m,Math.hypot(b.x-s.b.x,b.z-s.b.z)); } else end(t); } end(D); }
  L.push('lowest '+(low*100).toFixed(1)+'cm'); R.push(L.join(' | ')); }
 return R; })).join('\n')); if(g.errors.length) console.log('ERR',g.errors); await app.close();
