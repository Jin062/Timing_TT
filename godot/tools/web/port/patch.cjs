const c=require('./core.cjs'),fs=require('fs'),{R}=c;const src=fs.readFileSync('/tmp/w/app.js','utf8');
const cut=(a,b,n)=>{let o=c.get();const i=o.indexOf(a);if(i<0)throw new Error('cut a '+a);const j=o.indexOf(b,i);if(j<0)throw new Error('cut b '+b);c.set(o.slice(0,i)+n+o.slice(j))};
R(';j[n].scale.setScalar(r)}','}');
// the hands: wrist behind the fist, free hand direction, where a held ball sits
{ const i=src.indexOf("const eL=elL.end, faL="), j=src.indexOf("const xL=dL.clone().cross(nL);",i);
  let o=c.get();const k=o.lastIndexOf('}\n\n}\n');
  const add=`{ const k=this.armK||1, hc=this.pen?HC.pen:HC.sh, f0=hc.fist[0];
   const G_=elR.end.clone().addScaledVector(x,f0[0]).addScaledVector(y,f0[1]).addScaledVector(z,f0[2]), hd=elR.end.clone().sub(elR.mid).normalize().lerp(y,hc.share).normalize();
   this.joints.haR.position.copy(G_.clone().addScaledVector(hd,-hc.wrist*k));
   ${src.slice(i,j)} const xL=dL.clone().cross(nL);
   this.freeHand={e:eL.clone(),d:dL.clone(),n:nL.clone(),fist:md==='fist',curl:curl};
   const Lp=GRIP.SK[this.fem?'F':'M'].md[3]*GRIP.free.palmK; this.palmBall=eL.clone().addScaledVector(dL,Lp*.58*k).addScaledVector(nL,.0335*k);
   this.shoes={p:footPos,yaw:footYaw,pitch:footPitch}; this.elL=elL.mid.clone();
   gripHand(this,sh[1],elR,x,y,z,0,t,dt); }\n`;
  const m=o.indexOf('// ---- hands'); const e=o.lastIndexOf('}\n}\n'); c.set(o.slice(0,e)+add+o.slice(e)); }
// gripHand: only what moves the racket, the wrist and the elbow
R("const g=gripMake(a), G=GRIP, k=a.armK||1, sk=g.sk,","const G=GRIP, k=a.armK||1,");
R("sk=gripMake(a).sk","sk=GRIP.SK[a.fem?'F':'M']");
cut("  const A=V3(0,1,0), seg=(o,A0,B0)","  // the arm: shoulder to this hand's wrist","  const L_=gripLocal(a), Wr=L_.Wr, Pd=L_.Pd;\n");
cut("  limb(m.uArmR,S0,e2.mid","  a.joints.elR.position","");
cut(" a.joints.haR.scale.setScalar","\n","");
cut("  const fs=a.hand3&&","function spinOf","}\n");
R('static driveHopSpec(){ return null; }','static driveHopSpec(o){ return null; }'); R('T.Object3D.DEFAULT_UP','UP'); R('for(let i=0;i<8&&w1>4.5;i++){','for(let i=0;i<8;i++){ if(!(w1>4.5)) break;');
R("try{ return gripHand(a,S0,el,V3(1,0,0).applyQuaternion(F.q),V3(0,1,0).applyQuaternion(F.q),V3(0,0,1).applyQuaternion(F.q),lf,tn,dtS); } finally{ a._npIn=false; }","gripHand(a,S0,el,V3(1,0,0).applyQuaternion(F.q),V3(0,1,0).applyQuaternion(F.q),V3(0,0,1).applyQuaternion(F.q),lf,tn,dtS); a._npIn=false; return;");
R("const lg=(q1,q2)=>{ const d=q1.clone().multiply(q2.clone().invert()); if(d.w<0){ d.x=-d.x; d.y=-d.y; d.z=-d.z; d.w=-d.w; } const an=2*Math.acos(Math.min(1,Math.max(-1,d.w))), l=Math.hypot(d.x,d.y,d.z); return l>1e-9?V3(d.x,d.y,d.z).multiplyScalar(an/l):V3(0,0,0); };","");
R("lg(qR,F.qr)","qlog(qR,F.qr)");R("lg(qR,F.q)","qlog(qR,F.q)");

cut("else if(this._zFlip&&ang>.25&&this._palmL&&window.__ROLL){","if(sgn!==(Math.sign(","");
R("focusNow(){ try{ return isCPU(this.side)?(G.cpuFocus||'spin'):(G.sFocus[this.side]||'spin'); }catch(e){ return 'spin'; } }","focusNow(){ return this.focus; }");
for(const k of ['__SVW0','__NOPRE','__NOARC','__NOFAST']) R('window.'+k,'false');
// the trunk's frame: letters that do not look like a vector's x, y, z
R("x:new T.Vector3(1,0,0).applyQuaternion(q),y:new","ax:new T.Vector3(1,0,0).applyQuaternion(q),ay:new"); R("applyQuaternion(q),z:new T.Vector3(0,0,1)","applyQuaternion(q),az:new T.Vector3(0,0,1)");
{ let o=c.get(); const i=o.indexOf('function torsoDepth'), j=o.indexOf('function armFree('); c.set(o.slice(0,i)+o.slice(i,j).replace(/F\.([xyz])(?![A-Za-z0-9_])/g,'F.a$1')+o.slice(j)); }
// the big stroke tables: work out only the entry that is asked for
{ const A=require('acorn'),W=require('acorn-walk'); let o=c.get(); let t=A.parse(o,{ecmaVersion:2023}),st,ks,ns,ifs;
  W.full(t,n=>{ if(n.type==='VariableDeclaration'){ const d=n.declarations[0]; if(d.id.name==='STY')st=n; if(d.id.name==='normK')ns=n; if(d.id.name==='key'&&o.slice(n.start,n.end).includes("normK==='pend'"))ks=n; } });
  const T=n=>o.slice(n.start,n.end); let s='let STYr=null;\n';
  st.declarations[0].init.properties.forEach((p,i)=>{ const e=p.value.elements; s+=`${i?'else ':''}if(key==='${p.key.name}'){ if(ph===0) STYr=${T(e[0])}; else if(ph===1) STYr=${T(e[1])}; else STYr=${T(e[2])}; }\n`; });
  const a=T(ns),b=T(ks); o=o.slice(0,st.start)+a+'\n'+b+'\n'+s+o.slice(st.end,ns.start)+o.slice(ns.end,ks.start)+o.slice(ks.end); c.set(o); }
R("if(STY[key]){ const r=STY[key][ph].map(v=>v.clone());","if(STYr){ const r=STYr;");
R('&&this.m.grp!==null',''); R('this._hq||(this._hq=[])','this._hq||(this._hq=[null,null,null,null,null])');
module.exports=c; if(require.main===module){ fs.writeFileSync('core.js',c.get()); require('acorn').parse(c.get(),{ecmaVersion:2023}); }
