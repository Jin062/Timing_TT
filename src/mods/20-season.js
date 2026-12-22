// Seasons: 42 days each, everything free. Season points = the XP a player earns, so there is nothing new to learn.
// Rewards are looks only (balls, tape, uniforms), never strength. No Ping here: the server wallet decides what may pay
// Ping (supabase/wallet.sql). Two extra looks open with a rewarded ad, shown only where an ad network is running.
const SS_START=Date.UTC(2026,11,21)/864e5, SS_LEN=42, SS_AT=[300,800,1500,2400,3500,4800,6200,7800], SS_BONUS_AT=[600,3000], SS_DAILY=150;
const SS_THEMES=(()=>{
  const dark='rgba(0,0,0,.72)';
  const kit=(id,name,ref,base,trim,num,shorts)=>['kit',{id,v2:id,rar:'legend',name,ref,base,trim,tip:trim,num,sl:[base,base],shorts,band:trim,em:trim,emInk:shorts,nameInk:'#ffffff',nameEdge:dark,glow:0,aiKit:id}];
  const ball=(id,name,o)=>['ball',{id,name,desc:'시즌 한정 보상이에요.',band:null,...o}];
  const tape=(k,id,name,css)=>[k,{id,name,css}];
  return [
  {name:'프로스트',c:'#8fd0ff',free:[
    tape('edge','ss1e1','서리 줄','linear-gradient(90deg,#dff3ff,#8fd0ff,#ffffff,#8fd0ff,#dff3ff)'),
    ball('ss1b1','얼음 결정 공',{grad:['#7fb8e6','#eef9ff','#6aa6dc'],frost:'#ffffff',ring:'#e6f7ff',seam:'#3d6f9c',em:0x14304a}),
    tape('grip','ss1g1','겨울 니트','repeating-linear-gradient(45deg,#c33b45 0 3px,#f4f1ea 3px 5px,#2c4a7a 5px 8px)'),
    kit('ss1a','눈꽃 날개','추위를 가르는 은빛 날개 무늬예요.','#06303a','#a9b4e6','#f2f5ff','#052830'),
    tape('edge','ss1e2','빙하','linear-gradient(90deg,#0f3a5c,#3fa0d8,#c9f0ff,#3fa0d8,#0f3a5c)'),
    ball('ss1b2','눈보라 공',{grad:['#23406e','#5f8fc8','#dcecff'],dots:'#ffffff',ring:'#cfe4ff',seam:'#16294a',em:0x0e1f3a}),
    tape('grip','ss1g2','설원','linear-gradient(135deg,#dfe9f5,#ffffff 50%,#c2d4e8)'),
    kit('ss1b','깊은 얼음','짙은 물빛 위로 파란 날개가 펼쳐져요.','#08344a','#3c62e6','#e8f1ff','#062a3c')],
   bonus:[ball('ss1b3','오로라 공',{grad:['#0f5a50','#3ee6c0','#6a5cff'],dots:'#ffffff',ring:'#dffff6',seam:'#0a2f3a',em:0x0a3a34}),tape('edge','ss1e3','설원','linear-gradient(90deg,#f7fbff,#cfe0f0,#f7fbff)')]},
  {name:'블로섬',c:'#ff8fc4',free:[
    tape('edge','ss2e1','꽃잎 줄','linear-gradient(90deg,#ffd9e8,#ff8fc4,#fff3f8,#ff8fc4,#ffd9e8)'),
    ball('ss2b1','꽃비 공',{grad:['#ff9ecb','#ffe9f3','#e77ab4'],dots:'#ffffff',ring:'#fff0f7',seam:'#9c2a66',em:0x3a0c24}),
    tape('grip','ss2g1','봄 체크','repeating-linear-gradient(45deg,#ffd0e2 0 4px,#ffffff 4px 7px,#9fd8b0 7px 10px)'),
    kit('ss2a','꽃바람','보랏빛 바탕을 분홍 속도선이 가로질러요.','#3b0a5c','#e44fd0','#ffe6fb','#33084f'),
    tape('edge','ss2e2','자줏빛','linear-gradient(90deg,#4a0f3c,#c23a8a,#ffb0dc,#c23a8a,#4a0f3c)'),
    ball('ss2b2','자두 공',{grad:['#3c0f3a','#8f2f72','#5a1850'],ring:'#ffd0ea',seam:'#250822',em:0x2a0a24}),
    tape('grip','ss2g2','벚나무','repeating-linear-gradient(90deg,#6a3040 0 3px,#8f4a58 3px 7px)'),
    kit('ss2b','자두꽃','자두색 바탕에 꽃잎 같은 줄무늬가 흘러요.','#3a1a1e','#f0468c','#ffeaf2','#301418')],
   bonus:[ball('ss2b3','새싹 공',{grad:['#4f9a4a','#c8f0a0','#76c065'],ring:'#f0ffe0',seam:'#25502a',em:0x12300f}),tape('edge','ss2e3','벚나무','linear-gradient(90deg,#6a3040,#c98a98,#6a3040)')]},
  {name:'미드나잇',c:'#5fe0c8',free:[
    tape('edge','ss3e1','새벽 줄','linear-gradient(90deg,#101a30,#5b6fc0,#f0b8a0,#5b6fc0,#101a30)'),
    ball('ss3b1','별밤 공',{grad:['#0c1230','#26326e','#101a40'],dots:'#fff6d0',ring:'#cfd8ff',seam:'#8fa0e0',em:0x141c44}),
    tape('grip','ss3g1','먹구름','linear-gradient(135deg,#23272f,#4a515e 50%,#23272f)'),
    kit('ss3a','민트 물결','검은 바탕에 민트빛 물결이 지나가요.','#121214','#4fd8c0','#dffcf5','#0e0e10'),
    tape('edge','ss3e2','청록 빛','linear-gradient(90deg,#06302e,#22c8b0,#c8fff4,#22c8b0,#06302e)'),
    ball('ss3b2','민트 네온 공',{base:'#0f141a',band:'#4ff0d0',ring:'#e4fff9',seam:'#4ff0d0',em:0x063028}),
    tape('grip','ss3g2','밤하늘','linear-gradient(135deg,#0d1430,#2a3a80 50%,#0d1430)'),
    kit('ss3b','초승달','어둠 속에 청록 초승달이 떠 있어요.','#141414','#46c4e0','#e2faff','#101010')],
   bonus:[ball('ss3b3','심해 공',{grad:['#03202e','#0a5a70','#04283a'],dots:'#8ff0ff',ring:'#b8f4ff',seam:'#02141e',em:0x052a36}),tape('edge','ss3e3','밤하늘','linear-gradient(90deg,#0d1430,#3a4a9a,#0d1430)')]},
  {name:'엠버',c:'#ff7a4a',free:[
    tape('edge','ss4e1','불씨 줄','linear-gradient(90deg,#2a0c06,#e0481a,#ffc08a,#e0481a,#2a0c06)'),
    ball('ss4b1','용암 공',{grad:['#3a0a06','#e0401a','#ff9a3a'],flame:'#ffd08a',ring:'#ffe0c0',seam:'#2a0604',em:0x5a1a06}),
    tape('grip','ss4g1','그을린 나무','repeating-linear-gradient(90deg,#2a1c14 0 3px,#4a3224 3px 7px)'),
    kit('ss4a','노을 리본','올리브빛 바탕에 노을색 리본이 감겨요.','#33400a','#ff9a5a','#fff4e0','#2b3608'),
    tape('edge','ss4e2','마그마','repeating-linear-gradient(45deg,#1a1210 0 4px,#e0481a 4px 6px)'),
    ball('ss4b2','숯불 공',{base:'#1c1614',band:'#ff5a2a',ring:'#ffd0b8',seam:'#ff5a2a',em:0x3a1004}),
    tape('grip','ss4g2','벽난로','linear-gradient(135deg,#5a1a10,#b8482a 50%,#5a1a10)'),
    kit('ss4b','불티','검은 바탕을 붉은 불티가 가르며 올라가요.','#161414','#f03a30','#ffe6e2','#121010')],
   bonus:[ball('ss4b3','구리 공',{grad:['#6a3416','#e09a62','#8a4a24'],ring:'#ffe2cc',seam:'#4a220e',em:0x3a1c0a}),tape('edge','ss4e3','벽난로','linear-gradient(90deg,#5a1a10,#d0603a,#5a1a10)')]}];
})();
const SS_BY={ball:[BALLS,BALL_BY],edge:[EDGES,EDGE_BY],grip:[GRIPS,GRIP_BY],kit:[KITS,KIT_BY]}, SS_KIND={ball:'공',edge:'엣지 테이프',grip:'그립 테이프',kit:'유니폼'};
for(const th of SS_THEMES) for(const [k,x] of [...th.free,...th.bonus]){ x.reward=x.id; if(k==='kit') x.grp='v2'; SS_BY[k][0].push(x); SS_BY[k][1][x.id]=x; }

