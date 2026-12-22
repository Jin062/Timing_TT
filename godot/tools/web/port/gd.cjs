// JS -> GDScript for the motion code. Vectors stay objects (V3, Q3), so aliasing and in-place edits mean the same thing.
const A=require('acorn'),W=require('acorn-walk'),fs=require('fs');
const src=fs.readFileSync('core.js','utf8');const ast=A.parse(src,{ecmaVersion:2023});
const S=n=>src.slice(n.start,n.end).replace(/\s+/g,' ').slice(0,160);
const NUM={HALF:1.37,TW:1.525,TL:2.74,TH:0.76,TOSS_T:.62,TOSS_HIT:.9,SERVE_TC:.2,SERVE_YAW:-1.05,CONTACT_LAG:.06,GRIP_IN:.05,LEAN_ADD:0,STAND_UP:.11,BK_EXT:.52};
const HELP=new Set(),METH=new Set(),STAT=new Set(['rallyTop']);const TABLES=new Set(['M2','BHD','ELB','HC','GRIP','CELE','ARMP']);
const SELFV=new Set();
const BAG=new Set(); // every optional field of swings, set-ups, serves...: made null up front
const RES=new Set(['in','is','as','and','or','not','self','super','pass','func','var','const','signal','class','extends','enum','static','match','when','breakpoint','await','yield','PI','TAU','INF','NAN','sign','min','max','abs','lerp','clamp','floor','ceil','round','sin','cos','tan','exp','pow','sqrt','log','range','len','str','print','char','load','preload','step','snapped','wrap','ease','smooth','seed','hash','typeof','void','assert','local']);
let out=[],ind=0,scope=null,tmpN=0,used=null,loopCtx=null,inline=[];
const emit=s=>out.push('\t'.repeat(ind)+s);
const tmp=p=>{const n='_t'+(++tmpN);return n};
const buf=f=>{const o=out;out=[];const r=f();const b=out;out=o;return[b,r]};
const push=()=>{scope={p:scope,m:new Map()}},pop=()=>{scope=scope.p};
const find=n=>{for(let s=scope;s;s=s.p)if(s.m.has(n))return s.m.get(n);return null};
const decl=(n,info={})=>{let g=n.replace(/\$/g,'_');if(RES.has(g)||/^_t\d/.test(g))g+='_';let k=g,i=1;while(used.has(k)||HELP.has(k)||NUM[k]!=null||TABLES.has(k)||METH.has(k)||SELFV.has(k)||k==='G')k=g+'_'+(++i);used.add(k);const r={g:k,...info};scope.m.set(n,r);return r};
const num=v=>{let s=String(v);if(!/[.e]/.test(s))s+='.0';if(s[0]==='.')s='0'+s;return s};
const isBool=n=>{switch(n.type){case'UnaryExpression':return n.operator==='!';case'BinaryExpression':return/^([<>]=?|[!=]==?)$/.test(n.operator);case'LogicalExpression':return isBool(n.left)&&isBool(n.right);case'Literal':return typeof n.value==='boolean';
 case'CallExpression':return n.callee.type==='MemberExpression'&&/^(test|includes|equals|some)$/.test(n.callee.property.name);case'Identifier':{const d=find(n.name);return!!(d&&d.bool)}case'ConditionalExpression':return isBool(n.consequent)&&isBool(n.alternate)}return false};
