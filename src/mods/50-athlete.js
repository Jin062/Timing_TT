// Skinned players. The game's own Athlete class still decides everything about how a player moves, holds the racket and
// serves; its simple parts are only no longer drawn. After every update the joints it worked out are handed to a skinned
// body (public/models, packed by tools/athletes.py), whose bones are put in the same place. If a model cannot be loaded
// the old figure stays, so a match never depends on it.
const SKN={on:true,dir:'models/',cache:new Map(),ready:new Map(),LEG:.861,ARM:.573,
  white(){ return SKN.wt||(SKN.wt=canvasTex(4,4,(x,W,H)=>{ x.fillStyle='#fff'; x.fillRect(0,0,W,H); })); },
  hand:[-.10,.4],
  slots:['Trim','Cap','Frame']};
const sknQ=()=>new T.Quaternion(), SKN_M=new T.Matrix4();

// ---- loading
const sknDir=()=>SKN.dir+(SET.quality==='low'||(SET.quality==='mid'&&(COARSE||LOW_HW))?'low/':'');
function sknLoad(file){ const name=file.split('/').pop(), dir=file.slice(0,-name.length);
  if(!SKN.cache.has(file)) SKN.cache.set(file,(async()=>{
    const r=await fetch(file+'.bin'); if(!r.ok) throw new Error('model '+name+' '+r.status);
    const b=await r.arrayBuffer(), dv=new DataView(b); if(dv.getUint32(0)!==0x54544131) throw new Error('model '+name+': not a TTA1 file');
    const hl=dv.getUint32(4,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,hl))), o0=8+hl, [lo,hi]=h.range, parts={};
    for(const k in h.parts){ const p=h.parts[k], g=new T.BufferGeometry(), n=p.n, q=new Uint16Array(b,o0+p.p,n*3), P=new Float32Array(n*3), u=new Int16Array(b,o0+p.uv,n*2), U=new Float32Array(n*2);
      for(let i=0;i<n*3;i++) P[i]=lo+(hi-lo)*q[i]/65535;
      for(let i=0;i<n*2;i++) U[i]=u[i]/32767*p.us;
      g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('uv',new T.BufferAttribute(U,2));
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o0+p.nm,n*4),4,true));
      g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o0+p.j,n*4),4)); g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o0+p.w,n*4),4,true));
      g.setAttribute('shade',new T.BufferAttribute(new Uint8Array(b,o0+p.o,n*2),2)); g.setIndex(new T.BufferAttribute(new Uint16Array(b,o0+p.x,p.i),1)); parts[k]=g; }
    const tex=f=>new T.TextureLoader().loadAsync(f).then(t=>{ t.anisotropy=4; t.flipY=true; return t; });
    const [skin,eye]=name.includes('@')?[]:await Promise.all([tex(file+'.jpg'),SKN.eye||(SKN.eye=tex(dir+'eye.jpg'))]);
    const M={file,name,h,parts,skin,eye}; SKN.ready.set(file,M); return M; })().catch(e=>{ SKN.cache.delete(file); throw e; }));
  return SKN.cache.get(file); }

