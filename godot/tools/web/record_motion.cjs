// drives the original game's demo on a manual clock and records every stroke the original athletes make
const {open}=require('./h.cjs'),fs=require('fs');const seed=+process.argv[2]||1,secs=+process.argv[3]||60,force=process.argv[4]||'';
(async()=>{const {b,p}=await open({w:320,h:180,q:'low'});
const r=await p.evaluate(async ([seed,secs,force])=>{const E=window.__ev;let s=seed*7919;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
E("window.__rq=requestAnimationFrame; renderer.render=()=>{};");
E("CLOCK=now(); startDemo(); for(const a of players) a.setStyle(null);");

if(force==='chop') E("DEMO_AI.style='chop';DEMO_AI.def=1");
let ci=0;const ids=['fist','cho','tap','point','nod'];
E(`window.__clips=[];window.__cur=[null,null];window.__buf=[[],[]];
{const o=Athlete.prototype.startSwing;Athlete.prototype.startSwing=function(kind,stroke,c,t,tc,pre){const i=players.indexOf(this);const sv=this.serve?(this.serve.style||'std'):null;const r=o.apply(this,arguments);
 if(i>=0) __cur[i]={kind,stroke,serve:sv,tc:t+(this.swing?this.swing.tc:0.06),power:this.swing.power||0,c:c.toArray(),lefty:!!this.lefty,q:this.swing.q||0,sw:this.swing};return r}}
window.__snap=function(a){const L=v=>{const d=v.clone().sub(a.pos);return[d.dot(a.r),v.y,d.dot(a.f)]},D=v=>[v.dot(a.r),v.y,v.dot(a.f)];const J=a.joints,q=a.paddle.quaternion,F=n=>{const v=a.m[n].position;return L(v)};
 return [].concat(L(J.hiR.position),L(J.hiL.position),L(J.shR.position),L(J.shL.position),L(J.elR.position),L(J.elL.position),L(J.haR.position),L(J.haL.position),L(J.knR.position),L(J.knL.position),F('footR'),F('footL'),L(a.m.head.position),L(a.paddle.position),D(V(0,1,0).applyQuaternion(q)),D(V(0,0,1).applyQuaternion(q)),D(V(0,0,1).applyQuaternion(a.m.head.quaternion)),[a.yaw,a.hip,a.h,a.lean]).map(x=>+x.toFixed(4))}`);
if(force==='smash') E(`{const o=Athlete.prototype.startSwing;Athlete.prototype.startSwing=function(kind,stroke,c,t,tc,pre){if(kind==='drive'&&stroke==='fh'&&!this.serve){kind='smash';c=c.clone();c.y+=.28}return o.call(this,kind,stroke,c,t,tc,pre)};
const q=Athlete.prototype.startPrep;Athlete.prototype.startPrep=function(c,s,at,t){if(s==='fh'){c=c.clone();c.y+=.28}return q.call(this,c,s,at,t)}}`);
const step=E(`(function(){CLOCK+=1/60;tick();const t=CLOCK;for(let i=0;i<2;i++){const B=__buf[i];B.push([t,__snap(players[i])]);if(B.length>110)B.shift();const c=__cur[i];if(c&&t>c.tc+.62){__cur[i]=null;c.power=c.sw.power||0;delete c.sw;c.f=B.filter(x=>x[0]>=c.tc-1.0).map(x=>[+(x[0]-c.tc).toFixed(4),x[1]]);__clips.push(c)}}})`);
const T0=performance.now();let n=0;while(n<secs*60&&performance.now()-T0<75000){step();n++;if(force==='cele'&&n%10==0){const o=E(`(()=>{const a=players[0];if((G.phase==='fail'||G.phase==='pause')&&!window.__cb){window.__cb={t:CLOCK};return 1}return 0})()`);if(o){const id=ids[ci++%5];E(`players[0].react={kind:'cele',id:'${id}',t0:CLOCK};__buf[0].length=0`);for(let k=0;k<100;k++)step();E(`{const t0=__cb.t;__clips.push({kind:'cele',stroke:'${id}',serve:null,power:0,c:[0,0,0],f:__buf[0].map(x=>[+(x[0]-t0).toFixed(4),x[1]])})}`)}else E(`if(G.phase!=='fail'&&G.phase!=='pause')window.__cb=null`)}if(n%300==0)await new Promise(r=>setTimeout(r,0))}
return {n,clips:E('__clips')}},[seed,secs,force]);
fs.writeFileSync('/tmp/w/clips_'+(force||seed)+'.json',JSON.stringify(r.clips));const h={};for(const c of r.clips){const k=[c.kind,c.stroke,c.serve||'',c.lefty?'L':''].join('/');h[k]=(h[k]||0)+1}
console.log(seed,'frames',r.n,'clips',r.clips.length,JSON.stringify(h));await b.close()})()
