// plays the original's own demo match on a manual clock and writes down, for every frame, what reached each player from outside and what the body did
const {open}=require('./h.cjs'),fs=require('fs');const seed=+process.argv[2]||1,secs=+process.argv[3]||40,mode=process.argv[4]||'';
(async()=>{const {b,p}=await open({w:420,h:420,q:'high'});
const keys=JSON.parse(fs.readFileSync('/tmp/port/selfv.json'));
await p.evaluate(c=>{window.__cap=c},+process.argv[5]||0);
const r=await p.evaluate(async ([seed,secs,mode,keys])=>{const E=window.__ev;let s=seed*7919;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
E("window.__rq=requestAnimationFrame; window.__rr=renderer.render.bind(renderer); renderer.render=()=>{}; window.__T=T;");const T=window.__T;
E("CLOCK=now(); startDemo(); for(const a of players) a.setStyle(null);");
if(mode==='chop') E("DEMO_AI.style='chop';DEMO_AI.def=1");
if(mode==='left') E("players[1].setStyle({L:1})");
const rd=x=>x;
const ser=(v,d=0)=>{if(v==null)return null;const t=typeof v;if(t==='number')return Number.isFinite(v)?rd(v):null;if(t==='string'||t==='boolean')return v;if(t==='function'||d>5)return undefined;
 if(v.isVector3)return{V:[rd(v.x),rd(v.y),rd(v.z)]};if(v.isQuaternion)return{Q:[v.x,v.y,v.z,v.w].map(rd)};if(v.isObject3D)return{N:[ser(v.position,d+1),ser(v.quaternion,d+1),ser(v.scale,d+1)]};
 if(Array.isArray(v))return v.map(x=>ser(x,d+1)).map(x=>x===undefined?null:x);const o={};for(const k in v){const q=ser(v[k],d+1);if(q!==undefined)o[k]=q}return{D:o}};
window.__fr=[];window.__last=[{},{}];window.__busy=0;const F=window.__fr;
const joint=['hiR','hiL','shR','shL','elR','elL','haR','haL','knR','knL'];
const G=()=>E("({phase:G.phase,server:G.server,receiver:G.receiver,inInfo:G.inInfo?{kind:G.inInfo.kind,smash:G.inInfo.smash,chance:G.inInfo.chance,lob:G.inInfo.lob,top:G.inInfo.top,sx:G.inInfo.sx}:null,chop:G.chop,cpuPlan:G.cpuPlan?{kind:G.cpuPlan.kind}:null,speed:G.speed,tut:!!G.tut,ck:CHARGE.map(c=>c?c.kind:null)})");
E("Athlete").prototype.__up=E("Athlete").prototype.update;const rnd=Math.random;
E("Athlete").prototype.update=function(t,dt){const i=E("players").indexOf(this);if(i<0||window.__busy)return this.__up(t,dt);
 const L=window.__last[i],inn={};for(const k of keys){const q=JSON.stringify(ser(this[k]))||'null';if(L[k]!==q)inn[k]=JSON.parse(q)}
 const g=G();const nw=E("now()");Math.random=()=>.5;this.__up(t,dt);Math.random=rnd;
 for(const k of keys)L[k]=JSON.stringify(ser(this[k]))||'null';
 const o=[];for(const n of joint)o.push(...this.joints[n].position.toArray());o.push(...this.hand.toArray(),...this.paddle.position.toArray(),...this.paddle.quaternion.toArray(),...this.m.head.position.toArray(),...this.m.head.quaternion.toArray(),this.h,this.yaw,this.hip,...this.m.footR.position.toArray(),...this.m.footL.position.toArray());
 F.push({i,t,dt,now:nw,focus:this.focusNow(),g,inn,o:o.map(rd)})};
window.__pics=[];const cap=+window.__cap||0;const due=[[],[]];const seen=[0,0];const rr=window.__rr;
const shoot=(n,i,tag)=>{const a=E("players")[i],c=new T.PerspectiveCamera(30,1,.05,60),f=a.f;c.position.set(a.pos.x+f.x*2.9-f.z*1.7,1.55,a.pos.z+f.z*2.9);c.lookAt(a.pos.x,.92,a.pos.z);c.updateMatrixWorld(true);rr(E("scene"),c);window.__pics.push([n,tag,E("renderer").domElement.toDataURL('image/jpeg',.9)])};
const watch=()=>{for(const i of[0,1]){const a=E("players")[i],S=a.swing,n=F.length-(1-i);const t=F[n-1].t;
 if(S&&S.t0!==seen[i]){seen[i]=S.t0;const k=(S.serve?'serve ':S.stroke+' ')+S.kind;due[i]=[[S.t0-1,k+' start'],[S.t0+S.tc,k+' hit'],[S.t0+S.tc+.13,k+' after']]}
 if(a.react&&a.react.t0!==seen[i+2]){seen[i+2]=a.react.t0;due[i].push([a.react.t0+.5,a.react.kind+' '+a.react.style])}
 while(due[i].length&&t>=due[i][0][0]-1e-6&&window.__pics.length<cap)shoot(n,i,due[i].shift()[1])}};
const step0=E("(function(){CLOCK+=1/60;tick()})");const step=()=>{step0();if(cap&&F.length>1)watch()};const T0=performance.now();let n=0;while(n<secs*60&&performance.now()-T0<200000){step();n++;if(n%200==0)await new Promise(r=>setTimeout(r,0))}
return JSON.stringify(F)},[seed,secs,mode,keys]);
fs.writeFileSync('/tmp/w/trace_'+(mode||seed)+'.json',r);const P=await p.evaluate(()=>window.__pics);const nm=mode||seed;fs.writeFileSync(`/tmp/w/pics_${nm}.json`,JSON.stringify(P.map(x=>[x[0],x[1]])));for(const[n,,u]of P)fs.writeFileSync(`/tmp/ath/o_${nm}_${n}.jpg`,Buffer.from(u.split(',')[1],'base64'));console.log(P.length,'pictures',seed,mode,r.length);await b.close()})()