// ---- surfaces: the hall's own lights, dimmed where the body shades itself, light bleeding through skin, strands in the hair
function sknMat(kind,map,pal,flip,sock,gain,press){ const hair=kind==='hair';
  const low=SET.quality==='low', m=new (low?T.MeshLambertMaterial:T.MeshStandardMaterial)({map:map||null,color:0xffffff});
  if(!low){ m.roughness={skin:.56,eyes:.18,plain:.62,hair:.72}[kind]||.78; m.metalness=0; }
  if(/^(shirt|sleeve|shorts|plain|hair)/.test(kind)) m.side=T.DoubleSide;
  m.onBeforeCompile=s=>{ if(pal) s.uniforms.pal={value:pal}; if(flip) s.uniforms.flipU=flip; if(sock) s.uniforms.sock=sock; s.uniforms.gain=gain; if(press) s.uniforms.press=press;
    s.vertexShader='attribute vec2 shade; varying vec2 vShade;'+(flip?'uniform float flipU;':'')+(hair?'varying vec2 vHair; uniform float press;':'')+(sock?'uniform vec2 sock;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+(hair?'\n transformed-=normal*(shade.y/255.*.045*press);':sock?'\n if(position.y>.075&&sock.x>1.) transformed=vec3(position.x,.075+(position.y-.075)*sock.x,position.z)+normal*.012*smoothstep(.1,.3,position.y*sock.x);':'')).replace('#include <project_vertex>','#include <project_vertex>'+(kind==='shirt'?'\n if(position.y<1.12){ vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,.03,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }':'')).replace('#include <uv_vertex>','#include <uv_vertex>\n vShade=vec2(shade.x/255.,shade.y);'+(flip?' if(flipU>.5) vUv.x=2.-vUv.x;':'')+(hair?' vHair=uv;':''));
    let f=s.fragmentShader.replace('#include <aomap_fragment>',`{ float ao=vShade.x; float up=.5+.5*normal.y;
      ${kind==='skin'?'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.35,.5,.15))),diffuseColor.rgb,.80)*vec3(1.,1.02,1.05); vec3 dim=pow(vec3(ao),vec3(.7,.95,1.05));':'vec3 dim=vec3(.1+.9*ao);'}
      reflectedLight.indirectDiffuse*=dim*${kind==='skin'?'1.75':kind==='plain'?'1.2':'1.25'}; reflectedLight.directDiffuse*=mix(vec3(.42),vec3(1.),dim); ${low?'':'reflectedLight.directSpecular*=ao;'}
      float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.68,1.)*rim*ao*(.3+.7*up)*${kind==='eyes'?'0.':'.42'};
      reflectedLight.indirectDiffuse*=gain; reflectedLight.directDiffuse*=gain; ${low?'':'reflectedLight.directSpecular*=gain;'} }`);
    if(kind==='shirt'||kind.startsWith('sleeve')) f=f.replace('#include <map_fragment>',`if(vShade.y${kind==='shirt'?'>=':'<'}140.5) discard;\n#include <map_fragment>`);     // the seam of the sleeve
    if(sock) f=f.replace('#include <map_fragment>',`if(1.-vUv.y>sock.y) discard;\n#include <map_fragment>`);
    if(pal) f=f.replace('#include <color_fragment>',`#include <color_fragment>\n diffuseColor.rgb=pal[int(vShade.y+.5)];`);
    if(hair) f=f.replace('#include <color_fragment>',`#include <color_fragment>
      #define RND(q) fract(sin((q)*91.7)*4375.85)
      float strand; { float v=vHair.y, lock=floor(vHair.x), card=step(40.,vHair.x), cap=step(20.,vHair.x)*(1.-card);      // pieces: godot/tools/blender/hair.py
        float x=(vHair.x-lock)*mix(26.,17.,card)+lock*mix(26.,7.,card), i=floor(x), fine=clamp(1.3-fwidth(x),0.,1.); 
        float r=mix(.5,RND(i),fine), e=abs(fract(vHair.x)*2.-1.);
        if(card>.5&&v>1.02-.38*r-.42*e*sqrt(e)) discard; if(cap>.5&&v<.045*r) discard;
        float w=x*2.3+7.*r, j=floor(w), fr=w-j; fr=fr*fr*(3.-2.*fr); strand=mix(.5,mix(RND(j),RND(j+1.),fr),clamp(1.2-fwidth(w)*.7,0.,1.));
        diffuseColor.rgb*=(.62+.62*strand)*(.98+.10*RND(lock+3.)*card)*mix(.72+.5*mix(.5,RND(i*.37+floor(v*70.+9.*RND(i+.5))),fine),mix(.88,1.06,smoothstep(0.,.6,v)),1.-cap*step(.0,v)); }`);
    if(hair&&!low) f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { vec3 q1=dFdx(-vViewPosition), q2=dFdy(-vViewPosition), tg=q1*dFdy(vHair.x)-q2*dFdx(vHair.x); float tl=length(tg);      // light runs across the strands as a band
        if(tl>1e-9&&vHair.x>40.){ tg=normalize(tg/tl); if(dot(tg,normal)<0.) tg=-tg; vec3 H=normalize(directionalLights[0].direction+normalize(vViewPosition)); float up=saturate(dot(normal,directionalLights[0].direction)*1.4+.2);
          float a=dot(normalize(tg+normal*(.10*strand-.08)),H), c=dot(normalize(tg+normal*(.24*strand+.05)),H); a=sqrt(max(0.,1.-a*a)); c=sqrt(max(0.,1.-c*c));
          reflectedLight.directSpecular+=directionalLights[0].color*up*(vec3(.020)*pow(a,70.)+diffuseColor.rgb*.30*pow(c,16.))*(.35+strand); } }
      #endif`);
    s.fragmentShader='varying vec2 vShade; uniform float gain;'+(hair?'varying vec2 vHair;':'')+(pal?'uniform vec3 pal['+SKN.slots.length+'];':'')+(sock?'uniform vec2 sock;':'')+'\n'+f; };
  m.customProgramCacheKey=()=>'skn'+kind.replace(/[RL]$/,'')+(low?'l':'')+(pal?'p':'')+(flip?'f':''); return m; }

// ---- the body
const sknFrame=(a,n,out)=>{ // x = a, z = the part of n across a
  const x=a.clone().normalize(), z=n.clone().addScaledVector(x,-n.dot(x)); if(z.lengthSq()<1e-10) z.set(.3,.8,.5).cross(x).negate(); z.normalize();
  return (out||sknQ()).setFromRotationMatrix(SKN_M.makeBasis(x,z.clone().cross(x),z)); };
const sknAxis=(x,y,z,a)=>sknQ().setFromAxisAngle(new T.Vector3(x,y,z),a), sknStep=(a,b,v)=>{ v=clamp((v-a)/(b-a),0,1); return v*v*(3-2*v); };

class SkinBody{
  constructor(ath,M){
    this.a=ath; this.M=M; const h=M.h; this.id={}; h.bones.forEach((b,i)=>this.id[b]=i);
    this.par=h.parent; this.rest=h.rest.map(r=>new T.Vector3(...r)); this.P=this.rest.map(r=>r.clone()); this.D=this.rest.map(()=>sknQ());
    this.g=new T.Group(); this.g.name='skin'; this.give=new T.Vector3(); this.hold=0;
    const bones=this.rest.map(()=>new T.Bone()), self=this;
    this.sk=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
    this.sk.update=function(){ if(this.boneTexture&&self.dirty){ self.dirty=false; this.boneTexture.needsUpdate=true; } };      // boneMatrices are written by write()
    this.pal=SKN.slots.map(n=>new T.Color(...(h.colours[n]||[1,1,1]))); this.flip={value:0}; this.sock={value:new T.Vector2(1,1)}; this.press={value:0}; this.gain={value:ath.isPreview?.6:1};      // the locker and portrait lights are much stronger than a hall's
    this.mesh={};
    for(const k in M.parts) this.part(k,M.parts[k]);
    this.mats();
    const f=this.fing={}; for(const s of ['r','l']){ const d=this.jr('middle_01_'+s).sub(this.jr('hand_'+s)).normalize(), th=this.jr('index_01_'+s).sub(this.jr('pinky_01_'+s)); th.addScaledVector(d,-th.dot(d)).normalize(); f[s]=[d,th,d.clone().cross(th).multiplyScalar(s==='r'?-1:1)]; }
    this.batQ=sknFrame(f.r[0].clone().multiplyScalar(.62).addScaledVector(f.r[1],.78),f.r[2]).invert(); this.handQ=sknFrame(f.l[0],f.l[2]).invert();
    const L=(a,b)=>this.jr(a).distanceTo(this.jr(b)); this.leg=L('calf_r','thigh_r')+L('foot_r','calf_r'); this.armL=L('lowerarm_r','upperarm_r')+L('hand_r','lowerarm_r');
    this.mid0=this.jr('upperarm_l').add(this.jr('upperarm_r')).multiplyScalar(.5); this.hip0=this.jr('thigh_l').add(this.jr('thigh_r')).multiplyScalar(.5);
    this.chestQ=sknFrame(this.mid0.clone().sub(this.hip0),this.jr('upperarm_l').sub(this.jr('upperarm_r'))).invert(); }
  part(k,geo){ const o=new T.SkinnedMesh(geo,null); this.mesh[k]=o; o.bindMode='detached'; o.bind(this.sk,new T.Matrix4()); o.frustumCulled=false; o.castShadow=true; o.receiveShadow=false; o.raycast=()=>{}; o.userData.skn=true; this.g.add(o); }
  // another haircut (and the headband that fits over it): the parts of a <who>@<haircut> file
  cut(H){ const P=H?H.parts:this.M.parts; for(const k of ['hair','band']) if(P[k]){ if(this.mesh[k]) this.mesh[k].geometry=P[k]; else this.part(k,P[k]); } else if(this.mesh[k]&&!H) { this.g.remove(this.mesh[k]); this.mesh[k].material.dispose(); delete this.mesh[k]; } this.mats(); this.dress(); }
  jr(n){ return this.rest[this.id[n]].clone(); }
  mats(){ const M=this.M; this.q=SET.quality; for(const k in this.mesh){ const o=this.mesh[k], old=o.material;
      const n=null, g=this.gain; o.material=k==='skin'?sknMat('skin',M.skin,n,n,n,g):k==='eyes'?sknMat('eyes',M.eye,n,n,n,g):k==='plain'?sknMat('plain',n,this.pal,n,n,g):k==='hair'?sknMat('hair',n,n,n,n,g,this.press):sknMat(k,old&&old.map||SKN.white(),n,this.flip,k==='socks'?this.sock:n,g); if(old&&old.dispose) old.dispose(); } }
  // what the player wears: the same pictures the old figure had on
  dress(){ const a=this.a, m=a.m, put=(k,src)=>{ const mt=this.mesh[k].material, t=src.map||SKN.white(); if(t&&t.wrapS!==T.RepeatWrapping){ t.wrapS=T.RepeatWrapping; t.needsUpdate=true; }
      mt.map=t; mt.color.copy(src.color); if(mt.emissive&&src.emissive){ mt.emissive.copy(src.emissive); if(mt.emissiveMap!==src.emissiveMap){ mt.emissiveMap=src.emissiveMap; mt.needsUpdate=true; } mt.emissiveIntensity=src.emissiveIntensity; } };
    put('shirt',m.torso.material); put('sleeveR',m.sleeveR.material); put('sleeveL',m.sleeveL.material); put('shorts',m.shorts.material);
    put('socks',m.sockL.material); this.sock.value.set(a.sockLen>.5?1.5:1,a.sockLen<.2?.42:9); if(this.mesh.band){ put('band',a.bandMat); this.mesh.band.visible=!!(a.band&&a.band.visible); this.press.value=this.mesh.band.visible?1:0; }
    if(this.mesh.hair) this.mesh.hair.material.color.copy(a.hairMat.color); this.pal[0].copy(a.trimMat.color); if(a.look&&a.look.cap&&a.look.cap.col) this.pal[1].set(a.look.cap.col); if(a.look&&typeof a.look.visor==='string') this.pal[1].set(a.look.visor);
    this.g.visible=m.torso.visible; }
  fk(n){ const i=this.id[n], p=this.par[i]; this.P[i].copy(this.rest[i]).sub(this.rest[p]).applyQuaternion(this.D[p]).add(this.P[p]); }
  limb(a,b,c,target,pole){ const I=this.id, A=this.P[I[a]], r1=this.jr(b).sub(this.jr(a)), r2=this.jr(c).sub(this.jr(b)), l1=r1.length(), l2=r2.length(), d=target.clone().sub(A);
    const L=clamp(d.length(),Math.abs(l1-l2)+.02,(l1+l2)*.998); d.normalize(); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), q=pole.clone().addScaledVector(d,-pole.dot(d));
    if(q.length()>1e-4) q.normalize(); else q.set(0,0,-1);
    const B=A.clone().addScaledVector(d,x).addScaledVector(q,h), C=A.clone().addScaledVector(d,L), n1=q.clone().cross(d), n0=a.startsWith('thigh')?new T.Vector3(1,0,0):r1.clone().cross(r2);
    sknFrame(B.clone().sub(A),n1,this.D[I[a]]).multiply(sknFrame(r1,n0).invert()); sknFrame(C.clone().sub(B),n1,this.D[I[b]]).multiply(sknFrame(r2,n0).invert());
    this.P[I[b]].copy(B); this.P[I[c]].copy(C); }
  reach(s,wrist,Dh,pole){ const I=this.id, D=this.D, sg=s==='r'?-1:1, cl=I['clavicle_'+s]; this.fk('clavicle_'+s); const chest=D[I.spine_03];
    const sh=this.jr('upperarm_'+s).sub(this.jr('clavicle_'+s)).applyQuaternion(chest).add(this.P[cl]), to=wrist.clone().sub(sh).applyQuaternion(chest.clone().invert()).normalize();
    D[cl].copy(chest).multiply(sknAxis(0,1,0,clamp(to.x*sg<.6?-sg*to.z*.16:0,-.2,.2))).multiply(sknAxis(0,0,1,sg*clamp(to.y*.35+.12,-.17,.38)));
    this.fk('upperarm_'+s); this.limb('upperarm_'+s,'lowerarm_'+s,'hand_'+s,wrist,pole.clone().normalize().add(new T.Vector3(sg*.10,-.12,-.06).applyQuaternion(chest)));
    // the arm's turn about its own length grows from the shoulder to the elbow, so the sleeve does not wring
    { const u=I['upperarm_'+s], w=I['upswing_'+s], ax=this.jr('lowerarm_'+s).sub(this.jr('upperarm_'+s)).normalize(), q=chest.clone().invert().multiply(D[u]), t=2*Math.atan2(q.x*ax.x+q.y*ax.y+q.z*ax.z,q.w);
      D[w].copy(D[u]).multiply(sknQ().setFromAxisAngle(ax,-.85*Math.atan2(Math.sin(t),Math.cos(t)))); this.P[w].copy(this.P[u]); }
    // half of the wrist's roll belongs to the forearm
    const i=I['lowerarm_'+s], h=I['hand_'+s], ax=this.P[h].clone().sub(this.P[i]).normalize(), q=Dh.clone().multiply(D[i].clone().invert()); let tw=2*Math.atan2(q.x*ax.x+q.y*ax.y+q.z*ax.z,q.w); tw=Math.atan2(Math.sin(tw),Math.cos(tw));
    D[i].premultiply(sknQ().setFromAxisAngle(ax,tw*.5)); D[h].copy(Dh); }
  curl(s,Dh,am,thumb,close=SKN.hand[0]){ const f=this.fing[s], hinge=f[0].clone().cross(f[2]).normalize(), I=this.id;
    ['index','middle','ring','pinky'].forEach((n,j)=>{ let a=0; const side=sknQ().setFromAxisAngle(f[2],(s==='r'?1:-1)*close*[1,.25,-.5,-1.15][j]); for(let k=0;k<3;k++){ const b=n+'_0'+(k+1)+'_'+s; a+=am[j][k]; this.fk(b); this.D[I[b]].copy(Dh).multiply(side).multiply(sknQ().setFromAxisAngle(hinge,a)); } });
    let a=0; const inn=sknQ().setFromAxisAngle(f[2],(s==='r'?0:-1)*SKN.hand[1]); for(let k=0;k<3;k++){ const b='thumb_0'+(k+1)+'_'+s; a+=thumb*[.30,.55,.75][k]; this.fk(b); this.D[I[b]].copy(Dh).multiply(inn).multiply(sknQ().setFromAxisAngle(hinge,a*.6)).multiply(sknQ().setFromAxisAngle(f[0],a*(s==='r'?.5:-.5))); } }
  solve(dt){
    const a=this.a, I=this.id, D=this.D, P=this.P, g=this.g, V3=(x,y,z)=>new T.Vector3(x,y,z), left=!!a.lefty, J=a.joints;
    if(this.q!==SET.quality){ this.mats(); this.dress(); }
    g.position.set(a.pos.x,0,a.pos.z); g.rotation.y=Math.atan2(a.f.x,a.f.z); g.scale.x=left?-1:1; this.flip.value=left?1:0; g.updateMatrix();
    const inv=SKN_M.copy(g.matrix).invert().clone(), at=v=>v.clone().applyMatrix4(inv), dir=v=>{ const e=inv.elements; return V3(e[0]*v.x+e[4]*v.y+e[8]*v.z,e[1]*v.x+e[5]*v.y+e[9]*v.z,e[2]*v.x+e[6]*v.y+e[10]*v.z); };
    const j={}; for(const n in J) j[n]=at(J[n].position);
    const ax_=(q,x,y,z)=>dir(V3(x,y,z).applyQuaternion(q)), pq=a.paddle.quaternion, hq=a.m.head.quaternion, lq=a.hand3.L.palm.quaternion;
    const feet=[a.m.footL,a.m.footR].map(f=>{ const yw=f.rotation.y, td=V3(Math.sin(yw),0,Math.cos(yw)), p=at(f.position.clone().addScaledVector(td,-.05)); p.y-=.033; const t=dir(td); return {p,pitch:f.rotation.x,toe:sknAxis(0,1,0,Math.atan2(t.x,t.z))}; });
    // pelvis and chest: heights scaled to these legs, directions as in the original
    const hips=j.hiR.clone().add(j.hiL).multiplyScalar(.5), chst=j.shR.clone().add(j.shL).multiplyScalar(.5), hv=j.hiL.clone().sub(j.hiR), up=chst.clone().sub(hips).normalize();
    const chest=sknFrame(up,j.shL.clone().sub(j.shR)).multiply(this.chestQ), pel=I.pelvis;
    D[I.Root].identity(); P[I.Root].copy(this.rest[I.Root]);
    D[pel].copy(sknAxis(0,1,0,Math.atan2(-hv.z,hv.x))).multiply(sknAxis(1,0,0,Math.hypot(up.x,up.z)*.45)).multiply(sknAxis(0,0,1,clamp(Math.asin(clamp(hv.clone().normalize().y,-1,1)),-.3,.3)));
    let ratio=this.leg/SKN.LEG; { const lo=Math.min(1,ratio); ratio=lo+(ratio-lo)*sknStep(.68,.90,hips.y); }
    const hm=V3(hips.x,Math.min((hips.y-.05)*ratio+this.jr('foot_r').y,this.jr('thigh_r').y-.015),hips.z), qa=D[pel];
    const ax=ax_(pq,0,1,0).normalize(), nn=ax_(pq,0,0,1); nn.addScaledVector(ax,-nn.dot(ax)).normalize();
    const centre=at(a.paddle.position).addScaledVector(ax,.165), Dh=sknFrame(ax,nn).multiply(this.batQ), f=this.fing.r;
    const wr=centre.clone().addScaledVector(ax,-.118).sub(f[0].clone().multiplyScalar(.070).addScaledVector(f[2],.026).applyQuaternion(Dh));
    for(let pass=0;pass<2;pass++){
      P[pel].copy(this.jr('pelvis').sub(this.hip0).applyQuaternion(D[pel]).add(hm));
      for(const [n,k] of [['spine_01',.45],['spine_02',.8],['spine_03',1]]){ this.fk(n); D[I[n]].copy(qa).slerp(chest,k); }
      if(!pass){ const s3=P[I.spine_03], off=chst.clone().sub(this.mid0.clone().sub(this.jr('spine_03')).applyQuaternion(chest).add(s3)); let low=0;
        for(let k=0;k<2;k++){ const h=this.jr('thigh_l').sub(this.jr('thigh_r')).multiplyScalar(k?-.5:.5).add(hm), fx=h.x+off.x-feet[k].p.x, fz=h.z+off.z-feet[k].p.z, R=this.leg*.985; low=Math.max(low,h.y-feet[k].p.y-this.jr('foot_l').y-Math.sqrt(Math.max(.04,R*R-fx*fx-fz*fz))); }
        off.y=-Math.min(low,.14); const sr=this.jr('upperarm_r').sub(this.jr('spine_03')).applyQuaternion(chest).add(s3).add(off), to=wr.clone().sub(sr), over=to.length()-this.armL*.97;
        hm.add(off); this.give.lerp(over>0?to.normalize().multiplyScalar(Math.min(over,.32)):V3(0,0,0),1-Math.exp(-dt*70)); hm.add(this.give); } }
    this.fk('neck_01'); const hz=ax_(hq,0,0,1).normalize(), hx=ax_(hq,0,1,0).cross(hz).normalize(), hb=sknQ().setFromRotationMatrix(SKN_M.makeBasis(hx,hz.clone().cross(hx),hz));
    D[I.neck_01].copy(chest).slerp(hb,.45); this.fk('head'); D[I.head].copy(hb);
    this.reach('r',wr,Dh,j.elR.clone().addScaledVector(j.shR,-.5).addScaledVector(j.haR,-.5)); this.curl('r',Dh,[[.35,.30,.20],[.95,1.15,.7],[1.05,1.2,.75],[1.1,1.2,.8]],.55);
    // free arm: the original's gesture from this body's own shoulder; exactly the original's place while it holds the ball
    this.hold+=((a.serve?1:0)-this.hold)*.15; const md=a.vpose&&a.vpose.Lh||a.celeO&&a.celeO.Lh, fist=md==='fist'?1:0, cu=md==='grip'?1.1:md==='hip'?.7:a.serve&&!a.swing?.12+.58*(a._rx||0):GRIP.free.curl;
    const sl=this.jr('upperarm_l').sub(this.jr('spine_03')).applyQuaternion(chest).add(P[I.spine_03]), lw=j.haL.clone().sub(j.shL).multiplyScalar(this.armL/SKN.ARM).add(sl).lerp(j.haL,this.hold);
    const Dl=sknFrame(ax_(lq,0,1,0),ax_(lq,0,0,1)).multiply(this.handQ); this.reach('l',lw,Dl,j.elL.clone().addScaledVector(j.shL,-.5).addScaledVector(j.haL,-.5));
    { const c=clamp(cu*.62,a.serve&&!a.swing?.06:.34,1.1), k=c+(1.45-c)*fist; this.curl('l',Dl,[[k*.55,k*.8,k*.6],[k*.8,k,k*.7],[k*.98,k*1.05,k*.75],[k*1.12,k*1.1,k*.75]],fist?1.5:.2+.5*sknStep(.1,.4,c)); }
    for(let k=0;k<2;k++){ const s=k?'r':'l', F=feet[k], Df=F.toe.clone().multiply(sknAxis(1,0,0,F.pitch)), br=this.jr('ball_'+s), an=this.jr('foot_'+s), pv=F.pitch>=0?V3(br.x,0,br.z):V3(an.x,0,an.z);
      this.fk('thigh_'+s); const ank=pv.clone().sub(V3(an.x,0,an.z)).applyQuaternion(F.toe).add(F.p).add(an.clone().sub(pv).applyQuaternion(Df)), kn=(k?j.knR:j.knL).clone().addScaledVector(k?j.hiR:j.hiL,-.5).addScaledVector(F.p,-.5).normalize().add(V3(0,0,.25).applyQuaternion(F.toe));
      this.limb('thigh_'+s,'calf_'+s,'foot_'+s,ank,kn); D[I['foot_'+s]].copy(Df); this.fk('ball_'+s); D[I['ball_'+s]].copy(F.pitch>=0?F.toe:Df); }
    this.write();
    g.updateMatrix(); for(const [w,s2,on] of [[a.wbR,'r',a.wbR.visible],[a.wbL,'l',a.wbL.visible]]) if(on){ const e=P[I['lowerarm_'+s2]], h=P[I['hand_'+s2]]; limb(w,e.clone().lerp(h,.76).applyMatrix4(g.matrix),e.clone().lerp(h,.95).applyMatrix4(g.matrix),a.fem?.031:.036); } }
  write(){ const B=this.sk.boneMatrices, one=new T.Vector3(1,1,1), v=new T.Vector3(); for(let i=0;i<this.rest.length;i++){ v.copy(this.rest[i]).applyQuaternion(this.D[i]).negate().add(this.P[i]); SKN_M.compose(v,this.D[i],one).toArray(B,i*16); } this.dirty=true; }
  dispose(){ if(this.g.parent) this.g.parent.remove(this.g); this.sk.dispose(); for(const k in this.mesh) this.mesh[k].material.dispose(); }
}

