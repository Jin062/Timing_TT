// Draws the fixed pictures of the character window (hair, headbands, shorts, socks, shoes, and the "no entrance / usual win" cards)
// once, into sheets public/kits/of-*.webp, and writes the order of their cells into OF_SHEET in public/index.html.
// Run after adding or changing an item in OUTFIT, then raise OF_V in the page.   usage: node tools/outfit_pics.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { start, open } from '../tests/game/harness.mjs';
const KIT = 'u-clean', COLS = 8, CW = 272, CH = 163, root = new URL('../public/', import.meta.url);
const app = await start(), order = {};
await Promise.all([['hair'], ['band'], ['shorts', 'socks'], ['shoes', 'me']].map(async keys => {
  const g = await open(app);
  for (const key of keys) {
    const r = await g.run(async (key, KIT, COLS, CW, CH) => {
      const kit = KIT_BY[KIT], load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
      const gear = { ...GEAR[0], kit: KIT, body: 'M', hair: 'short', hand: 'R', band: 'none', shorts: 'kit', socks: 'kit', shoes: OUTFIT.shoes[0].id, wrist: 'none', collar: 'crew' };
      const shot = o => portraitOf({ style: null, look: null, kit, num: KIT_NUM[0], name: '', side: 0, ...o }), c = document.createElement('canvas'), x = c.getContext('2d');
      const out = async () => { const b = await new Promise(r => c.toBlob(r, 'image/webp', .86)), a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (const v of a) s += String.fromCharCode(v); return btoa(s); };
      if (key === 'me') { const f = []; c.width = c.height = 320; for (const o of [{}, { cele: 'fist' }]) { const i = await load(shot({ g: gear, ...o })); x.clearRect(0, 0, 320, 320); x.drawImage(i, 0, o.cele ? 60 : 24, 420, 420, 0, 0, 320, 320); f.push(await out()); } return { f }; }
      const ids = OUTFIT[key].map(o => o.id), part = { hair: 'hair', band: 'head', shorts: 'shorts', socks: 'socks' }[key];
      c.width = COLS * CW; c.height = Math.ceil(ids.length / COLS) * CH; x.imageSmoothingQuality = 'high';
      for (let n = 0; n < ids.length; n++) { const i = await load(shot({ g: { ...gear, [key]: ids[n] }, ...(part ? { part } : { shoes: true }) })); x.drawImage(i, n % COLS * CW, Math.floor(n / COLS) * CH, CW, CH); }
      return { ids, f: [await out()] }; }, key, KIT, COLS, CW, CH);
    const names = key === 'me' ? ['ent-none-s', 'fin-none-s'] : ['of-' + key];
    r.f.forEach((b, i) => { const d = Buffer.from(b, 'base64'); writeFileSync(new URL(`kits/${names[i]}.webp`, root), d); console.log(names[i], (d.length / 1024 | 0) + ' KB'); });
    if (r.ids) order[key] = r.ids;
  }
  if (g.errors.length) console.log(keys, g.errors.slice(0, 2));
}));
await app.close();
const page = new URL('index.html', root), s = readFileSync(page, 'utf8'), a = s.indexOf('const OF_SHEET='), line = 'const OF_SHEET=' + JSON.stringify({ hair: order.hair, band: order.band, shorts: order.shorts, socks: order.socks, shoes: order.shoes }) + ';';
if (a < 0) console.log(line); else writeFileSync(page, s.slice(0, a) + line + s.slice(s.indexOf('\n', a)));