const lit=n=>n.type==='Literal'||(n.type==='UnaryExpression'&&n.operator==='-'&&n.argument.type==='Literal')||n.type==='BinaryExpression';
const simple=n=>n.type==='Identifier'||n.type==='ThisExpression'||n.type==='Literal'||(n.type==='MemberExpression'&&simple(n.object)&&(!n.computed||simple(n.property)));
const undef=n=>n.type==='UnaryExpression'&&n.operator==='typeof';
function cond(n){
 if(n.type==='LogicalExpression'&&n.operator!=='??'){const l=cond(n.left);const[b,r]=buf(()=>cond(n.right));const op=n.operator==='&&'?'and':'or';
  if(!b.length){ if(l==='true')return op==='and'?r:'true';if(l==='false')return op==='and'?'false':r;if(r==='true'&&op==='and')return l;if(r==='false'&&op==='or')return l;return`(${l} ${op} ${r})`}
  const t=tmp();emit(`var ${t} = true if ${l} else false`);emit(`if ${op==='and'?t:'not '+t}:`);b.forEach(x=>out.push('\t'+x));emit(`\t${t} = true if ${r} else false`);return t}
 if(n.type==='UnaryExpression'&&n.operator==='!'){const c=cond(n.argument);return c==='false'?'true':c==='true'?'false':`(not ${c})`}
 return expr(n)}
function arr3(n){ // spread of three numbers
 const e=expr(n);if(/^[\w.]+$/.test(e))return[`${e}[0]`,`${e}[1]`,`${e}[2]`];const t=tmp();emit(`var ${t} = ${e}`);return[`${t}[0]`,`${t}[1]`,`${t}[2]`]}
const args=a=>a.flatMap(x=>x.type==='SpreadElement'?arr3(x.argument):[expr(x)]);
const idx=n=>{if(n.type==='Literal')return typeof n.value==='number'?String(n.value):JSON.stringify(n.value);
 if(n.type==='Identifier'){const d=find(n.name);if(d&&(d.int||d.str))return d.g}
 if(n.type==='ConditionalExpression'&&typeof n.consequent.value==='string')return expr(n);
 if(n.type==='MemberExpression'&&/^(id|kind)$/.test(n.property.name))return expr(n);
 return`int(${expr(n)})`};
const prop=n=>{const p=n.property.name;return p};
function callee(n){return n}
function regex(re){const m=re.match(/^\^\((.*)\)\$$/);if(!m)throw'regex '+re;return'['+m[1].split('|').flatMap(x=>x.startsWith('r?')?[x.slice(2),'r'+x.slice(2)]:[x]).map(x=>`"${x}"`).join(', ')+']'}
function bodyOf(fn,ret){ // inlined arrow: statements, and what to do with its value
 if(fn.body.type!=='BlockStatement'){ret(expr(fn.body));return}
 const b=fn.body.body;const prev=inline;inline=[...inline,{ret}];push();b.forEach(stmt);pop();inline=prev}