// ---- in the game
function sknHide(a){ // the old parts stay in the scene (rules, shadows on the floor and pop-ups read them) but are on no layer. The racket, the shoes and the wristbands are still the original ones
  const keep=new Set([a.paddle,a.m.footL,a.m.footR,a.wbR,a.wbL]);
  a.root.traverse(o=>{ if(!(o.isMesh||o.isLine)||o.userData.skn||o.layers.mask===0) return; for(let p=o;p&&p!==a.root;p=p.parent) if(keep.has(p)) return; o.layers.mask=0; o.userData.sknHid=true; }); }
function sknShow(a){ a.root.traverse(o=>{ if(o.userData.sknHid){ o.layers.mask=1; o.userData.sknHid=false; } }); }
function sknWear(a,file,cut){ const key=file+'@'+cut; if(a.sknKey===key) return; a.sknKey=key;
  const put=(M,H)=>{ if(a.sknKey!==key) return; if(!a.skn||a.skn.M!==M){ if(a.skn) a.skn.dispose(); a.skn=new SkinBody(a,M); a.root.add(a.skn.g); a.sknN=0; } a.skn.cut(H); };
  const files=[file].concat(cut?[file+'@'+cut]:[]), now=files.map(f=>SKN.ready.get(f)); if(now.every(Boolean)){ put(...now); return; }
  Promise.all(files.map(sknLoad)).then(r=>put(...r)).catch(e=>{ console.warn('[skin]',e.message); if(a.sknKey===key) a.sknKey=null; }); }
