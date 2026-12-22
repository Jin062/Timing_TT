// harness: loads public/index.html with an eval hook into the game's closure
const {chromium}=require('playwright'),fs=require('fs');
exports.open=async(o={})=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
const w=o.w||1280,h=o.h||720,m=!!o.m;const c=await b.newContext({viewport:{width:w,height:h},hasTouch:m,isMobile:m,locale:'ko-KR'});
await c.addInitScript(a=>{for(const k in a)if(localStorage.getItem(k)==null)localStorage.setItem(k,a[k])},Object.assign({'tt3d-settings':JSON.stringify({quality:o.q||'high',sound:false,bgm:false,...(o.set||{})}),'tt3d-tut':'1','tt3d-welcome':'1','tt3d-mtour':'1'},o.ls||{}));
const p=await c.newPage();p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);console.log('ERR',e.message)});
await p.route(/localhost:8099\/(index\.html)?(\?.*)?$/,r=>{let s=fs.readFileSync(o.html||'/home/user/Timing_TT/public/index.html','utf8');s=s.replace('\nrequestAnimationFrame(frame);\nboot();','\nwindow.__ev=s=>eval(s);\nrequestAnimationFrame(frame);\nboot();');r.fulfill({body:s,contentType:'text/html; charset=utf-8'})});
await p.route(/supabase\.co|googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8099/'+(o.qs||''));await p.waitForFunction(()=>/ready/.test(document.getElementById('boot')?.className||''),null,{timeout:90000});
if(!o.stay){await p.mouse.click(w/2,h*.75);await p.waitForTimeout(1500);await p.evaluate(()=>{const e=document.getElementById('welLater');if(e&&e.offsetParent)e.click()})}
p.ev=s=>p.evaluate(s=>{const r=window.__ev(s);return r===undefined?null:r},s);p.shot=n=>p.screenshot({path:'/tmp/w/'+n+'.jpg',type:'jpeg',quality:85,timeout:60000});return {b,p}};
