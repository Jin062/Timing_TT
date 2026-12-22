// Daily challenge: everyone gets the same opponent, venue and gear for the calendar day, three tries, and a score out of
// 1000 to compare with friends. It is an ordinary match against the computer, set up from the date.
const DC_TRIES=3, DC_LV=[2,0,1,1,2,2,3], DC_LOAN={blade:'ARDEN Pine 5',fh:'ARDEN Soft',bh:'ARDEN Soft',fhCol:'red',bhCol:'black'};   // by weekday, Sunday first
const DC_SITE='https://timing-tabletennis.pages.dev/';
const dcDay=()=>dayKey().replace(/-/g,'');
const dcRand=s=>{ let h=2166136261; for(const c of s) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; return ()=>{ h=(h+0x6D2B79F5)>>>0; let t=Math.imul(h^(h>>>15),h|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; };
function dcSpec(day){ const r=dcRand('tt'+day), st=Object.keys(CPU_STYLE_PRESETS), vn=Object.keys(VENUES), wd=new Date(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6)).getDay();
  return {day,lv:DC_LV[wd],style:st[Math.floor(r()*st.length)],venue:vn[Math.floor(r()*vn.length)],first:r()<.5?0:1}; }
function dcState(){ const d=dcDay(); if(!SEAS.dc||SEAS.dc.d!==d) SEAS.dc={d,n:0,best:0,done:false,w:''}; return SEAS.dc; }
const dcGrade=n=>n>=900?'S':n>=750?'A':n>=550?'B':n>=350?'C':'D';
function dcScore(){ const S=G.stat||{}, hits=(S.hits&&S.hits[0])||0, perf=(S.perf&&S.perf[0])||0, me=G.score[0], op=G.score[1], won=G.winner===0;
  const match=won?400+Math.min(210,30*Math.max(0,me-op)):Math.min(240,me*40);
  return Math.min(1000,Math.round(match+(hits?perf/hits:0)*250*Math.min(1,hits/12)+Math.min(20,S.maxR||0)*7)); }
// a friend's shared link: ?c=20261222-742
const DC_FRIEND=(()=>{ try{ const m=/^(\d{8})-(\d{1,4})$/.exec(new URLSearchParams(location.search).get('c')||''); return m&&+m[2]<=1000?{d:m[1],n:+m[2]}:null; }catch(e){ return null; } })();
const dcFriend=()=>DC_FRIEND&&DC_FRIEND.d===dcDay()?DC_FRIEND.n:null;

startGame=(f=>function(first){
  const d=pick.daily&&pick.mode==='cpu'?pick.daily:null; if(!d){ G.daily=null; return f(first); }
  // the match may not start yet (an ad first): then nothing is used up and the borrowed gear goes back
  const was=G.stat, own=G.mainGear0||{...GEAR[0]}, rnd=Math.random, venue=SET.venue, cond=SET.cond;
  G.mainGear0=null; Object.assign(GEAR[0],own,DC_LOAN); G.daily=d; SET.venue=d.venue; SET.cond='venue';   // the venue's own trait, no random cards
  Math.random=dcRand('gear'+d.day);
  try{ f(d.first); }finally{ Math.random=rnd; SET.venue=venue; SET.cond=cond; }
  if(G.stat===was){ Object.assign(GEAR[0],own); G.daily=null; return; }
  G.mainGear0=own; const st=dcState(); if(st.d===d.day){ st.n++; ssSave(); } stat('daily');
})(startGame);
goHome=(f=>function(s){ G.daily=null; return f(s); })(goHome);
cpuAdapt=(f=>function(lv){ return G.daily?0:f(lv); })(cpuAdapt);           // the self-adjusting difficulty would make it unfair
cpuAdaptNote=(f=>function(lv,won){ if(!G.daily) f(lv,won); })(cpuAdaptNote);
function dcPlay(){ const st=dcState(); if(st.n>=DC_TRIES){ toast2(mt('오늘 기회를 다 썼어요. 내일 새 상대가 와요.')); return false; }
  const s=dcSpec(st.d); pick={mode:'cpu',lv:s.lv,tg:7,cpuStyle:s.style,daily:s}; startGame(s.first); return true; }
document.addEventListener('click',e=>{ if(!G.daily||G.phase!=='over'||!e.target.closest||!e.target.closest('#again')) return; e.stopImmediatePropagation(); e.preventDefault(); if(dcState().n>=DC_TRIES||dcDay()!==G.daily.day) goHome('main'); else dcPlay(); },true);

async function dcShare(score,line){ const day=dcDay(), link=portalKind()?'':'\n'+DC_SITE+'?c='+day+'-'+score;
  const t=`${trS('타이밍 탁구')} · ${mt('오늘의 챌린지')} ${+day.slice(4,6)}/${+day.slice(6)}\n${mt('{n}점',{n:score})} (${dcGrade(score)})${line?' · '+line:''}${link}`; stat('share');
  if(COARSE&&navigator.share){ try{ await navigator.share({text:t}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  try{ await navigator.clipboard.writeText(t); }catch(e){ const a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); try{ document.execCommand('copy'); }catch(_){} a.remove(); }
  toast2(mt('점수를 복사했어요. 붙여 넣어 보내 주세요.')); }

function dcOpen(){ const st=dcState(), s=dcSpec(st.d), left=Math.max(0,DC_TRIES-st.n), fr=dcFriend(), d=modDialog('dcDlg',mt('오늘의 챌린지'));
  d.style.setProperty('--sc','#ff9b3d');
  d.firstChild.innerHTML=`<header><div><small>${+st.d.slice(4,6)}/${+st.d.slice(6)}</small><h2>${mt('오늘의 챌린지')}</h2></div><button class="modx" data-x aria-label="${mt('닫기')}">✕</button></header>
    <p class="modnote">${mt('모두가 같은 상대, 같은 경기장, 같은 장비로 겨뤄요.')}</p>
    <dl class="dcinfo"><div><dt>${mt('오늘의 상대')}</dt><dd>${trS(CPU_STYLE_PRESETS[s.style].name)} · ${trS(['쉬움','보통','어려움','프로'][s.lv])}</dd></div><div><dt>${mt('경기장')}</dt><dd>${trS(VENUES[s.venue].name)}</dd></div><div><dt>${mt('규칙')}</dt><dd>${mt('7점 먼저 따면 승리')}</dd></div></dl>
    ${fr!=null?`<p class="dcfr">${mt('친구 점수 {n}점',{n:fr})}</p>`:''}
    ${st.done?`<div class="dcbest"><span>${mt('오늘 최고 점수')}</span><b>${st.best}</b><em>${dcGrade(st.best)}</em></div>`:''}
    <p class="dcleft">${left?mt('오늘 {n}번 더 할 수 있어요',{n:left}):mt('오늘 기회를 다 썼어요. 내일 새 상대가 와요.')}</p>
    <div class="modbtns">${left?`<button class="modgo" data-dc="go">${mt('도전하기')}</button>`:''}${st.done?`<button class="${left?'modsub':'modgo'}" data-dc="share">${mt('점수 공유하기')}</button>`:''}</div>`;
  if(!d.wired){ d.wired=true; d.addEventListener('click',e=>{ const b=e.target.closest('[data-dc]'); if(!b) return; if(b.dataset.dc==='go'){ d.hidden=true; if(!dcPlay()) d.close(); } else { const c=dcState(); dcShare(c.best,c.w); } }); }
  d.open(); }

// ---- result screen: the challenge score first, then what the season gained ----
metaAfter=(f=>function(rm,ctx){
  SS_GOT.pts=0; SS_GOT.items=[]; let dc=null;
  if(G.daily&&G.mode==='cpu'){ const st=dcState(), n=dcScore(); dc={n,first:!st.done,rec:n>st.best}; if(st.d===G.daily.day){ if(!st.done){ st.done=true; try{ ssAdd(SS_DAILY); }catch(e){} } if(n>=st.best){ st.best=n; st.w=G.score[0]+':'+G.score[1]; } ssSave(); } }
  f(rm,ctx); if(G&&G.mode!=='demo'&&!G.tut) stat('match');
  let box=$('modRes'); if(!box){ box=document.createElement('div'); box.id='modRes'; $('resGrid').before(box); box.addEventListener('click',e=>{ if(e.target.closest('[data-share]')) dcShare(+box.dataset.n,`${G.score[0]}:${G.score[1]}`); }); }
  const show=(dc||SS_GOT.pts>0)&&!$('resGrid').hidden&&G.mode!=='2p'; box.hidden=!show; if(!show) return;
  const fr=dcFriend(), nx=SS_AT.find(v=>SEAS.sp<v); box.dataset.n=dc?dc.n:0; box.style.setProperty('--sc',ssNow().th.c);
  box.innerHTML=(dc?`<div class="mrdc"><span>${mt('챌린지 점수')}</span><b>${dc.n}</b><em>${dcGrade(dc.n)}</em>${fr!=null?`<small>${dc.n>fr?mt('친구 점수를 넘었어요!'):mt('친구 점수 {n}점',{n:fr})}</small>`:''}<button data-share>${mt('점수 공유하기')}</button></div>`:'')
    +`<div class="mrss"><span>${mt('시즌 포인트')} <b>+${SS_GOT.pts}</b></span><i class="modbar"><u style="width:${Math.min(100,SEAS.sp/SS_AT[7]*100)}%"></u></i><small>${nx?mt('다음 보상까지 {n}점',{n:nx-SEAS.sp}):mt('모든 보상을 받았어요')}</small></div>`
    +SS_GOT.items.map(it=>`<div class="mrgot">${ssSwatch(it)}<span><small>${mt('새 시즌 보상')}</small><b>${mt(it[1].name)}</b></span></div>`).join('');
  if(dc) $('again').textContent=mt(dcState().n<DC_TRIES?'한 번 더 도전':'메인으로 돌아가기');
})(metaAfter);

// ---- home: two cards under the modes ----
function modHome(){ const mg=document.querySelector('#home .modegrid'); if(!mg) return; let el=$('modToday');
  if(!el){ el=document.createElement('div'); el.id='modToday'; el.innerHTML='<button id="dcOpen"><b></b><small></small></button><button id="ssOpen"><b></b><small></small><i class="modbar"><u></u></i></button>'; mg.after(el);
    $('dcOpen').addEventListener('click',dcOpen); $('ssOpen').addEventListener('click',ssOpen);
    const g=$('guideOpen'), sm=document.querySelector('#home .hsmall'); if(g&&sm&&$('homeTechOpen')&&$('homeTechOpen').hidden){ g.className='hsbtn'; g.innerHTML=trS('게임 설명'); sm.prepend(g); } }
  const S=ssRoll(), st=dcState(), left=Math.max(0,DC_TRIES-st.n), fr=dcFriend(); el.hidden=!REC.games&&fr==null; el.style.setProperty('--sc',S.th.c);
  const put=(id,b,s)=>{ const e=$(id), x=e.querySelector('b'), y=e.querySelector('small'); if(x.textContent!==b) x.textContent=b; if(y.textContent!==s) y.textContent=s; };
  put('dcOpen',mt('오늘의 챌린지'),st.done?mt('최고 {a}점 · {b}번 남음',{a:st.best,b:left}):fr!=null?mt('친구 점수 {n}점',{n:fr}):trS(CPU_STYLE_PRESETS[dcSpec(st.d).style].name));
  put('ssOpen',`${mt('시즌 {n}',{n:S.s+1})} · ${mt(S.th.name)}`,`${mt('{n}일 남음',{n:S.left})}`); $('ssOpen').querySelector('u').style.width=Math.min(100,SEAS.sp/SS_AT[7]*100)+'%'; }
metaHome=(f=>function(){ f(); try{ modHome(); }catch(e){ console.warn('[today]',e); } })(metaHome);
if(DC_FRIEND&&!portalKind()) setTimeout(()=>{ if(dcFriend()!=null&&!$('home').hidden&&HOME.screen==='main'&&REC.games) dcOpen(); },2500);
