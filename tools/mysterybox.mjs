// Draws the Mystery Box (closed, body, lid) with three.js. Needs Playwright.
// node tools/mysterybox.mjs public/vendor/three-0.149.0.min.js <out folder>, then crop 60,110,840,890 and save as 520 px webp in public/kits/mbox*.webp
import { chromium } from 'playwright'; import fs from 'fs';
const tf=process.argv[2]; const b=await chromium.launch(); const p=await b.newPage(); p.on('console',m=>console.log(m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
await p.setContent('<body></body>'); await p.addScriptTag({path:tf});
const out=await p.evaluate(()=>{ const T=THREE, S=900; const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); r.setSize(S,S); r.outputEncoding=T.sRGBEncoding; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=1.15;
 const env=new T.Scene(); env.background=new T.Color(0x05060a); const L=(x,y,z,w,h,c,i)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2})); m.position.set(x,y,z); m.lookAt(0,0,0); env.add(m); };
 L(0,9,2,9,5,0xffffff,5); L(-9,3,5,2,9,0xbfd4ff,5); L(9,2,4,3,8,0xffd9a0,3.5); L(3,1,10,1.2,7,0xffffff,3); L(0,-6,4,12,4,0x5a3cff,.8);
 const pm=new T.PMREMGenerator(r), E=pm.fromScene(env,.02).texture; const sc=new T.Scene(); sc.environment=E; const cam=new T.PerspectiveCamera(24,1,.1,100); cam.position.set(5.6,4.1,7.6); cam.lookAt(0,.02,0);
 const obs=new T.MeshPhysicalMaterial({color:0x040509,metalness:.2,roughness:.14,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.75}), gold=new T.MeshStandardMaterial({color:0xf0b63a,metalness:1,roughness:.2,envMapIntensity:1.5}), glow=new T.MeshBasicMaterial({color:0xffe08a});
 const rb=(w,h,d,R,m)=>{ const s=new T.Shape(), x=w/2-R,y=h/2-R; s.absarc(x,y,R,0,Math.PI/2); s.absarc(-x,y,R,Math.PI/2,Math.PI); s.absarc(-x,-y,R,Math.PI,1.5*Math.PI); s.absarc(x,-y,R,1.5*Math.PI,2*Math.PI); const bv=.045; const g=new T.ExtrudeGeometry(s,{depth:d-2*bv,bevelSize:bv,bevelThickness:bv,bevelSegments:5,curveSegments:10}); g.translate(0,0,-(d-2*bv)/2); return new T.Mesh(g,m); };
 const body=new T.Group(), lid=new T.Group(); sc.add(body,lid);
 // box 2.4 wide; the shape is extruded upward so its rounded corners are vertical edges
 const slab=(w,h,R,m,y,g)=>{ const q=rb(w,w,h,R,m); q.rotation.x=Math.PI/2; q.position.y=y; g.add(q); return q; };
 slab(2.3,1.62,.2,obs,-.42,body); slab(2.42,.13,.22,gold,-1.2,body); slab(2.36,.07,.21,gold,.34,body);
 slab(2.52,.5,.24,obs,.68,lid); slab(2.58,.1,.25,gold,.46,lid); slab(2.0,.1,.2,gold,.93,lid); slab(1.86,.12,.18,obs,.95,lid);
 // corner posts
 for(const [x,z] of [[1,1],[1,-1],[-1,1]]){ const c=new T.Mesh(new T.CylinderGeometry(.16,.16,1.5,24),gold); c.position.set(x*1.08,-.43,z*1.08); body.add(c); }
 // ball set into the lid
 const ring=new T.Mesh(new T.TorusGeometry(.5,.075,20,60),gold); ring.rotation.x=Math.PI/2; ring.position.y=1.03; lid.add(ring); const ball=new T.Mesh(new T.SphereGeometry(.45,48,32),new T.MeshPhysicalMaterial({color:0xff9a2e,roughness:.3,clearcoat:.8,emissive:0xff7a10,emissiveIntensity:.35,envMapIntensity:.6})); ball.position.y=1.12; lid.add(ball);
 // the question mark, as a solid
 const qm=()=>{ const g=new T.Group(), R=.31, c=new T.CatmullRomCurve3([[-R,.26],[-.24,.5],[0,.6],[.26,.5],[.32,.26],[.2,.06],[.02,-.1],[0,-.28]].map(a=>new T.Vector3(a[0],a[1],0))); g.add(new T.Mesh(new T.TubeGeometry(c,80,.092,16),gold)); for(const e of [[-R,.26],[0,-.28],[0,-.56]]){ const s=new T.Mesh(new T.SphereGeometry(e[1]===-.56?.125:.092,24,16),gold); s.position.set(e[0],e[1],0); g.add(s); } return g; };
 for(const a of [0,Math.PI/2]){ const P=new T.Group(); const pl=new T.Mesh(new T.PlaneGeometry(1.5,1.26),new T.MeshPhysicalMaterial({color:0x0a0716,metalness:.2,roughness:.3,clearcoat:.6,envMapIntensity:.5})); pl.position.set(0,-.42,1.153); const f=new T.Group(); for(const [w,h,x,y] of [[1.56,.05,0,.63],[1.56,.05,0,-.63],[.05,1.3,.76,0],[.05,1.3,-.76,0]]){ const m=new T.Mesh(new T.BoxGeometry(w,h,.05),gold); m.position.set(x,y-.42,1.16); f.add(m); } const q=qm(); q.scale.set(.84,.84,.6); q.position.set(0,-.43,1.2); P.add(pl,f,q); P.rotation.y=a; body.add(P); }
 // inside light
 const inn=new T.Mesh(new T.PlaneGeometry(2.05,2.05),new T.MeshBasicMaterial({color:0xfff0b8})); inn.rotation.x=-Math.PI/2; inn.position.y=.47; body.add(inn);
 const k=new T.DirectionalLight(0xffffff,1.2); k.position.set(3,6,5); sc.add(k); const v=new T.PointLight(0x8a5cff,1.6,12); v.position.set(-3,0,4); sc.add(v);
 const shot=()=>{ r.render(sc,cam); return r.domElement.toDataURL('image/png'); }; const o={}; o.closed=shot(); lid.visible=false; o.body=shot(); lid.visible=true; body.visible=false; o.lid=shot(); return o; });
for(const k in out) fs.writeFileSync('(process.argv[3]||'.')+'/'+k+'.png',Buffer.from(out[k].split(',')[1],'base64')); await b.close();