CEL.on=CEL.olOn=false;       // the comic shading and outlines belonged to the old figures
{ const pp=perfParts; perfParts=function(a){ const L=pp(a); return a.skn?L.filter(x=>!x.o.userData.sknHid&&!x.o.userData.skn):L; }; }      // (it would put the hidden parts back on their layer)
{ const up=Athlete.prototype.update;
  Athlete.prototype.update=function(t,dt){ if(this.isPreview&&!this.sknOn){ this.sknOn=true; sknDress(this); } up.call(this,t,dt); const b=this.skn; if(!b) return; if((this.sknN=(this.sknN||0)+1)%20===1){ sknHide(this); sknDress(this); } b.g.visible=this.m.torso.visible; b.solve(dt); }; }
// who is who: every story opponent has a body and a face of their own, everybody else is one of four athletes
const SKN_WHO={beg1:'uncle',beg2:'granny',b6a:'office',b6b:'student',b5a:'secretary',b5b:'boss',b4a:'office',b4b:'grandpa',b3a:'kai',b3b:'loop',b2a:'coach',b2b:'ace',b1a:'pro',b1b:'kai',semi1:'jun',semi2:'kai',pro1:'pro',pro2:'kai'};
const SKN_CUT={jun:'short',ace:'bob'};      // the haircut that is already on the model
function sknWho(a){ const L=a.look, st=L&&STORY.find(s=>s.look===L); if(st&&SKN_WHO[st.id]) return [SKN_WHO[st.id],''];
  const h=a.hairStyle||'short', own=a.fem?(a.side&&h==='pony'?'loop':'ace'):(a.side&&h==='short'?'kai':'jun'), cut=/^(short|buzz|twoblock|part|pony|bun|bob)$/.test(h)?h:'short'; return [own,!SKN_CUT[own]||SKN_CUT[own]===cut?'':cut]; }
