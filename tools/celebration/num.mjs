import { start, open } from '/home/user/Timing_TT/tests/game/harness.mjs';
const app=await start(); const ctx=await app.browser.newContext({viewport:{width:480,height:270}}); const g=await open(app,{context:ctx,width:480,height:270});
console.log(JSON.stringify(await g.run(()=>{ window.__WC='flip'; window.__begin({mode:'cpu',lv:1}); __play(.3); renderer.render=()=>{}; const R={};
 for(const lefty of [false,true]){ if(FIN.on) finEnd(); G.phase='over'; G.winner=0; const p=players[0]; p.lefty=lefty; finStart('match',0); FIN.clip=null; const T0=CLOCK, tr=[]; const bones=Object.keys(p).filter(k=>p[k]&&p[k].isObject3D);
  let last=null, minY=9, grip=[]; const slip={}; let prevFeet=null, maxJump=0, prevHead=null, plant=[[],[]];
  while(CLOCK<T0+3.9){ CLOCK+=1/60; tick(); const t=CLOCK-T0, M=p.mc; if(!M) break; p.root.updateMatrixWorld(true);
    const pt=v=>p.root.localToWorld(v.clone()); const an=M.an.map(pt); for(let i=0;i<2;i++){ const q=p.root.getWorldQuaternion(new T.Quaternion()).multiply(M.foot[i]); const ball=an[i].clone().add(new T.Vector3(0,-.07,.12).applyQuaternion(q)), heel=an[i].clone().add(new T.Vector3(0,-.07,-.05).applyQuaternion(q)); minY=Math.min(minY,ball.y,heel.y); const on=true; if(on) plant[i].push([t,ball.x,ball.z]); }
    tr.push(+t.toFixed(2)); }
  0&&plant[0].filter(q=>q[0]>1.44&&q[0]<1.72).map(q=>q.map(z=>+z.toFixed(3)).join(" ")); const seg=(a,b,i)=>{ const s=plant[i].filter(q=>q[0]>=a&&q[0]<b); let m=0; for(const x of s) for(const y of s) m=Math.max(m,Math.hypot(x[1]-y[1],x[2]-y[2])); return +(m*100).toFixed(1); };
  R[lefty?'L':'R']={minYcm:+(minY*100).toFixed(1),slipA:[seg(0,.45,0),seg(0,.45,1)],slipLand:[seg(1.43,1.54,0),seg(1.43,1.54,1)],slipB:[seg(1.57,1.75,0),seg(1.57,1.75,1)],slipHold:[seg(2.35,2.78,0),seg(2.35,2.74,1)],slipC:[seg(3.05,3.9,0),seg(3.05,3.9,1)],n:tr.length}; }
 const p=players[0]; finEnd(); R.after={q:p.root.quaternion.toArray(),pos:p.root.position.toArray(),mc:p.mc}; __play(.1); R.after2={q:p.root.quaternion.toArray(),pos:p.root.position.toArray()}; return R; }),null,1)); if(g.errors.length) console.log('ERR',g.errors); await app.close();
