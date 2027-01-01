import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const BASE = process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const ASSETS = [
  '/',
  '/fonts/maple-tt.css',
  '/fonts/brand-fonts.css',
  '/css/endgame.css',
  '/css/uikit.css',
  '/bs_game.js',
];

async function checkHttp() {
  for (const p of ASSETS) {
    const res = await fetch(BASE + p);
    assert.equal(res.status, 200, `Expected HTTP 200 for ${p}, got ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    const cc = res.headers.get('cache-control') || '';
    if (p.startsWith('/fonts/')) {
      assert.ok(cc.includes('max-age='), `Expected long cache header for ${p}, got ${cc}`);
    }
    if (p.startsWith('/css/')) {
      assert.ok(cc.includes('no-cache'), `Expected no-cache header for ${p}, got ${cc}`);
    }
    console.log(`OK ${res.status} ${p} (${ct.split(';')[0]}, cache=${cc})`);
  }
}

function runCli(args, timeout = 30000) {
  return execFileSync('playwright-cli', args, { encoding: 'utf8', timeout });
}

async function checkBrowser() {
  try {
    runCli(['close-all'], 10000);
  } catch {}
  try {
    runCli(['open', BASE + '/'], 45000);
    await new Promise((r) => setTimeout(r, 4000));
    const out = runCli([
      'eval',
      `(() => {
        const c = document.querySelector('canvas');
        const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.getAttribute('href'));
        const b = document.getElementById('boot');
        return JSON.stringify({
          title: document.title,
          hasCanvas: !!c,
          canvasW: c ? c.width : 0,
          canvasH: c ? c.height : 0,
          bootClass: b ? b.className : '',
          hasTrId: typeof window.trId === 'function',
          trIdBestOf: typeof window.trId === 'function' ? window.trId('match.bestOf', null, { a: 5, b: 3 }) : '',
          links,
          hasAccBtn: !!document.getElementById('accBtn'),
        });
      })()`,
    ]);
    const match = out.match(/"(\{[\s\S]*\})"/) || out.match(/(\{[\s\S]*\})/);
    assert.ok(match, `Expected JSON result from playwright-cli eval, got:\n${out}`);
    const parsedStr = match[0].startsWith('"') ? JSON.parse(match[0]) : match[0];
    const data = JSON.parse(parsedStr);
    console.log('Browser state:', data);
    assert.equal(data.hasCanvas, true, 'Expected WebGL canvas element');
    assert.equal(data.bootClass, 'ready', `Expected boot ready state, got '${data.bootClass}'`);
    assert.equal(data.hasTrId, true, 'Expected window.trId helper');
    assert.ok(data.trIdBestOf.includes('5') && data.trIdBestOf.includes('3'), 'trId placeholder interpolation failed');
    for (const href of ['fonts/maple-tt.css', 'fonts/brand-fonts.css', 'css/endgame.css', 'css/uikit.css']) {
      assert.ok(data.links.some((l) => l && l.includes(href)), `Expected stylesheet link ${href}`);
    }
    assert.equal(data.hasAccBtn, true, 'Supabase account button #accBtn must remain intact');
    const errs = runCli(['console', 'error'], 15000);
    console.log('Console errors:', errs.trim() || '(none)');
  } finally {
    try {
      runCli(['close-all'], 10000);
    } catch {}
  }
}

await checkHttp();
await checkBrowser();
console.log('ALL BROWSER SMOKE CHECKS PASSED');
