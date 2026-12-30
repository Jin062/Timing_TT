// The friend invite link: the host's button makes it, and opening it puts a brand-new player straight into the room.
// The first lesson's balls carry no side spin, and touch screens get no keyboard tips while loading.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));
let app; before(async () => { app = await start(); }); after(() => app.close());

// a stand-in for the relay server: two pages see each other's presence
const room = new Map(), pages = [];
const tell = () => { const ps = [...room].map(([peer, presence]) => ({ peer, presence, kind: 'viewer' })); for (const q of pages) q?.evaluate(ps => window.__peers?.(ps), ps).catch(() => {}); };
async function player(i, url) {
  const context = await app.browser.newContext({ viewport: { width: 480, height: 270 }, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] });
  await context.exposeFunction('__pres', o => { if (o) room.set('p' + i, o); else room.delete('p' + i); tell(); });
  const page = pages[i] = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  if (i === 0) await page.addInitScript(() => { localStorage.setItem('tt3d-tut', 'done'); localStorage.setItem('tt3d-welcome', 'never'); });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('ready'), null, { timeout: 60000 });
  const run = (fn, ...args) => page.evaluate(([f, a]) => window.__ev('(' + f + ')')(...a), [fn.toString(), args]);
  await run(i => {
    let pf = null; window.__peers = ps => pf?.({ peers: ps.map(q => ({ ...q, sameTab: q.peer === 'p' + i })) });
    const sub = { presence: async o => { __pres(o); }, onPeers(f) { pf = f; }, on() {}, emit: async () => {}, leave: async () => { pf = null; __pres(null); } };
    NET.lobby = { join: async name => { window.__joined = name; return sub; } };
  }, i);
  await page.mouse.click(240, 135);
  return { page, run, errors, context };
}

test('the invite link takes a new player straight into the host\'s room', async () => {
  const host = await player(0, app.url);
  await host.run(() => { showScreen('friend'); });
  assert.equal(await host.page.isVisible('#onInvite'), false);
  await host.page.click('#onCreate'); await host.page.click('#frOpen');
  await host.page.waitForSelector('#onInvite', { state: 'visible' });
  await host.page.click('#onInvite');
  const link = await host.page.evaluate(() => navigator.clipboard.readText());
  assert.match(link, /\?room=[a-z0-9]{4,6}$/);
  const guest = await player(1, link), code = link.split('=')[1];
  await guest.page.waitForFunction(() => window.__ev('!!NET.opp'), null, { timeout: 20000 });
  const g = await guest.run(() => ({ room: window.__joined, host: NET.host, screen: HOME.screen, welcome: !document.getElementById('welcome').hidden, search: location.search }));
  assert.deepEqual(g, { room: 'tt-' + code, host: false, screen: 'friend', welcome: false, search: '' });
  await wait(400);
  assert.equal(await host.run(() => !!NET.opp), true);
  assert.equal(await host.page.isVisible('#onInvite'), false);
  assert.deepEqual([...host.errors, ...guest.errors], []);
  await host.context.close(); await guest.context.close();
});

test('the first lessons are played with balls that do not spin sideways', async () => {
  const g = await open(app);
  const seen = await g.run(() => {
    const out = [];
    for (const step of [0, 2, 3]) {
      TUT.first = false; tutStart(); TUT.i = step; TUT.demo = null;
      for (let n = 0; n < 25; n++) { window.__stop = true; players[1].move = null; G.path = null; G.toss = null; G.phase = 'serveWait'; G.server = 1; G.queuedServe = null; TUT.hold = false; serve(1, TUT_STEPS[step].feed().kind, 0, 'long', 0, 'spin'); out.push([G.toss.motion, G.toss.curl]); }
      tutEnd();
    }
    return out;
  });
  assert.equal(seen.length, 75);
  assert.deepEqual(seen.filter(([m, c]) => m || c), []);
  assert.deepEqual(g.errors, []);
  await g.page.context().close();
});

test('loading tips on a touch screen never mention keys', async () => {
  const context = await app.browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  for (const lang of ['ko', 'en', 'ja', 'zh', 'zht']) {
    const page = await context.newPage();
    await page.addInitScript(l => {
      localStorage.setItem('tt3d-settings', JSON.stringify({ lang: l }));
      const every = window.setInterval; window.setInterval = (f, ms, ...a) => every(f, ms >= 2000 ? 450 : ms, ...a);   // the tips change quickly
      window.__tips = new Set(); new MutationObserver(() => { const t = document.getElementById('bootTip')?.textContent; if (t) __tips.add(t); }).observe(document, { subtree: true, childList: true, characterData: true });
    }, lang);
    await page.goto(app.url, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__tips && window.__tips.size >= 4, null, { timeout: 30000 });
    const tips = await page.evaluate(() => [...__tips]);
    for (const tip of tips) assert.doesNotMatch(tip, /키|キー|键|鍵|\bkeys?\b/i);
    await page.close();
  }
  await context.close();
});