const dayNum=()=>{ const d=new Date(); return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5; };
function ssNow(){ const d=Math.max(0,dayNum()-SS_START), s=Math.floor(d/SS_LEN); return {s,left:SS_LEN-d%SS_LEN,th:SS_THEMES[s%SS_THEMES.length]}; }
// saved as tt3d-season: {s: season, sp: points, own: [item ids], eq: {slot: id}, dc: {d: day, n: tries, best, w: 'my:opp'}}
const ssClean=v=>{ v=v&&typeof v==='object'?v:{}; const o={s:+v.s||0,sp:Math.max(0,Math.floor(+v.sp||0)),own:Array.isArray(v.own)?v.own.filter(x=>typeof x==='string'&&/^ss\d/.test(x)):[],eq:v.eq&&typeof v.eq==='object'?v.eq:{},dc:null};
  const c=v.dc; if(c&&typeof c==='object'&&/^\d{8}$/.test(c.d)) o.dc={d:c.d,n:+c.n||0,best:Math.min(1000,+c.best||0),done:!!c.done,w:/^\d+:\d+$/.test(c.w)?c.w:''}; return o; };
let SEAS=ssClean(accJ(localStorage.getItem('tt3d-season')));
function ssSave(){ try{ localStorage.setItem('tt3d-season',JSON.stringify(SEAS)); }catch(e){} }
function ssRoll(){ const n=ssNow(); if(SEAS.s!==n.s){ SEAS.s=n.s; SEAS.sp=0; ssSave(); } return n; }
function ssMerge(a,b){ a=ssClean(a); b=ssClean(b); const hi=a.s!==b.s?(a.s>b.s?a:b):(a.sp>=b.sp?a:b), o={...hi,own:[...new Set([...a.own,...b.own])],eq:a.eq};
  if(a.dc&&b.dc&&a.dc.d===b.dc.d){ const t=a.dc.best>=b.dc.best?a.dc:b.dc; o.dc={...t,n:Math.max(a.dc.n,b.dc.n),done:a.dc.done||b.dc.done}; } else o.dc=!a.dc||(b.dc&&b.dc.d>a.dc.d)?b.dc:a.dc;
  return o; }
