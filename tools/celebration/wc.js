// ---- bought win celebrations ----
// A celebration is a recorded human motion (MOC) staged with its own cameras, lights and paper. The figure is posed in the
// pelvis's own upright frame, where every rule of pose() about "up" still holds, and the whole figure (root) is then turned
// and carried through the air. Looks only: nothing here touches the score, the rewards or the replay.
// Motion: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
const MOC={flip:/*MOC flip*/null,
 kick:/*MOC kick*/null,
 moon:/*MOC moon*/null,
 wall:/*MOC wall*/null};
function mocData(id){ const M=MOC[id]; if(!M.f){ const b=atob(M.d), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); M.f=new Int16Array(u.buffer); } return M; }
// one instant of a motion: two frames mixed, never across a cut
function mocAt(M,t,mir,o){ let x=Math.max(0,t*M.fps), i=Math.min(M.n-1,Math.floor(x)), k=x-i; if(i>=M.n-1||M.cut.includes(i+1)){ k=0; } const w=M.w, a=i*w, b=k?a+w:a, F=M.f, sg=mir?-1:1, S=1/8000;
  const n=j=>(F[a+j]+(F[b+j]-F[a+j])*k)*S, v=j=>new T.Vector3(n(j)*sg,n(j+1),n(j+2));
  const q=j=>{ let d=0; for(let c=0;c<4;c++) d+=F[a+j+c]*F[b+j+c]; const s=d<0?-1:1, m=c=>(F[a+j+c]+(s*F[b+j+c]-F[a+j+c])*k); return new T.Quaternion(m(0),m(1)*sg,m(2)*sg,m(3)).normalize(); };
  o.P=v(0); o.body=q(3); o.shY=n(7)*sg; o.hpY=n(8)*sg; o.uR=v(9).normalize(); o.fR=v(12).normalize(); o.uL=v(15).normalize(); o.fL=v(18).normalize(); o.an=[v(27),v(21)]; o.kn=[v(30),v(24)]; o.foot=[q(37),q(33)]; o.head=q(41); o.hand=q(45); return o; }
function mocPose(a,M,B){ mocAt(M.m,M.t,a.lefty,M); const mir=a.lefty?-1:1, ax=(y,s)=>V(-Math.cos(y)*s,0,Math.sin(y)*s), X=V(1,0,0);
  // index 1 is the racket side; the recorded player faces +z with the racket hand on -x (mirrored for a left-hander)
  B.P.set(0,0,0); B.C.set(0,.42,0); B.tY.set(0,1,0);
  B.rT.copy(ax(M.shY,mir)); B.fT.set(Math.sin(M.shY),0,Math.cos(M.shY)); B.rH.copy(ax(M.hpY,mir)); B.fH.set(Math.sin(M.hpY),0,Math.cos(M.hpY));
  const hw=a.hpW||.12, sw=a.fem?.162:.188; for(let i=0;i<2;i++){ const s=i?1:-1; B.hips[i].copy(B.rH).multiplyScalar(s*hw).setY(-.06); B.sh[i].copy(B.rT).multiplyScalar(s*sw).setY(.405);
    const leg=ik(B.hips[i],M.an[i],.43,.43,M.kn[i]); B.knees[i].mid.copy(leg.mid); B.knees[i].end.copy(leg.end); B.ankles[i].copy(leg.end); }
  B.elR.mid.copy(B.sh[1]).addScaledVector(M.uR,.29); B.elR.end.copy(B.elR.mid).addScaledVector(M.fR,.28); B.elL.mid.copy(B.sh[0]).addScaledVector(M.uL,.29); B.elL.end.copy(B.elL.mid).addScaledVector(M.fL,.28);
  a.headDir.copy(UP).applyQuaternion(M.hand); a.normal.set(0,0,1).applyQuaternion(M.hand); a.face=1; a.shY=a.zPrev=a.penY=a._qT1=a._qin=a.wPerp=null; a._pgO=0; if(a._hgO) a._hgO.set(0,0,0); if(a._hoff) a._hoff.set(0,0,0);
  a.celeO={k:0,Lh:M.t>=(M.fist==null?1e9:M.fist)?'fist':null};
  // a hand that carries the body lies flat on the floor: which way is down, and how far the wrist has bent to it
  const f=M.flat, k=f?smooth(clamp((M.t-f[0])/.14,0,1))*(1-smooth(clamp((M.t-f[1])/.16,0,1))):0; a.celeO.flat=k>0?{k,n:V(0,-1,0).applyQuaternion(M.body.clone().invert()),d:V(mir*.35,0,.94).applyQuaternion(M.body.clone().invert())}:null; }
function mocPlace(a,M){ a._mcOn=true; const Y=new T.Quaternion().setFromAxisAngle(UP,M.yaw), R=a.root; R.quaternion.copy(Y).multiply(M.body); R.position.copy(M.P).applyQuaternion(Y).add(M.at); R.updateMatrixWorld(true);
  if(M.fly&&M.t>M.fly.t0&&M.t<M.fly.t1){ const f=M.fly, p=wcFly(f,M.t); a.paddle.position.copy(R.worldToLocal(p.p)); a.paddle.quaternion.copy(R.quaternion).invert().multiply(p.q); a.paddle.updateMatrixWorld(true); } }
