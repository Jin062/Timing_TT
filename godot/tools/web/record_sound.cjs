// renders the original game's own sound engine offline, one wav per variation
const {open}=require('./h.cjs'),fs=require('fs');
(async()=>{const {b,p}=await open({w:640,h:360,q:'low',set:{sound:true,vol:70,bgm:false}});
const J=[];const add=(n,type,o,len,k)=>{for(let i=0;i<k;i++)J.push([n+'_'+i,type,o,len])};
const P='{x:0,y:.95,z:1.6}',Q='{x:0,y:.95,z:-1.6}';
add('drive_n','racket',`{kind:'drive',p:${P},side:0,stroke:'fh'}`,.7,4);add('drive_f','racket',`{kind:'drive',p:${Q},side:1,stroke:'fh'}`,.7,4);
add('perfect','racket',`{kind:'drive',perfect:true,spin:1.15,atk:1,p:${P},side:0,stroke:'fh'}`,.8,4);
add('power_n','racket',`{kind:'drive',power:.8,atk:1,spin:1.1,p:${P},side:0,stroke:'fh'}`,.8,4);
add('smash_n','racket',`{kind:'smash',power:.9,atk:2,p:${P},side:0,stroke:'fh'}`,.9,4);add('smash_f','racket',`{kind:'smash',power:.9,atk:2,p:${Q},side:1,stroke:'fh'}`,.9,3);
add('cut_n','racket',`{kind:'cut',p:${P},side:0,stroke:'bh'}`,.7,4);add('cut_f','racket',`{kind:'cut',p:${Q},side:1,stroke:'bh'}`,.7,4);
add('bounce_n','bounce','{p:{x:0,y:.76,z:.9},spd:6}',.6,5);add('bounce_f','bounce','{p:{x:0,y:.76,z:-.9},spd:6}',.6,5);
add('floor','floor',`{p:{x:0,y:0,z:2.5}}`,1.6,3);add('net','net','{p:{x:0,y:.85,z:0}}',.6,3);add('tape','tape','{p:{x:0,y:.9,z:0}}',.5,3);
add('whiff','whoosh',`{p:${P},power:.3}`,.5,3);add('squeak','squeak',`{v:.6,p:{x:0,y:0,z:2}}`,.3,4);add('stomp','stomp',`{v:.7,p:{x:0,y:0,z:2}}`,.5,2);
add('clutch','clutch','{}',1.4,1);add('whoomp','impact','{v:.8}',.8,2);
const r=await p.evaluate(async J=>{const E=window.__ev;E("G.mode='cpu';SET.sound=true;SET.vol=70;sAudio()");
 for(let i=0;i<60;i++){if(E("AU.buf&&Object.values(AU.buf).reduce((a,l)=>a+l.filter(Boolean).length,0)")>=14)break;await new Promise(r=>setTimeout(r,100))}
 window.__buf=E('AU.buf');const out={room:E('VEN.cur'),n:E("Object.entries(AU.buf).map(([k,l])=>k+l.length).join()")};
 E("try{setVenue&&setVenue('champ')}catch(e){}");
 const enc=b=>{const n=b.length,L=b.getChannelData(0),R=b.numberOfChannels>1?b.getChannelData(1):L,d=new Int16Array(n);let pk=0;for(let i=0;i<n;i++){const v=(L[i]+R[i])/2;pk=Math.max(pk,Math.abs(v));d[i]=Math.max(-1,Math.min(1,v))*32767}let s='';const u=new Uint8Array(d.buffer);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return[btoa(s),pk]};
 const run=async(len,js)=>{const c=new OfflineAudioContext(2,Math.ceil(44100*len),44100);window.__c=c;E("ac=window.__c;['master','bus','conv','wet','send','body','bodyIn','noise','fire','room'].forEach(k=>AU[k]=null);AU.buf=window.__buf;AU.loading=false;VEN.cur='champ';G.mode='cpu';sAudio();"+js);return enc(await c.startRendering())};
 for(const [n,t,o,len] of J) out[n]=await run(len,`sound('${t}',${o})`);
 for(const k of ['go','back','tap','pad']) out['ui_'+k]=await run(.2,`sUI('${k}')`);
 return out},J);
fs.mkdirSync('/tmp/w/wav',{recursive:true});console.log(r.room,r.n);delete r.room;delete r.n;
for(const n in r){const pcm=Buffer.from(r[n][0],'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(88200,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);fs.writeFileSync('/tmp/w/wav/'+n+'.wav',Buffer.concat([h,pcm]))}
console.log(Object.entries(r).map(([k,v])=>k+':'+v[1].toFixed(2)).join(' '));await b.close()})()