if(!ACC_KEYS.includes('tt3d-season')) ACC_KEYS.push('tt3d-season');
accMerge=(f=>function(local,cloud){ const m=f(local,cloud), a=accJ(local['tt3d-season']), b=accJ(cloud['tt3d-season']); if(a&&b) m['tt3d-season']=JSON.stringify(ssMerge(a,b)); return m; })(accMerge);
achGot=(f=>function(id){ return typeof id==='string'&&/^ss\d/.test(id)?PREVIEW_UNLOCK_ALL||SEAS.own.includes(id):f(id); })(achGot);
kitHow=(f=>function(k){ return k&&/^ss\d/.test(k.id)?mt('시즌 보상'):f(k); })(kitHow);

// Gear is loaded and checked before the modules run, so season items are unknown at that moment and fall back to the
// default. They are remembered here and put back on.
function ssEquip(k,id){ const g=G.mainGear0||GEAR[0]; g[k]=id; GEAR[0][k]=id; saveGear(); if(k==='kit') applyKits(); else applyPaddleLook(0); }
saveGear=(f=>function(){ const own=G.mainGear0, eq={}; for(const k in SS_BY){ const v=(own&&own[k])||GEAR[0][k]; if(/^ss\d/.test(v||'')) eq[k]=v; }
  if(JSON.stringify(eq)!==JSON.stringify(SEAS.eq)){ SEAS.eq=eq; ssSave(); }
  if(G.daily&&own){ const loan=GEAR[0]; GEAR[0]={...loan,blade:own.blade,fh:own.fh,bh:own.bh,fhCol:own.fhCol,bhCol:own.bhCol}; try{ f(); }finally{ GEAR[0]=loan; } } else f(); })(saveGear);
{ let any=false; for(const k in SS_BY){ const id=SEAS.eq[k]; if(id&&SS_BY[k][1][id]&&achGot(id)&&GEAR[0][k]!==id){ GEAR[0][k]=id; any=true; } }
  if(any) setTimeout(()=>{ try{ saveGear(); applyKits(); applyPaddleLook(0); }catch(e){ console.warn('[season]',e); } },0); }

const SS_GOT={pts:0,items:[]};   // what the match just finished added (shown on the result screen)
function ssAdd(n){ const S=ssRoll(); n=Math.max(0,Math.round(n)); if(!n) return; SEAS.sp+=n; SS_GOT.pts+=n;
  S.th.free.forEach(([k,x],i)=>{ if(SEAS.sp>=SS_AT[i]&&!SEAS.own.includes(x.id)){ SEAS.own.push(x.id); SS_GOT.items.push([k,x]); } }); ssSave(); }
