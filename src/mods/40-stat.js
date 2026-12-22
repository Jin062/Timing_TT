// Anonymous daily counts for the owner (supabase/stats.sql): how many people opened the game today, how many came back
// the next day, how many matches were played. The browser itself decides "first time today" and sends only the name of a
// counter, never an id, so visits cannot be tied to a person or to each other. Own site only; if the server part is not
// installed it stops until the next visit.
const STAT={on:/^https:$/.test(location.protocol)&&/(^|\.)timing-tabletennis\.pages\.dev$/.test(location.hostname)&&!portalKind(),q:[],t:0};
function stat(k){ if(!STAT.on) return; STAT.q.push(k); clearTimeout(STAT.t); STAT.t=setTimeout(statSend,1500); }
function statSend(){ const k=STAT.q.splice(0,20); if(!k.length||!STAT.on) return;
  fetch(SUPA.url+'/rest/v1/rpc/tt_stat',{method:'POST',keepalive:true,headers:{apikey:SUPA.key,Authorization:'Bearer '+SUPA.key,'Content-Type':'application/json'},body:JSON.stringify({k})}).then(r=>{ if(!r.ok) STAT.on=false; }).catch(()=>{ STAT.on=false; }); }
function statOpen(){ if(!STAT.on) return; try{ const v=accJ(localStorage.getItem('tt3d-visit'))||{}, t=dayNum(); if(v.last===t) return;
    const k=['open']; if(v.first==null){ if(REC.games) v.first=t-999; else { v.first=t; k.push('new'); } } else if(t-v.first===1) k.push('d1'); else if(t-v.first===7) k.push('d7');
    v.last=t; localStorage.setItem('tt3d-visit',JSON.stringify(v)); k.forEach(stat); }catch(e){} }
setTimeout(statOpen,3000); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) statOpen(); });
{ const n=$('contactNote'); if(n&&!portalKind()){ const a=document.createElement('a'); a.href='privacy.html'; a.target='_blank'; a.rel='noopener'; a.textContent=mt('개인정보 안내'); n.append(' · ',a); } }