// the thrown racket: a true throw under gravity between the hand that lets go and the hand that catches, turning end over end
function wcFly(f,t){ const u=(t-f.t0)/(f.t1-f.t0), w=f.warp?f.warp(u):u, T_=f.T, h=w*T_, p=f.a.clone().lerp(f.b,w); p.y=f.a.y+(f.b.y-f.a.y)*w+4.905*h*(T_-h); const q=w<.2?f.qa.clone().slerp(f.qm,smooth(w/.2)):f.qm.clone().slerp(f.qb,smooth(clamp((w-.80)/.2,0,1))); q.premultiply(new T.Quaternion().setFromAxisAngle(f.ax,f.turns*Math.PI*2*w)); return {p,q}; }


// one entry per celebration: its motion, its moments (seconds), where the figure stands (spot), its cameras (eye) and its stage (sets)
//  cat: the moment the crowd answers; probe: the moments whose views must be clear; mid: the middle of the stage along the way the winner faces
const WC={
  flip:{moc:'flip',dur:3.75,rel:.52,cut:1.55,cat:2.15,land:1.42,fist:9,mid:-.62,probe:[0,2,3.5],more:[.85,1.54],spot:t=>t<1?[0,0]:[.1,-1.15],sets:['flag','beam'],snd:[['whoosh',.54,.5],['stomp',1.42,1],['impact',2.15,.5],['stomp',2.45,.6]]},
  kick:{moc:'kick',dur:4.35,cut:2.0,cat:1.28,hit:1.28,stomp:2.80,card:3.25,mid:.20,probe:[0,1.3,3.4],more:[.8,2.1],spot:t=>t<1?[0,-.7]:t<2?[0,-.1]:[.25,.2],sets:['balls','rack','beam'],snd:[['whoosh',.85,.6],['smash',1.28,1],['stomp',1.60,1],['stomp',2.24,.5],['stomp',2.80,.8]]},
  moon:{moc:'moon',dur:4.35,cut:1.4,cat:2.48,mid:-1.0,probe:[0,1.3,3.4],more:[.7,1.8],spot:t=>t<.5?[0,0]:t<1.35?[0,-1.0]:[0,-1.6],sets:['moon'],snd:[['whoosh',1.55,.5],['whoosh',1.85,.4],['stomp',2.48,1],['stomp',3.0,.5]]},
  wall:{moc:'wall',dur:4.32,cut:2.25,cat:3.46,card:3.45,flat:[.27,1.78],fist:2.3,mid:-.35,probe:[0,1.3,3.4],more:[.7,2.0],spot:t=>t<.5?[-.2,-.7]:t<2.4?[0,-.1]:[-.05,-.4],sets:['wall'],snd:[['stomp',.28,1],['whoosh',.5,.4],['stomp',1.96,.8],['whoosh',2.12,.4],['stomp',3.08,.6],['whoosh',2.80,.6],['stomp',3.50,.4]]}};
const wcOf=w=>{ const id=window.__WC||(paddleGear(w)||{}).fin; return id&&WC[id]&&(window.__WC||w!==0||accOwn({key:'fin',id,price:FIN_SHOP[id].price}))?id:null; };
// the thrown racket's way, from where the hand lets go to where it catches
function wcToss(pl,K,sd,now){ const mc=pl.mc, yaw=mc.yaw, snap=t=>{ mc.t=t; pl.pose(now,0,0); pl.root.updateMatrixWorld(true); return [pl.paddle.getWorldPosition(V()),pl.paddle.getWorldQuaternion(new T.Quaternion())]; };
  const A=snap(K.rel), B=snap(K.cat); mc.fly={t0:K.rel,t1:K.cat,T:1.18,a:A[0],b:B[0],qa:A[1],qb:B[1],ax:V(Math.sin(yaw+sd*.62),.0,Math.cos(yaw+sd*.62)),qm:new T.Quaternion().setFromAxisAngle(UP,yaw+sd*.62),turns:3}; mc.t=0; }
const wcBack=1.02;   // how far behind the starting spot the flip lands
// a point of the motion (x to the winner's left, z ahead) in the hall
const wcPt=(at,yaw,x,y,z)=>V(at.x+Math.cos(yaw)*x+Math.sin(yaw)*z,y,at.z-Math.sin(yaw)*x+Math.cos(yaw)*z);
function wcStart(id,w){ finPieces(); finAside(0); const K=WC[id], M=mocData(K.moc), pl=players[w]; pl.swing=pl.prep=pl.serve=pl.react=pl.jump=null; pl.ballInHand=null;
  const S=wcPlace(w,K), {at,yaw}=S, side=Math.sign(wcEye(K,at,yaw,S.sd,K.probe[2],S.tall,pl.lefty?-1:1).p.x); finAside(side,at.z);   // boards and neighbouring tables on the camera's side step out, as they do for the replay
  const mc=pl.mc={m:M,t:0,yaw,at,fly:null,fist:K.fist,flat:K.flat};
  if(K.rel!=null) wcToss(pl,K,S.sd,finClk());
  const nm=trS((($('n'+w)||{}).textContent||'').trim()).split(' · ')[0], W={id,K,w,mc,pl,yaw,at,sd:S.sd,near:S.tall,mx:pl.lefty?-1:1,lx:pl.lefty?-.126:.126,ev:{},name:!nm||nm==='나'||nm===trS('나')?'WINNER':nm}; try{ wcStage(W); }catch(e){ console.warn('[wc]',e); } return W; }
