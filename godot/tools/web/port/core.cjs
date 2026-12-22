// gathers the original's motion code into one plain JS file, minus everything that only dresses meshes
const a=require('acorn'),w=require('acorn-walk'),fs=require('fs');
const src=fs.readFileSync('/tmp/w/app.js','utf8');const ast=a.parse(src,{ecmaVersion:2023});
let cls,fns={},top={};w.full(ast,n=>{if(n.type==='ClassDeclaration'&&n.id.name==='Athlete')cls=n;if(n.type==='FunctionDeclaration'&&n.id)fns[n.id.name]=fns[n.id.name]||n;
 if(n.type==='VariableDeclarator'&&n.id.name&&/^(M2|BHD|ELB|HC|GRIP|CELE|ARMP)$/.test(n.id.name)&&!top[n.id.name]&&n.init)top[n.id.name]=n});
const S=n=>src.slice(n.start,n.end);
let out='';
for(const k in top)out+=`const ${k}=${S(top[k].init)};\n`;
for(const k of ['walkT','walkD','ik','torsoDepth','torsoOut','armOut','armFree','armFreeHold','best_hc','gripLocal','gripElbow','gripHand','spinOf','orient']){ if(!fns[k])throw k; out+=S(fns[k])+'\n'; }
const want='driveHopSpec standFor rallyTop applyHand setGearHand startSwing startPrep moveTo update pose dirL ry smoothIK fhPower inSpin airAt fixReach strokeDirs local focusNow followPoint'.split(' ');
out+='class Athlete{\n';
for(const m of cls.body.body){ if(!want.includes(m.key.name))continue;
 if(m.key.name==='pose'){ const b=m.value.body.body;const drop=new Set([0,166,197,206,227,228]);for(let i=168;i<=191;i++)if(i<188||i>190)drop.add(i);
  out+='pose(t,dt,speed){\n'+b.map((s,i)=>drop.has(i)?'':S(s)).join('\n')+'\n}\n'; }
 else out+=S(m)+'\n'; }
out+='}\n';
const R=(x,y,n)=>{const c=out.split(x).length-1;if(c<1)throw new Error('no match: '+x.slice(0,80));out=out.split(x).join(y)};
module.exports={R,get:()=>out,set:v=>out=v};
if(require.main===module)fs.writeFileSync('core0.js',out),console.log(out.length);