function call(n){try{return call_(n)}catch(e){if(!e.seen){e.seen=1;e.message+=' @@ '+S(n)}throw e}}
function call_(n){const c=n.callee,a=n.arguments;
 if(c.type==='ArrowFunctionExpression'){ // (()=>{...})()
  const t=tmp();const av=args(a);emit(`var ${t} = null`);const b=c.body.type==='BlockStatement'?c.body.body:[{type:'ReturnStatement',argument:c.body,start:c.body.start,end:c.body.end}];const last=b[b.length-1];let early=0;W.full(c.body,x=>{if(x.type==='ReturnStatement'&&x!==last)early=1});
  const prev=inline,pl=loopCtx;push();c.params.forEach((p,i)=>{const d=decl(p.name);emit(`var ${d.g} = ${av[i]}`)});
  if(early){emit('while true:');ind++;inline=[{ret:v=>{emit(`${t} = ${v}`);emit('break')}}];b.forEach(stmt);ind--}
  else{inline=[{ret:v=>emit(`${t} = ${v}`)}];b.forEach(stmt)}
  pop();inline=prev;return t}
 if(c.type==='Identifier'){const f=c.name;const d=find(f);
  if(d)return`${d.g}.call(${args(a).join(', ')})`;
  if(f==='V'||f==='V3')return`V3.new(${args(a).join(', ')})`;
  if(f==='clamp')return`clampf(${args(a).join(', ')})`;
  if(f==='smooth')return`smooth(${expr(a[0])})`;if(f==='easeIn')return`easein(${expr(a[0])})`;if(f==='easeOut')return`easeout(${expr(a[0])})`;
  if(f==='now')return'clock';if(f==='sound')return`snd.emit(${args([a[0]]).join()})`;
  return`${f}(${args(a).join(', ')})`}
 const o=c.object,m=c.property.name;
 if(o.type==='Identifier'&&o.name==='Math'){const g=args(a);const M={abs:'absf',min:'minf',max:'maxf',sin:'sin',cos:'cos',tan:'tan',pow:'pow',exp:'exp',sqrt:'sqrt',atan2:'atan2',acos:'acos',sign:'signf',floor:'floor',ceil:'ceil',tanh:'tanh'};
  if(m==='hypot')return g.length===2?`sqrt(${g[0]} * ${g[0]} + ${g[1]} * ${g[1]})`:`Vector3(${g.join(', ')}).length()`;if(m==='random')return'rnd()';
  if((m==='min'||m==='max')&&g.length>2)return g.reduce((x,y)=>`${M[m]}(${x}, ${y})`);if(!M[m])throw'Math.'+m;return`${M[m]}(${g.join(', ')})`}
 if(o.type==='Identifier'&&o.name==='Athlete')return`${m}(${args(a).join(', ')})`;
 if(m==='test'&&o.regex)return`(${expr(a[0])} in ${regex(o.regex.pattern)})`;
 if(m==='includes'&&o.name==='players')return'in_match';
 if(m==='setFromRotationMatrix'){const g=args(a[0].arguments);return`${expr(o)}.basis(${g.join(', ')})`}
 if(/^(forEach|map|some|findIndex)$/.test(m)){const fn=a[0];let e=expr(o);if(!/^[\w.]+$/.test(e)){const t=tmp();emit(`var ${t} = ${e}`);e=t}
  const t=tmp();if(m==='map')emit(`var ${t} = []`);if(m==='some')emit(`var ${t} = false`);if(m==='findIndex')emit(`var ${t} = -1`);
  push();const i=decl(fn.params[1]?fn.params[1].name:'i_',{int:1});emit(`for ${i.g} in ${e}.size():`);ind++;
  const p=fn.params[0];if(p.type==='ArrayPattern'){p.elements.forEach((q,j)=>{const d=decl(q.name);emit(`var ${d.g} = ${e}[${i.g}][${j}]`)})}else{const d=decl(p.name);emit(`var ${d.g} = ${e}[${i.g}]`)}
  if(m==='forEach'){const pv=inline;inline=[{ret:v=>emit('continue')}];if(fn.body.type==='BlockStatement'){push();fn.body.body.forEach(stmt);pop()}else exprStmt(fn.body);inline=pv}
  else{const bl=fn.body.type==='BlockStatement';const pv=inline;const r=v=>{emit(m==='map'?`${t}.append(${v})`:m==='some'?`if ${v}: ${t} = true`:`if ${v} and ${t} < 0: ${t} = ${i.g}`);if(bl)emit('continue')};if(bl){inline=[{ret:r}];push();fn.body.body.forEach(stmt);pop()}else{const v=expr(fn.body);r(v)}inline=pv}
  ind--;pop();return t}
 const g=args(a),ob=expr(o);
 const mm={set:'put',local:'local_',lerp:'mixin',rotateZ:'rotz'}[m]||m;
 if(o.type==='ThisExpression')return`${mm}(${g.join(', ')})`;
 return`${ob}.${mm}(${g.join(', ')})`}