// where to stand and which way to face: the side with the clearest view for both cameras
function wcPlace(w,K){ const f=FWD[w], base=Math.atan2(f.x,f.z), up=stW()<stH(), mx=players[w].lefty?-1:1; let best=null;
  for(const tall of up?[1,.82,.68]:[0]) for(const d of [3.0,2.65]) for(const sd of mx<0?[-1,1]:[1,-1]) for(const o of [.95,1.35,.55]){ const at=V(0,0,f.z<0?d:-d), yaw=base+sd*o, eye=t=>wcEye(K,at,yaw,sd,t,tall,mx), c=K.probe.map(eye), pt=K.probe.map(t=>{ const q=K.spot(t); return h=>wcPt(at,yaw,q[0]*mx,h,q[1]); });
    let bad=0; for(const h of [.3,1.1,1.8]){ for(const i of [0,1,2]) if(finRay(c[i].p,pt[i](h))) bad+=2; const b=pt[2](h); if(finRay(b,V(b.x-Math.sin(yaw)*1.5,h,b.z-Math.cos(yaw)*1.5),1.5,.05)) bad+=.7; }
    for(const e of [...K.more.map(eye),...c]){ const dr=e.l.clone().sub(e.p).setY(0).normalize(); for(const [s,y] of [[-.62,-.1],[-.62,.3],[-.35,.1],[0,.1],[.35,.1],[.62,-.1],[.62,.3]]) if(finRay(e.p,e.p.clone().addScaledVector(dr.clone().applyAxisAngle(UP,s),3).setY(e.p.y+y*3),2.1,.03)) bad+=.4; }
    bad+=(o===.95?0:.2)+(d===3?0:.1)+(tall?(1-tall)*2:0); if(!best||bad<best.bad) best={at,yaw,sd,bad,tall}; }
  return best; }
// tall = 0 on a wide screen; on an upright phone how near the camera stands (1 = the full distance): nearer means a wider lens, for halls with little room
const wcFov=(f,k)=>Math.atan(Math.tan(f*Math.PI/360)/k)*360/Math.PI;
function wcEye(K,at,yaw,sd,a,tall,mx=1){ const dir=(an,d,h,o)=>V(o.x+Math.sin(yaw+sd*an)*d,h,o.z+Math.cos(yaw+sd*an)*d); return WC_EYE[K.moc](K,(x,y,z)=>wcPt(at,yaw,x*mx,y,z),dir,a,tall,sd*mx); }
const WC_EYE={
 flip(K,pt,dir,a,tall){ const b=pt(.126,0,-wcBack);
  if(a<K.cut){ const u=a/K.cut, m=pt(0,0,-.15-.62*smooth(clamp((a-.5)/.9,0,1))); return {p:dir(1.12-.22*u,tall?4.5*tall:3.10,.42,pt(0,0,-.4)),l:m.setY((tall?1.0:1.06)+.64*Math.sin(Math.PI*clamp((a-.50)/.95,0,1))),fov:tall?wcFov(54,tall):44+6*smooth(clamp((a-.55)/.35,0,1))}; }
  // one shot from the landing to the end: it starts wide enough for the racket in the air and eases in as it is caught
  const u=(a-K.cut)/(K.dur-K.cut), k=smooth(clamp((a-2.0)/.9,0,1)); return {p:dir(.36-.20*u,(tall?(4.9-.85*k)*tall:3.75-.20*k),.53,b),l:b.clone().setY(tall?1.40:1.36-.14*k),fov:tall?wcFov(52,tall):45-1.5*k}; },
 // low in front while the ball comes down and is kicked apart; then square on, for the foot on the ball and the name on the rack
 kick(K,pt,dir,a,tall,s){ const c=(e,f)=>smooth(clamp((a-e)/f,0,1)), k=c(.35,.7), b=c(1.72,.75), mix=(p,q)=>p+(q-p)*b, X=mix(-.08,.30), Z=mix(-.40,.20), z2=1-c(2.95,.7);
  return {p:dir(mix(.14,.18)-.02*a,mix(tall?4.6*tall:3.85,(tall?4.35*tall:3.60)+.25*z2),mix(.42,.58),pt(X,0,Z)),l:pt(mix(-.02-.18*k,.30),mix((tall?1.15:1.02)+.42*k-.42*c(1.42,.3),(tall?1.46:1.32)+.10*z2),Z),fov:mix(tall?wcFov(58,tall):50,tall?wcFov(54,tall):46)}; },
 // one take: beside the walk, then round to the front while the winner turns
 moon(K,pt,dir,a,tall,s){ const u=a/K.dur, k=smooth(clamp((a-1.30)/.95,0,1)), z=-.50-1.10*smooth(clamp(a/1.9,0,1)); return {p:dir(1.46-1.24*k-.06*u,tall?4.5*tall:3.60-.10*k,.48,pt(0,0,z)),l:pt(-.02*k,(tall?1.36:1.20)+.04*k,z),fov:tall?wcFov(52,tall):44}; },
 wall(K,pt,dir,a,tall,s){ const b=smooth(clamp((a-2.0)/.75,0,1)), mix=(p,q)=>p+(q-p)*b, X=tall?-.12*(1-b):0; return {p:dir(mix(.24,.05)-.03*a-.10*smooth(clamp((a-3.3)/.6,0,1)),mix(tall?4.75*tall:3.60,tall?4.45*tall:3.55),mix(.50,.80),pt(-.10+X,0,mix(-.3,-.45))),l:pt(mix(-.10,-.05)+X,mix(tall?1.34:1.22,tall?1.46:1.36),mix(-.3,-.45)),fov:tall?wcFov(55,tall):47}; } };