xpAdd=(f=>function(n){ try{ ssAdd(n); }catch(e){ console.warn('[season]',e); } return f(n); })(xpAdd);

const ssSwatch=([k,x])=>k==='kit'?`<span class="sssw kit"><img src="kits/${x.aiKit}_front.webp" alt="" loading="lazy"></span>`:k==='ball'?`<span class="sssw"><img src="${ballPreview(x.id)}" alt=""></span>`:`<span class="sssw tape"><i style="background:${x.css}"></i></span>`;
function modDialog(id,label){ let d=$(id); if(d) return d; d=document.createElement('div'); d.id=id; d.className='moddlg'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label',label);
  d.innerHTML='<div class="modcard" tabindex="-1"></div>'; document.body.appendChild(d); d.back=null;
  d.close=()=>{ d.hidden=true; if(d.back&&d.back.isConnected&&HOME.kbd) d.back.focus(); modHome(); };
  d.open=()=>{ d.back=document.activeElement; d.hidden=false; d.firstChild.scrollTop=0; d.firstChild.focus({preventScroll:true}); };
  d.addEventListener('click',e=>{ if(e.target===d||e.target.closest('[data-x]')) d.close(); });
  d.addEventListener('keydown',e=>{ if(e.key!=='Tab') return; const f=[...d.querySelectorAll('button:not([disabled])')], a=document.activeElement; if(!f.length) return;
    if(e.shiftKey&&(a===f[0]||a===d.firstChild)){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey&&a===f[f.length-1]){ e.preventDefault(); f[0].focus(); } });
  window.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!d.hidden){ e.stopImmediatePropagation(); d.close(); } },true); return d; }
function ssRender(){ const S=ssRoll(), d=modDialog('ssDlg',mt('시즌 보상')), nx=SS_AT.find((v,i)=>SEAS.sp<v), ads=ADS.can();
  const cell=([k,x],at,ad)=>{ const own=SEAS.own.includes(x.id), on=GEAR[0][k]===x.id, open=SEAS.sp>=at;
    const act=own?(k==='ball'||k==='kit'?`<button data-eq="${k}:${x.id}" ${on?'disabled':''}>${mt(on?'착용 중':'착용')}</button>`:`<em>✓ ${mt('받음')}</em>`)
      :ad&&open?`<button data-ad="${k}:${x.id}">▶ ${mt('광고 보고 받기')}</button>`:`<em>${at.toLocaleString('en-US')}</em>`;
    return `<li class="${own?'own':open?'open':'lock'}">${ssSwatch([k,x])}<b>${mt(x.name)}</b><small>${mt(SS_KIND[k])}</small>${act}</li>`; };
  d.style.setProperty('--sc',S.th.c);
  d.firstChild.innerHTML=`<header><div><small>${mt('시즌 {n}',{n:S.s+1})} · ${mt('{n}일 남음',{n:S.left})}</small><h2>${mt(S.th.name)}</h2></div><button class="modx" data-x aria-label="${mt('닫기')}">✕</button></header>
    <div class="ssprog"><div><span>${mt('시즌 포인트')}</span><b>${SEAS.sp.toLocaleString('en-US')}</b><em>${nx?mt('다음 보상까지 {n}점',{n:(nx-SEAS.sp).toLocaleString('en-US')}):mt('모든 보상을 받았어요')}</em></div><i class="modbar"><u style="width:${Math.min(100,SEAS.sp/SS_AT[7]*100)}%"></u></i></div>
    <ul class="ssgrid">${S.th.free.map((it,i)=>cell(it,SS_AT[i])).join('')}${ads?S.th.bonus.map((it,i)=>cell(it,SS_BONUS_AT[i],true)).join(''):''}</ul>
    <p class="modnote">${mt('경기에서 얻는 XP만큼 쌓이고, 오늘의 챌린지를 처음 끝내면 {n}점을 더 받아요. 보상은 꾸미기 아이템이라 실력에는 영향이 없어요.',{n:SS_DAILY})}</p>`;
  return d; }
function ssOpen(){ const d=ssRender(); if(!d.wired){ d.wired=true; d.addEventListener('click',async e=>{ const q=e.target.closest('[data-eq]'), a=e.target.closest('[data-ad]');
    if(q){ const [k,id]=q.dataset.eq.split(':'); ssEquip(k,id); ssRender(); }
    else if(a){ a.disabled=true; const [,id]=a.dataset.ad.split(':'), ok=await ADS.rewarded('season'); if(ok){ if(!SEAS.own.includes(id)) SEAS.own.push(id); ssSave(); stat('ad'); } else toast2(adFailMsg()); ssRender(); } }); }
  d.open(); }