function sknDress(a){ if(!SKN.on||!a.sknOn) return; const [w,cut]=sknWho(a); sknWear(a,(a===PORT.ath&&SKN.port||sknDir())+w,cut); if(a.skn) a.skn.dress(); }
for(const f of ['setLook','setBody','setOutfit']){ const o=Athlete.prototype[f]; Athlete.prototype[f]=function(...x){ const r=o.apply(this,x); sknDress(this); return r; }; }
players.forEach(a=>{ a.sknOn=true; sknDress(a); });
{ const pr=pvRefresh; pvRefresh=function(){ const r=pr(); if(PV.ath&&PV.ath.skn) PV.ath.skn.g.visible=PV.mode==='kit'; return r; }; }
// faces need light from where one looks: a soft lamp by the camera of the locker room and of the portraits
const sknLamp=(sc,cam,i)=>{ const l=new T.DirectionalLight(0xfff1e4,i); l.name='face'; sc.add(l,l.target); const f=()=>{ l.position.copy(cam.position); l.position.y+=.35; l.target.position.set(0,1.1,0); }; return f; };
// zooming in on the player of the locker room moves up to the face (it used to slide out of the top of the picture)
const pvClose=cam=>{ const k=PV.mode==='kit'&&!PV.focus&&PV.ath.m.head?clamp((1-(PV.zoom||1))/.45,0,1)*(1-(PV.fk||0)):0; if(k<.001) return;
  const e=k*k*(3-2*k), o=V(0,PV.fy==null?.92:PV.fy,0), h=PV.ath.m.head.getWorldPosition(V()); h.y-=.04; h.sub(o).multiplyScalar(e);
  cam.position.sub(o).multiplyScalar(1-.45*e).add(o).add(h); };
{ const pi=pvInit; pvInit=function(){ const had=PV.r, ok=pi(); if(ok&&!had){ const f=sknLamp(PV.sc,PV.cam,.95), rr=PV.r.render.bind(PV.r); PV.r.render=(sc,cam)=>{ if(sc===PV.sc){ pvClose(cam); f(); } rr(sc,cam); }; } return ok; }; }
// portraits are drawn in one go, so the models are fetched ahead, one at a time once the game is up; a portrait asked for before that shows the old figure and is not kept
{ const es=portraitExprSpec; portraitExprSpec=function(...x){ const r=es(...x); return SKN.on?{...r,lookY:r.lookY+.06,camY:r.camY+.03,fov:r.fov*1.05}:r; };     // the new heads sit a little higher
  const po=portraitOf; let done=false;
  const lamp=()=>{ if(!PORT.r||PORT.lamp) return; PORT.lamp=sknLamp(PORT.sc,PORT.cam,.85); PORT.key.intensity=.7; const rr=PORT.r.render.bind(PORT.r);
    PORT.r.render=(sc,cam)=>{ const a=PORT.ath; if(PORT.part==='hair'&&a.skn){ const h=a.skn.g.localToWorld(a.skn.P[a.skn.id.head].clone()).add(new T.Vector3(0,.068,.01)); cam.position.copy(h).add(new T.Vector3(.46,.12,-.62)); cam.fov=18; cam.lookAt(h); cam.updateProjectionMatrix(); a.skn.press.value=0; if(a.skn.mesh.band) a.skn.mesh.band.visible=false; }
      PORT.lamp(); rr(sc,cam); }; };
  portraitOf=function(c){ PORT.part=c.part; const first=!PORT.r; let u=po(c); lamp(); if(first&&PORT.r){ PORT.cache.clear(); u=po(c); } if(!done&&!(PORT.ath&&PORT.ath.skn)) PORT.cache.clear(); return u; };
  const names=['jun','ace','loop','kai',...['buzz','twoblock','part','pony','bun','bob'].map(h=>'jun@'+h),...['short','buzz','twoblock','part','pony','bun'].map(h=>'ace@'+h),...new Set(Object.values(SKN_WHO))];
  const go=async()=>{ SKN.port=sknDir(); for(const n of names) await sknLoad(SKN.port+n).catch(()=>{}); done=true; PORT.cache.clear(); for(const k in OFP) delete OFP[k]; if($('gear')&&!$('gear').hidden) renderGear(); };
  SKN.fetchAll=()=>SKN.all||(SKN.all=go()); if(SKN.on) setTimeout(SKN.fetchAll,4000); }