function wcCam(W,a,tall){ a=Math.min(W.mc.t,a); const s=wcEye(W.K,W.at,W.yaw,W.sd,a,tall?W.near||1:0,W.mx); if(W.S){ W.S.wall.rotation.y=Math.atan2(s.p.x-W.S.g.position.x,s.p.z-W.S.g.position.z)-W.yaw; if(W.S.wx){ W.S.wx.rotation.y=W.S.wall.rotation.y; if(W.id==='moon'){ const q=s.l.clone().sub(W.S.g.position).applyAxisAngle(UP,-W.yaw); W.S.wx.position.set(q.x,0,q.z); } } } camera.fov=s.fov; camera.position.copy(s.p); camera.lookAt(s.l); camera.updateProjectionMatrix(); }

// ---- the stage: the hall goes dark round one pool of light, then a flag with the winner's name drops and paper flies ----
const WC_T={value:0}, WC_G='float h(float n){ return fract(sin(n*91.7)*43758.5453); }\n';
function wcMat(vs,fs,U,o={}){ return new T.ShaderMaterial({uniforms:{t:WC_T,...U},vertexShader:WC_G+vs,fragmentShader:WC_G+fs,transparent:true,depthWrite:false,toneMapped:false,...o}); }
const WC_RIM=new T.Vector3(.62,.76,1.);
const wcHex=(c,k=1)=>{ const a=hexRgb(c); return new T.Vector3(a[0]*k/255,a[1]*k/255,a[2]*k/255); };
// half a ring behind the winner, going on straight to both sides: seen from the camera's side it covers the whole hall
function wcWall(){ const P=[], I=[], pt=[[16,0]]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI; pt.push([Math.cos(a)*2.62,-Math.sin(a)*2.62]); } pt.push([-16,0]); pt.forEach(([x,z],i)=>{ P.push(x,-7,z,x,12,z); if(i){ const q=i*2; I.push(q-2,q-1,q,q-1,q+1,q); } }); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); return g; }
function wcStage(W){ let S=WC.stage; if(!S){ S=WC.stage={g:new T.Group()}; scene.add(S.g); const add=(geo,m,o)=>{ const q=new T.Mesh(geo,m); q.frustumCulled=false; q.renderOrder=o; q.raycast=()=>{}; S.g.add(q); return q; };
    S.U={dk:{value:0},dw:{value:0},da:{value:.6},fl:{value:0},sx:{value:1.85},c0:{value:V()},c1:{value:V()},c2:{value:V()},tc:{value:9},map:{value:null}};
    // everything beyond the ring darkens (a wall seen from inside), and the floor outside the pool of light with it
    const DK='const vec3 DC=vec3(.022,.030,.075); uniform float da;';
    S.wall=add(wcWall(),wcMat('varying vec2 q; void main(){ q=vec2(position.x>2.619?4.2-position.z*0.+position.x:position.x<-2.619?-4.2+position.x:atan(position.x,-position.z)*2.62,position.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',DK+`uniform float dw; uniform float fl; uniform float tc; uniform float t; varying vec2 q;
      void main(){ vec3 c=DC; float a=da*dw; if(fl>.5&&tc>0.&&tc<8.&&q.y>.95&&q.y<1.75){ vec2 g=q*vec2(5.,6.), id=floor(g), f=fract(g)-.5; float r=h(id.x*3.1+id.y*17.7), k=floor(tc*2.2+r*7.), on=step(.83,h(r*31.+k*1.7)), u=fract(tc*2.2+r*7.), s=on*smoothstep(0.,.06,u)*smoothstep(.30,.08,u); vec2 o=f-(vec2(h(r+k),h(r*2.+k))-.5)*.5; float d=length(o/vec2(5.,6.)), w=smoothstep(.030,.012,d)+.35*smoothstep(.10,.0,d); a=mix(a,1.,s*min(w,1.)); c=mix(c,vec3(.93,.96,1.),s*min(w,1.)); } gl_FragColor=vec4(c,a); }`,{dw:S.U.dw,da:S.U.da,fl:S.U.fl,tc:S.U.tc},{side:T.DoubleSide,depthWrite:true}),20);
    S.lid=add(new T.PlaneGeometry(40,40).rotateX(Math.PI/2),wcMat('void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',DK+'uniform float dk; void main(){ gl_FragColor=vec4(DC,da*dk); }',{dk:S.U.dk,da:S.U.da},{side:T.DoubleSide,depthWrite:true}),20);
    S.pool=add(new T.PlaneGeometry(12,12).rotateX(-Math.PI/2),wcMat('varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',DK+'uniform float dk; varying vec2 q; void main(){ float r=length(q), e=smoothstep(1.92,2.10,r), i=smoothstep(2.05,.2,r); vec4 d=vec4(DC,da*dk*e); vec3 L=vec3(1.); float a=.10*i*dk*(1.-e); gl_FragColor=vec4(mix(L,d.rgb,e),mix(a,d.a,e)); }',{dk:S.U.dk,da:S.U.da},{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),21); S.pool.position.y=.006;
    { const n=40, P=[], I=[]; for(let i=0;i<=n;i++){ const a=i/n*Math.PI*2, c=Math.cos(a), s=Math.sin(a); P.push(c*2.0,0,s*2.0,c*.35+.0,7.5,s*.35-1.2); if(i){ const q=i*2; I.push(q-2,q-1,q,q-1,q+1,q); } } const b=new T.BufferGeometry(); b.setAttribute('position',new T.Float32BufferAttribute(P,3)); b.setIndex(I);
      S.beam=add(b,wcMat('varying float y; varying float e; void main(){ y=position.y; vec4 v=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z+y*.16)); e=abs(dot(n,normalize(v.xyz))); gl_Position=projectionMatrix*v; }','uniform float dk; varying float y; varying float e; void main(){ gl_FragColor=vec4(vec3(.62,.72,1.),dk*.085*smoothstep(.0,.75,e)*smoothstep(0.,2.6,y)); }',{dk:S.U.dk},{side:T.BackSide,blending:T.AdditiveBlending}),23); }
    S.add=add; S.made={}; }
  const k=wcKit(W.w); S.U.c0.value.copy(wcHex(k.a)); S.U.c1.value.copy(wcHex(k.b)); S.U.c2.value.copy(wcHex(k.c));
  const K=W.K, F=V(Math.sin(W.yaw),0,Math.cos(W.yaw)); S.g.position.set(W.at.x,0,W.at.z).addScaledVector(F,K.mid); S.g.rotation.y=W.yaw; S.g.visible=true; W.tall=stW()<stH(); W.F=F; W.S=S;
  { const o=wcPt(W.at,W.yaw,0,1,K.mid-1.6), h=finRay(o,o.clone().setY(9),5,.4); W.H=h?1+h.distance:0; S.lid.visible=W.H>0&&W.H<5.5; S.lid.position.y=W.H-.05; }
  S.U.fl.value=VEN.crowds&&VEN.crowds[VEN.cur]?1:0; S.U.tc.value=9; S.U.dk.value=0; S.U.da.value=.6;
  // the pieces of this celebration: made the first time they are needed, the others put away
  for(const n of Object.keys(S.made)) if(!K.sets.includes(n)) for(const q of S.made[n]) q.visible=false;
  S.beam.visible=K.sets.includes('beam'); S.wall.visible=true;
  for(const n of K.sets) if(WC_SET[n]){ if(!S.made[n]){ const L=S.made[n]=[], add=S.add; WC_SET[n].make(S,(g,m,o,to)=>{ const q=add(g,m,o); if(to) to.add(q); L.push(q); return q; }); } for(const q of S.made[n]) q.visible=true; WC_SET[n].set(S,W,k); } }
// where and when the feet come down on the moonwalk (seconds, left, ahead)
const WC_STEPS=[[.06,-.08,-.18],[.42,.09,-.62],[.80,-.03,-1.08],[1.16,.08,-1.52],[1.42,.0,-1.60],[1.62,.0,-1.6],[1.92,.0,-1.6],[2.40,-.24,-1.57],[2.48,.16,-1.56]];
const WC_SET={
 flag:{ make(S,add){ wcFlagMesh(S,add); wcPaper(S,add); },
  set(S,W,k){ S.flag.position.x=S.bar.position.x=W.lx-W.sd*(W.tall?.30:.24); S.flag.scale.x=S.bar.scale.x=W.tall?.79:1; S.flag.rotation.y=S.bar.rotation.y=W.sd*.22; S.flag.position.y=Math.min(3.42,W.H?W.H-.07:9); S.flag.scale.y=S.flag.position.y/3.42; S.bar.position.y=S.flag.position.y; W.low=S.flag.scale.y<.93; wcFlagArt(S,W,k); S.U.sx.value=W.tall?1.02:1.85; },
  step(S,W,a){ S.flag.visible=S.bar.visible=a>=W.K.cut; } },
/*SETS*/};
// the kit's own colours: main, light and dark of the pair
function wcKit(w){ const k=kitShown(w), lum=c=>{ const a=hexRgb(c); return .3*a[0]+.59*a[1]+.11*a[2]; }; let a=k.base, b=k.trim||'#ffffff', c=k.band||b; if(lum(a)<46) [a,b]=[lum(b)>46?b:'#3b6fe0','#ffffff']; if(lum(a)>215) a=lum(b)<200?b:'#e5484d'; if(Math.abs(lum(a)-lum(b))<40) b='#ffffff'; const sat=c=>{ const q=hexRgb(c); return Math.max(...q)-Math.min(...q); };
  // the flag's cloth: a yellow or white shirt gets the pair's deeper colour behind it, so the cloth never turns olive or grey
  let f=a, e=a; if(sat(a)<40){ f='#3a5bc7'; e='#f6f4ee'; } if(sat(a)>=40&&lum(a)>140){ f=[c,b,k.accent,k.band].find(q=>/^#/.test(q||'')&&sat(q)>=40&&lum(q)<130)||'#3a5bc7'; } return {a,b,c,f,e}; }
function wcFlagMesh(S,add){ S.H=3.36; S.Wd=2.75; const g=new T.PlaneGeometry(S.Wd,S.H,28,60).translate(0,-S.H/2,0);
  S.flag=add(g,wcMat(`uniform float tc; varying vec2 u; varying float sh; varying float roll;
    float wv(vec2 q,float a){ float d=clamp(q.y/3.36,0.,1.); return a*(.35+d)*(sin(q.x*3.1+q.y*1.7-tc*5.)*.045+sin(q.x*7.3-q.y*1.1+tc*3.1)*.016)+.028*d*sin(q.x*4.6+1.2); }
    void main(){ u=uv; vec3 p=position; float y=-p.y, e=clamp(tc/.34,0.,1.), len=3.36*(e*e*(3.-2.*e))+.10*exp(-max(0.,tc-.34)*7.)*sin(max(0.,tc-.34)*26.)*step(.34,tc), a=.85+2.6*exp(-tc*2.2);
      roll=step(len,y); float o=max(0.,y-len), R=.055; if(o>0.){ float th=min(o/R,40.); p.y=-len-R*sin(min(th,1.57))+0.; p.z+=R*(1.-cos(th)); p.y=-len-R*sin(th); }
      vec2 q=vec2(p.x,min(y,len)); float z=wv(q,a), zx=(wv(q+vec2(.03,0.),a)-z)/.03, zy=(wv(q+vec2(0.,.03),a)-z)/.03; p.z+=z; sh=clamp(.5-zx*1.15+zy*.35,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    `uniform sampler2D map; varying vec2 u; varying float sh; varying float roll; void main(){ if(roll<.5&&u.y<.045*abs(fract(u.x*9.)*2.-1.)) discard; vec3 c=texture2D(map,roll>.5?vec2(.5,.04):u).rgb; float b=smoothstep(.30,.36,sh)*.18+smoothstep(.56,.64,sh)*.14; c*=.76+b; c+=smoothstep(.72,.80,sh)*.05; c*=1.-.35*roll; gl_FragColor=vec4(c,1.); }`,{tc:S.U.tc,map:S.U.map},{side:T.DoubleSide,transparent:false,depthWrite:true}),24); S.flag.position.set(0,3.42,-1.72);
  // the bar it hangs from, on two ropes
  const P=[], I=[], box=(x,y,w,h)=>{ const o=P.length/3; for(const [a,b,z] of [[0,0,0],[1,0,0],[1,1,0],[0,1,0]]) P.push(x+a*w,y+b*h,z); I.push(o,o+1,o+2,o,o+2,o+3); }; box(-1.52,-.035,3.04,.08); box(-1.60,-.055,.09,.12); box(1.51,-.055,.09,.12); box(-1.21,.04,.022,8); box(1.19,.04,.022,8); const b=new T.BufferGeometry(); b.setAttribute('position',new T.Float32BufferAttribute(P,3)); b.setIndex(I); S.bar=add(b,wcMat('varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }','varying float y; void main(){ gl_FragColor=vec4(y>.012&&y<.06?vec3(.62,.66,.78):vec3(.27,.30,.42),1.); }',{},{side:T.DoubleSide,transparent:false,depthWrite:true}),24); S.bar.position.set(0,3.42,-1.70); }
function wcFlagArt(S,W,k){ const c=S.cv||(S.cv=document.createElement('canvas')), w=c.width=1024, h=c.height=1251, x=c.getContext('2d'), M=(a,b,t)=>{ const A=hexRgb(a), B=hexRgb(b); return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`; };
  const dk=M(k.f,'#080c1e',.86), mid=M(k.f,'#080c1e',.66), el=M(k.f,'#080c1e',.40), hi=k.e, wt='#f6f4ee';
  x.fillStyle=dk; x.fillRect(0,0,w,h);
  // rays opening from behind the winner
  x.save(); x.beginPath(); x.rect(0,0,w,h); x.clip(); x.translate(w/2,h*.62); x.fillStyle=mid; for(let i=0;i<16;i++){ const a=i/16*Math.PI*2+.098; x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(a)*1700,Math.sin(a)*1700); x.lineTo(Math.cos(a+Math.PI/16)*1700,Math.sin(a+Math.PI/16)*1700); x.fill(); }
  x.setTransform(1,0,0,1,0,0); { const g=x.createRadialGradient(w/2,h*.62,60,w/2,h*.62,540); g.addColorStop(0,'rgba(6,9,24,.86)'); g.addColorStop(.55,'rgba(6,9,24,.62)'); g.addColorStop(1,'rgba(6,9,24,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }   // darker right behind the winner, so the shirt stands off the cloth
  x.restore(); x.strokeStyle=el; x.lineWidth=5; x.strokeRect(62,66,w-124,h-218);
  // striped edges and a small crest over the name: two crossed rackets with a line to each side
  for(const L of [0,1]){ x.save(); x.beginPath(); x.rect(L?w-46:0,48,46,h-182); x.clip(); x.fillStyle=mid; x.fillRect(L?w-46:0,48,46,h-182); x.fillStyle=hi; for(let y=0;y<h+80;y+=64){ x.beginPath(); const a=L?w-46:0, d=L?-1:1, c=L?w:0; x.moveTo(c,y); x.lineTo(c+d*46,y+46); x.lineTo(c+d*46,y+74); x.lineTo(c,y+28); x.fill(); } x.restore(); }
  if(!W.low){ const cy=100; for(const q of [-1,1]){ x.save(); x.translate(w/2,cy+4); x.rotate(q*.72); x.fillStyle=wt; x.fillRect(-6,-4,12,54); x.beginPath(); x.ellipse(0,-26,25,28,0,0,7); x.fill(); x.fillStyle=q<0?dk:hi; x.beginPath(); x.ellipse(0,-28,19,21,0,0,7); x.fill(); x.restore(); } x.fillStyle=wt; x.beginPath(); x.arc(w/2,cy-46,9,0,7); x.fill(); x.fillStyle=hi; for(const q of [-1,1]){ x.beginPath(); x.moveTo(w/2+q*86,cy-3); x.lineTo(w/2+q*330,cy-3); x.lineTo(w/2+q*316,cy+5); x.lineTo(w/2+q*86,cy+5); x.fill(); } }
  // the name, one line, as large as it fits
  x.fillStyle=hi; x.fillRect(0,0,w,34); x.fillRect(0,h-120,w,120); x.fillStyle=wt; x.fillRect(0,40,w,8); x.fillRect(0,h-134,w,8);
  const nm=W.name; x.textAlign='center'; x.textBaseline='middle'; let z=188; do{ x.font=`400 ${z}px "MapleTT","Noto Sans KR",sans-serif`; z-=6; }while(x.measureText(nm).width>w-120&&z>60); x.lineJoin='round'; x.lineWidth=30; x.strokeStyle=dk; x.strokeText(nm,w/2,h*(W.low?.145:.212)); x.fillStyle=wt; x.fillText(nm,w/2,h*(W.low?.145:.212));
  if(!S.U.map.value){ const t=S.U.map.value=new T.CanvasTexture(c); t.anisotropy=8; } S.U.map.value.needsUpdate=true; }
// paper from two cannons: every sheet and streamer is moved in the vertex shader
function wcPaper(S,add){ const N=230, g=new T.InstancedBufferGeometry(), b=new T.PlaneGeometry(1,1); g.index=b.index; g.attributes.position=b.attributes.position; g.attributes.uv=b.attributes.uv; const sd=new Float32Array(N*4), R=(q=>()=>{ q=q+0x6D2B79F5|0; let t=Math.imul(q^q>>>15,1|q); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; })(7); for(let i=0;i<N*4;i++) sd[i]=R(); g.setAttribute('sd',new T.InstancedBufferAttribute(sd,4)); g.instanceCount=N;
  const FLY=`uniform float sx; vec3 fly(float a,float side,vec3 r,float back){ float k=1.7+r.x*.9; vec3 v=vec3(-side*(-1.7+3.9*r.y),3.6+8.4*r.z,(r.x-.35)*4.8); float e=(1.-exp(-k*a))/k; vec3 p=vec3(side*sx,.12,-.95)+v*e; float g=1.55+.7*r.y; p.y-=g*(a-e); p.z-=back*(1.-smoothstep(1.35,1.95,abs(p.x)))*smoothstep(1.2,1.9,p.y); return p; }\n`;
  const COL='uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; vec3 pick(float n){ return n<.42?c0:n<.72?vec3(.96,.955,.93):n<.88?c1:c2; }\n';
  S.paper=add(g,wcMat(FLY+COL+`attribute vec4 sd; uniform float tc; varying vec3 vC; void main(){ float side=sd.x<.5?-1.:1., a=max(0.,tc-sd.y*.07); vec3 r=vec3(h(sd.x+1.),h(sd.y+2.),sd.z), p=fly(a,side,r,2.6);
      float th=a*(5.+7.*sd.w)+sd.z*6.28, ph=a*(2.+3.*sd.x)+sd.w*6.28; p.x+=.10*sin(ph)*min(a,1.); p.z+=.08*cos(ph*1.1)*min(a,1.); float down=step(p.y,.012); p.y=max(p.y,.012); vec2 s=vec2(.050+.022*sd.w,.034+.014*sd.x);
      vec3 X=vec3(cos(ph),0.,sin(ph)), n0=vec3(0.,1.,0.), Z=vec3(-sin(ph),0.,cos(ph)), Y=Z*cos(th)+n0*sin(th); if(down>.5) Y=Z; p+=X*position.x*s.x+Y*position.y*s.y; vec3 n=normalize(cross(X,Y)); float l=abs(n.y*.65+n.z*.55);
      vC=pick(sd.w)*(l>.55?1.:l>.25?.84:.66); gl_Position=(tc<=0.||tc>8.)?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.); }`,'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }',{tc:S.U.tc,sx:S.U.sx,c0:S.U.c0,c1:S.U.c1,c2:S.U.c2},{side:T.DoubleSide,transparent:false,depthWrite:true}),25);
  const M=14, n=34, P=[], A=[], I=[]; for(let m=0;m<M;m++){ const o=P.length/3, r=[R(),R(),R()]; for(let i=0;i<=n;i++) for(const s of [-1,1]){ P.push(i/n,s,m%2?1:-1); A.push(...r,m/M); } for(let i=0;i<n;i++){ const q=o+i*2; I.push(q,q+1,q+2,q+1,q+3,q+2); } }
  const s=new T.BufferGeometry(); s.setAttribute('position',new T.Float32BufferAttribute(P,3)); s.setAttribute('sd',new T.Float32BufferAttribute(A,4)); s.setIndex(I);
  S.ribbon=add(s,wcMat(FLY+COL+`attribute vec4 sd; uniform float tc; varying vec3 vC; vec3 at(float f,float side){ float a=max(0.,tc-f*(.05+.46*tc)*(.55+.75*h(sd.w*37.))); vec3 p=fly(a,side,vec3(sd.x*.9,.40+sd.y*.56,.05+sd.z*.72),0.); float c=tc*5.+f*13.+sd.w*20., w=.062*min(1.,a*5.); p+=vec3(cos(c),sin(c)*.35,sin(c))*w; p.z-=2.2*step(sx,1.5); p.y=max(p.y,.015); return p; }
      void main(){ float f=position.x; vec3 p=at(f,position.z), d=at(min(1.,f+.03),position.z)-at(max(0.,f-.03),position.z); vec4 v=modelViewMatrix*vec4(p,1.); vec3 dv=(modelViewMatrix*vec4(d,0.)).xyz; vec2 nn=normalize(vec2(-dv.y,dv.x)+1e-5); float tw=cos(tc*7.+f*15.+sd.w*20.); v.xy+=nn*position.y*.024*(.35+.65*abs(tw))*(1.-.75*f*f)*smoothstep(0.,.10,tc); vC=pick(fract(sd.w*3.7))*(tw>0.?1.:.74); gl_Position=(tc<=0.||tc>8.)?vec4(2.,2.,2.,1.):projectionMatrix*v; }`,'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }',{tc:S.U.tc,sx:S.U.sx,c0:S.U.c0,c1:S.U.c1,c2:S.U.c2},{side:T.DoubleSide,transparent:false,depthWrite:true}),25); }

function wcStep(W,a){ const K=W.K, S=W.S, E=W.ev; W.mc.t=Math.min(a,K.dur); W.pl.pos.set(W.at.x,0,W.at.z).add(V(W.mc.P?W.mc.P.x:0,0,W.mc.P?W.mc.P.z:0).applyAxisAngle(UP,W.yaw)); W.pl.vel.set(0,0,0); W.pl.move=null;
  if(S){ S.U.dk.value=smooth(clamp(a/.30,0,1)); S.U.dw.value=S.U.dk.value*(1-.30*smooth(clamp((a-K.cat)/.25,0,1))); S.U.tc.value=Math.max(0,a-K.cat-.02); CEL_U.olC.value.set(.055,.06,.085).lerp(WC_RIM,S.U.dk.value); for(const n of K.sets) if(WC_SET[n]&&S.made[n]) WC_SET[n].step(S,W,a); }
  const p=W.pl.pos; K.snd.forEach(([n,t,v],i)=>{ if(!E[i]&&a>=t){ E[i]=1; try{ sound(n==='smash'?'impact':n,n==='whoosh'?{side:W.w,p,power:v}:{p,v}); }catch(e){} } });
  if(!E.cat&&a>=K.cat){ E.cat=1; VEN.cheer=performance.now()/1000; }
  if(a>=K.dur) wcHide(W); }
function wcHide(W){ if(W&&W.S) W.S.g.visible=false; }
function wcEnd(W){ if(!W) return; finAside(0); CEL_U.olC.value.set(.055,.06,.085); W.pl.mc=null; wcHide(W); }
