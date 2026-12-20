// Regenerates supabase/wallet_prices.sql (the server's price list) from the game's own tables.
// Run after changing GEAR_PRICE, ACC_LIST/outfits/kits or tape prices, then run the SQL in Supabase.
// usage: node tools/wallet_prices.cjs            (needs Playwright; serves public/ on a local port)
const {chromium}=require('playwright'), fs=require('fs'), path=require('path'), http=require('http');
const root=path.join(__dirname,'..','public');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const hook='previewUnlockAll();\nrequestAnimationFrame(frame);';
if(!html.includes(hook)) throw new Error('hook line not found in index.html');
const patched=html.replace(hook,'window.__X={GEAR_PRICE,ACC_LIST,accId,EDGES,GRIPS,tpPrice,RUBBERS,BLADES};\n'+hook);
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html';
  if(p==='/index.html'){ r.writeHead(200,{'content-type':'text/html'}); return r.end(patched); }
  fs.readFile(path.join(root,p),(e,b)=>{ if(e){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'}); r.end(b); }); });
srv.listen(0,async()=>{ const b=await chromium.launch(); const pg=await b.newPage();
  await pg.goto('http://localhost:'+srv.address().port+'/'); await pg.waitForFunction(()=>window.__X,null,{timeout:120000});
  const items=await pg.evaluate(()=>{ const X=window.__X, out=[];
    for(const x of [...X.BLADES,...X.RUBBERS]) out.push([x.id,X.RUBBERS.includes(x)?'rub':'gear',X.GEAR_PRICE[x.id]!=null?X.GEAR_PRICE[x.id]:1000,false]);
    for(const a of X.ACC_LIST) out.push([X.accId(a),'acc',a.price||0,false]);
    for(const [k,L] of [['e',X.EDGES],['g',X.GRIPS]]) for(const t of L){ if(t.id!=='none') out.push(['tp:'+k+':'+t.id,'tp',X.tpPrice(t),!t.brand&&!t.reward]); }
    return out; });
  await b.close(); srv.close();
  const q=s=>"'"+String(s).replace(/'/g,"''")+"'";
  const sql="-- generated from the game's own tables (GEAR_PRICE, ACC_LIST, EDGES/GRIPS + tpPrice) by tools/wallet_prices.cjs\n"+
    "insert into public.tt_price(id,kind,price,free_tape) values\n  "+items.map(([id,k,p,f])=>`(${q(id)},${q(k)},${p|0},${f})`).join(',\n  ')+
    "\non conflict (id) do update set kind=excluded.kind, price=excluded.price, free_tape=excluded.free_tape;\n";
  fs.writeFileSync(path.join(__dirname,'..','supabase','wallet_prices.sql'),sql); console.log('tt_price rows:',items.length); });