function objlit(n){const ks=n.properties.map(p=>[p.key.name??p.key.value,p.shorthand?expr(p.value):expr(p.value)]);return ks}
function expr(n){switch(n.type){
 case'Literal':return typeof n.value==='number'?num(n.value):n.value===null?'null':JSON.stringify(n.value);
 case'ThisExpression':return'self';
 case'Identifier':{const d=find(n.name);if(d)return d.g;if(NUM[n.name]!=null||TABLES.has(n.name)||n.name==='UP'||n.name==='G'||n.name==='CHARGE')return n.name;if(n.name==='players')return'mates';if(n.name==='undefined')return'null';if(n.name==='HOME_Z')return n.name;throw new Error('ident '+n.name+' :: '+src.slice(n.start-120,n.end+60))}
 case'MemberExpression':{
  if(n.object.type==='Identifier'&&n.object.name==='Math')return'PI';
  if(n.object.type==='ThisExpression')return n.property.name;
  if(n.computed){const ix=idx(n.property);if(!n.lhs&&(/^int\(/.test(ix)||(n.property.type==='Identifier'&&(find(n.property.name)||{}).str)||n.property.type==='MemberExpression'||(n.property.type==='ConditionalExpression'&&/["]/.test(ix)===true)))return`at_(${expr(n.object)}, ${ix.replace(/^int\((.*)\)$/,'$1')})`;return`${expr(n.object)}[${ix.replace(/^int\((\w+)\)$/,'ix_($1)')}]`}
  if(n.property.name==='length')return`float(${expr(n.object)}.size())`;
  const p=n.property.name;const o=expr(n.object);return/^[xyz]$/.test(p)?`${o}.v.${p}`:`${o}.${p}`}
 case'UnaryExpression':if(n.operator==='!')return cond(n);if(n.operator==='-')return n.argument.type==='Literal'?'-'+num(n.argument.value):`(-${expr(n.argument)})`;if(n.operator==='+')return expr(n.argument);throw new Error('unary '+n.operator);
 case'BinaryExpression':{
  if(undef(n.left)){return/==/.test(n.operator)&&n.operator[0]==='='?(n.right.value==='undefined'?'false':'true'):(n.right.value==='undefined'?'true':'false')}
  let l=expr(n.left),r=expr(n.right);if(/^[<>]/.test(n.operator)){const nn=(q,e)=>q.type==='MemberExpression'&&!q.computed&&!/^([xyz]|length|h|lean|yaw|hip|t0|dur|side)$/.test(q.property.name)?`(${e} if ${e} != null else NAN)`:e;l=nn(n.left,l);r=nn(n.right,r)}if(n.operator==='%')return`fmod(${l}, ${r})`;
  if(/^[!=]==?$/.test(n.operator)){const e=n.operator[0]==='=';if(!lit(n.left)&&!lit(n.right)&&!(find(n.left.name)||{}).int&&!/^(fl2|dv2)$/.test(n.left.name||''))return`${e?'':'not '}is_same(${l}, ${r})`;return`${e?'':'('}${e?'(':''}${l} ${e?'==':'!='} ${r})`}
  return`(${l} ${n.operator} ${r})`}
 case'LogicalExpression':{if(isBool(n))return cond(n);
  const l=expr(n.left);const[b,r]=buf(()=>expr(n.right));
  if(!b.length&&simple(n.left)){if(l==='true')return n.operator==='&&'?r:l;if(l==='false')return n.operator==='&&'?l:r;return n.operator==='||'?`(${l} if ${l} else ${r})`:n.operator==='&&'?`(${r} if ${l} else ${l})`:`(${l} if ${l} != null else ${r})`}
  const t=tmp();emit(`var ${t} = ${l}`);emit(n.operator==='||'?`if not ${t}:`:n.operator==='&&'?`if ${t}:`:`if ${t} == null:`);b.forEach(x=>out.push('\t'+x));emit(`\t${t} = ${r}`);return t}
 case'ConditionalExpression':{const c=cond(n.test);if(c==='true')return expr(n.consequent);if(c==='false')return expr(n.alternate);
  const[b1,a]=buf(()=>expr(n.consequent)),[b2,b]=buf(()=>expr(n.alternate));if(!b1.length&&!b2.length)return`(${a} if ${c} else ${b})`;
  const t=tmp();emit(`var ${t} = null`);emit(`if ${c}:`);b1.forEach(x=>out.push('\t'+x));emit(`\t${t} = ${a}`);emit('else:');b2.forEach(x=>out.push('\t'+x));emit(`\t${t} = ${b}`);return t}
 case'AssignmentExpression':{assign(n);return expr(n.left)}
 case'SequenceExpression':{n.expressions.slice(0,-1).forEach(exprStmt);return expr(n.expressions[n.expressions.length-1])}
 case'UpdateExpression':{const v=expr(n.argument);if(n.prefix){emit(`${v} ${n.operator[0]}= 1`);return v}const t=tmp();emit(`var ${t} = ${v}`);emit(`${v} ${n.operator[0]}= 1`);return t}
 case'CallExpression':return call(n);
 case'NewExpression':{const k=n.callee.property.name;if(k==='Vector3')return`V3.new(${args(n.arguments).join(', ')})`;if(k==='Quaternion')return'Q3.new()';throw new Error('new '+k)}
 case'ArrayExpression':return`[${args(n.elements).join(', ')}]`;
 case'ObjectExpression':{const ks=objlit(n);const names=ks.map(k=>k[0]);const body='{'+ks.map(([k,v])=>`"${k}": ${v}`).join(', ')+'}';
  if(n.bag)return`bag(${body})`;return body}
 case'ArrowFunctionExpression':{ // a plain local function
  const t=tmp();push();const ps=n.params.map(p=>{const q=p.type==='AssignmentPattern'?p.left:p;if(q.type==='ArrayPattern')throw new Error('pat');return{d:decl(q.name),def:p.type==='AssignmentPattern'?p.right:null}});
  emit(`var ${t} = func(${ps.map(p=>p.d.g+(p.def?' = null':'')).join(', ')}):`);ind++;const pv=inline;inline=[{ret:v=>emit(v==null?'return':`return ${v}`)}];
  ps.forEach(p=>{if(p.def){emit(`if ${p.d.g} == null:`);const[b,v]=buf(()=>expr(p.def));b.forEach(x=>out.push('\t'+x));emit(`\t${p.d.g} = ${v}`)}});
  if(n.body.type==='BlockStatement'){n.body.body.forEach(stmt)}else emit(`return ${expr(n.body)}`);inline=pv;ind--;pop();return t}
 }throw new Error('expr '+n.type+' '+S(n))}
function assign(n){const l=n.left;l.lhs=1;
 if(l.type==='ArrayPattern'){const t=tmp();const r=expr(n.right);emit(`var ${t} = ${r}`);l.elements.forEach((e,i)=>emit(`${expr(e)} = ${t}[${i}]`));return}
 const r=expr(n.right);const e=expr(l);emit(`${e} ${n.operator} ${r}`)}
function exprStmt(e){
 if(e.type==='AssignmentExpression')return assign(e);
 if(e.type==='UpdateExpression'){emit(`${expr(e.argument)} ${e.operator[0]}= 1`);return}
 if(e.type==='SequenceExpression')return e.expressions.forEach(exprStmt);
 if(e.type==='LogicalExpression'){emit(`if ${e.operator==='&&'?'':'not '}${cond(e.left)}:`);ind++;const k=out.length;exprStmt(e.right);if(out.length===k)emit('pass');ind--;return}
 const s=expr(e);if(/^_t\d+$/.test(s)||/^[\w.]+$/.test(s))return;emit(s)}
const block=b=>{ind++;push();const k=out.length;(b.type==='BlockStatement'?b.body:[b]).forEach(stmt);if(out.length===k)emit('pass');pop();ind--};
function stmt(s){switch(s.type){
 case'EmptyStatement':return;
 case'ExpressionStatement':return exprStmt(s.expression);
 case'BlockStatement':push();s.body.forEach(stmt);pop();return;
 case'VariableDeclaration':for(const d of s.declarations){
   if(d.id.type==='ArrayPattern'){const r=expr(d.init);const t=tmp();emit(`var ${t} = ${r}`);d.id.elements.forEach((e,i)=>{const q=decl(e.name);emit(`var ${q.g} = ${t}[${i}]`)});continue}
   const r=d.init?expr(d.init):'null';const b=d.init&&s.kind==='const'&&isBool(d.init);const str=d.id.name==='key'||d.id.name==='svK'||d.id.name==='svK0'||d.id.name==='sk';const q=decl(d.id.name,{bool:b,str});emit(`var ${q.g} = ${r}`)}return;
 case'IfStatement':{const c=cond(s.test);if(c==='false'){if(s.alternate){stmt(s.alternate)}return}if(c==='true'){stmt(s.consequent.type==='BlockStatement'?s.consequent:{type:'BlockStatement',body:[s.consequent]});return}
  emit(`if ${c}:`);block(s.consequent);if(s.alternate){emit('else:');block(s.alternate)}return}
 case'ReturnStatement':{if(inline.length){inline[inline.length-1].ret(s.argument?expr(s.argument):null);return}emit(s.argument?`return ${expr(s.argument)}`:'return');return}
 case'ForStatement':{push();const d=s.init.declarations[0],nm=d.id.name;let mod=0;W.full(s.body,x=>{if(x.type==='AssignmentExpression'&&x.left.name===nm||x.type==='UpdateExpression'&&x.argument.name===nm)mod=1});
  if(mod||s.test.type!=='BinaryExpression'||s.init.declarations.length>1)throw new Error('for '+S(s));
  const a=expr(d.init).replace(/\.0$/,''),e=expr(s.test.right).replace(/\.0$/,'');const q=decl(nm,{int:1});emit(`for ${q.g} in range(${a}, int(${e})${s.test.operator==='<='?' + 1':''}):`);const pl=inline;block(s.body);pop();return}
 case'ForOfStatement':{push();const it=expr(s.right);const id=s.left.declarations[0].id;if(id.type==='ArrayPattern'){const t=tmp();emit(`for ${t} in ${it}:`);ind++;id.elements.forEach((e,i)=>{const q=decl(e.name,{str:e.name==='n'});emit(`var ${q.g} = ${t}[${i}]`)});ind--;block(s.body)}else{const q=decl(id.name,{int:id.name==='i'});emit(`for ${q.g} in ${it}:`);block(s.body)}pop();return}
 case'WhileStatement':{const[b,c]=buf(()=>cond(s.test));if(b.length)throw new Error('while');emit(`while ${c}:`);block(s.body);return}
 case'ContinueStatement':emit('continue');return;case'BreakStatement':emit('break');return;
 case'TryStatement':stmt(s.block);return;
 }throw new Error('stmt '+s.type+' '+S(s))}
function fn(name,node,isStatic){used=new Set();push();tmpN=0;inline=[];const ps=node.params.map(p=>{const q=p.type==='AssignmentPattern'?p.left:p;return{d:decl(q.name),def:p.type==='AssignmentPattern'?expr(p.right):null}});
 // trailing arguments a caller may leave out
 const opt={orient:7,armFree:5,gripElbow:5,gripHand:6,moveTo:3}[name];
 emit(`func ${name==='local'?'local_':name}(${ps.map((p,i)=>p.d.g+(p.def?' = '+p.def:opt!=null&&i>=opt?' = null':'')).join(', ')}):`);block(node.body);emit('');pop()}
// ---- names
for(const n of ast.body)if(n.type==='FunctionDeclaration')HELP.add(n.id.name);
const cls=ast.body.find(n=>n.type==='ClassDeclaration');for(const m of cls.body.body)METH.add(m.key.name);
W.full(ast,n=>{if(n.type==='MemberExpression'&&!n.computed){if(n.object.type==='ThisExpression'||(n.object.name==='a'&&/^(_|fem|armK|gr|jp|pen|lefty|joints|paddle|swing|serve|prep|face|pos|yaw|r$|f$)/.test(n.property.name))){if(!METH.has(n.property.name))SELFV.add(n.property.name)}
 else if(n.object.name!=='Math'&&n.object.name!=='G'&&!TABLES.has(n.object.name)&&!(n.property.name==='length'))BAG.add(n.property.name)}
 if(n.type==='AssignmentExpression'&&n.right){const nm=n.left.property&&n.left.property.name;const mark=x=>{if(x.type==='ObjectExpression')x.bag=1;if(x.type==='LogicalExpression')mark(x.right);if(x.type==='AssignmentExpression')mark(x.right)};if(/^(swing|prep|serve|react|celeO|step|move|_np|_npH|_npE|_npM|_wsm|_af|_afw|bends|bendW|jump|_inr|fhRel|_tf|_qin|_gazeLock|fhLock|pendMove)$/.test(nm||''))mark(n.right)}});
const PROTO=new Set('clone copy set add sub addScaledVector multiplyScalar divideScalar length lengthSq dot cross normalize lerp setY setLength clampLength distanceTo distanceToSquared negate applyAxisAngle applyQuaternion angleTo slerp invert multiply premultiply equals test map forEach some findIndex reverse x y z localToWorld updateMatrixWorld getWorldPosition setFromUnitVectors setFromRotationMatrix makeBasis setFromAxisAngle position quaternion scale lookAt call includes Vector3 Quaternion Matrix4 name type'.split(' '));
for(const p of PROTO)BAG.delete(p);
const TB=[];for(const n of ast.body)if(n.type==='VariableDeclaration'){const d=n.declarations[0],k=d.id.name;if(k==='CELE'){TB.push([k,d.init]);continue}TB.push([k,d.init])}
for(const n of ast.body)if(n.type==='FunctionDeclaration')fn(n.id.name,n);
for(const m of cls.body.body)fn(m.key.name,m.value);
// celebrations: f(p) as methods
const cele=TB.find(t=>t[0]==='CELE')[1];const CN=[];for(const p of cele.properties){const f=p.value.properties.find(q=>q.key.name==='f'),lh=p.value.properties.find(q=>q.key.name==='Lh');W.full(f.value,x=>{if(x.type==='ReturnStatement'&&x.argument.type==='ObjectExpression')x.argument.bag=1});fn('cele_'+p.key.name,f.value);CN.push([p.key.name,lh?lh.value.value:null])}
const val=n=>n.type==='ObjectExpression'?'{'+n.properties.map(p=>`"${p.key.name}": ${val(p.value)}`).join(', ')+'}':n.type==='ArrayExpression'?'['+n.elements.map(val).join(', ')+']':n.type==='UnaryExpression'?'-'+num(n.argument.value):typeof n.value==='number'?num(n.value):String(n.value);
let head=`class_name Motion
extends RefCounted
## How a player moves: the web game's own motion code, carried over line by line by tools/web/port/gd.cjs.
## Generated file: change the converter or its input, not this.

const V3 = preload("res://scripts/motion/v3.gd")
const Q3 = preload("res://scripts/motion/q3.gd")
const Node3 = preload("res://scripts/motion/node3.gd")
signal snd(name)
`;
for(const k in NUM)head+=`const ${k} := ${num(NUM[k])}\n`;
for(const[k,v]of TB)if(k!=='CELE')head+=`const ${k} := ${val(v)}\n`;
head+=`const HOME_Z := [1.92, -1.92]\nconst BAG := {${[...BAG].map(k=>`"${k}": null`).join(', ')}}\nstatic var UP = V3.new(0.0, 1.0, 0.0)\nvar G := {}\nvar CHARGE := [null, null]\nvar mates := []\nvar in_match := true\nvar focus := "spin"\nvar clock := 0.0\nvar CELE := {${CN.map(([k,l])=>`"${k}": {"Lh": ${l?`"${l}"`:'null'}, "f": cele_${k}}`).join(', ')}}\n`;
for(const p of ['dt'])0;
const extra=['fem','armK'];extra.forEach(e=>SELFV.add(e));
['G','CHARGE','focus'].forEach(e=>SELFV.delete(e));
head+=[...SELFV].map(v=>`var ${v} = null`).join('\n')+'\n\n';
head+=fs.readFileSync('extra.gd','utf8')+'\n';
fs.writeFileSync(process.argv[2],head+out.join('\n')+'\n');console.log('lines',out.length,'vars',SELFV.size,'bag',BAG.size,[...BAG].join(' '));
