// Runs the real game file (public/index.html, or the split copy that goes live) in a headless browser. The page is served unchanged except for two hooks
// added on the way out: window.__ev(code) runs code inside the game script, and window.__stop halts the drawing loop so
// that a test can step the clock itself (thousands of frames a minute instead of real time).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

function playwright() {
  const req = createRequire(import.meta.url);
  try { return req('playwright'); } catch { /* a global installation is fine too */ }
  return req(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
}

export function hook(html) {
  const boot = 'previewUnlockAll();\nrequestAnimationFrame(frame);', loop = 'function frame(){\n';
  if (!html.includes(boot) || !html.includes(loop)) throw new Error('the game script changed: update hook() in tests/game/harness.mjs');
  return html.replace(boot, () => 'window.__ev=s=>eval(s);' + boot).replace(loop, () => loop + '  if(window.__stop) return;\n');
}

// root: another folder to serve, such as the split copy, where the game script is js/app.<hash>.js. missing collects files it lacks
export async function start(root = ROOT) {
  const missing = [];
  const server = http.createServer(async (q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path.join(root, name === '/' ? 'index.html' : name);
    if (!file.startsWith(root)) { r.writeHead(403).end(); return; }
    try {
      let body = await readFile(file); if (root === ROOT ? file.endsWith('index.html') : /^\/js\/app\./.test(name)) body = hook(body.toString('utf8'));
      r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { missing.push(name); r.writeHead(404).end(); }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  // nothing outside this machine can be reached: a test must never join a room or write a record on the real game server
  const browser = await playwright().chromium.launch({ args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  return { browser, url, missing, close: async () => { await browser.close(); server.closeAllConnections(); server.close(); } };
}

// a page with the game past its loading screen; errors collects every uncaught script error
export async function open(app, { context, before, width = 640, height = 360 } = {}) {
  const page = await (context || await app.browser.newContext({ viewport: { width, height }, locale: 'ko-KR' })).newPage(), errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('request', q => requests.push(q.url()));
  await page.addInitScript(() => { localStorage.setItem('tt3d-tut', 'done'); localStorage.setItem('tt3d-welcome', 'never'); });
  if (before) await page.addInitScript(before);
  await page.goto(app.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('ready'), null, { timeout: 60000 });
  await page.mouse.click(width / 2, height / 2);
  const run = (fn, ...args) => page.evaluate(([f, a]) => window.__ev('(' + f + ')')(...a), [fn.toString(), args]);
  await run(() => {
    SET.sound = false; SET.quality = 'low'; SET.cond = 'off'; SET.venue = 'champ'; applySettings();
    // steps the match; both people sides are played by a simple script. stop() ends it early
    window.__play = (seconds, stop) => {
      const end = CLOCK + seconds; let shot = null, hit = false, bad = 0;
      while (CLOCK < end && !(stop && stop())) {
        CLOCK += 1 / 60; const sv = G.server;
        if (G.phase === 'serveWait' && !isCPU(sv) && players[sv]._svReady) serve(sv, 'side', 1, 'long', 0, 'spin');
        if (G.phase === 'toss' && !isCPU(G.toss.side) && !G.toss.q && CLOCK >= svTarget(G.toss)) G.toss.q = 'good';
        if (G.phase === 'flight' && G.path !== shot) { shot = G.path; hit = Math.random() < .85; }
        if (G.phase === 'flight' && hit && !isCPU(G.receiver) && !G.pressed && CLOCK >= G.tHit) press(G.receiver, 'drive', Math.random() < .5 ? -1 : 1, 'long', 0);
        tick(); if (!ball.position.toArray().every(Number.isFinite)) bad++;
      }
      return bad;
    };
    window.__begin = p => { window.__stop = true; pick = p; startGame(1); if (VS.on) closeVS(true); PAUSE.at = 0; CLOCK = window.__t0 = Math.max(window.__t0 || 900, CLOCK || 0) + 100; /* never back in time: the game remembers when things last happened */ lastT = CLOCK; setupServe(); };
  });
  return { page, run, errors, requests };
}
