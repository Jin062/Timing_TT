import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const html = fs.readFileSync('public/index.html', 'utf8');

test('CUI profile card renders title plates and tier pills separately instead of flattening textContent', () => {
  const start = html.indexOf('const CUI=(()=>{');
  assert.ok(start > 0, 'CUI block should exist');
  const end = html.indexOf('function showScreen(', start);
  assert.ok(end > start, 'CUI block end should exist');
  const cui = html.slice(start, end);

  // Must not pass #homeName or #homeTier directly to txt() inside profile()
  assert.ok(!cui.includes("fit(txt($('homeName'))"), 'homeName must not be flattened via txt()');
  assert.ok(!cui.includes("lines(txt($('homeTier'))"), 'homeTier must not be flattened via txt()');

  // Must handle .titlechip + aria-label (avoiding duplicated shadow+foreground SVG <text>)
  assert.ok(cui.includes("hn.querySelector('.titlechip')"), 'should detect .titlechip in #homeName');
  assert.ok(cui.includes("sv.getAttribute('aria-label')"), 'should read single title text from SVG aria-label');
  assert.ok(cui.includes('titlePlate(bx,by,pw,ph,label,pal)'), 'should draw chamfered title plate using TTP_PAL');
  assert.ok(cui.includes('const ga=x.globalAlpha; if(ga<=0) return;'), 'titlePlate must skip drawing during measure()');

  // Must render .tierb pill separately with its background color
  assert.ok(cui.includes("ht.querySelector('.tierb')"), 'should detect .tierb pill in #homeTier');
  assert.ok(cui.includes("tb.style.background"), 'should use tier badge background color');

  // Signature must invalidate when title, label, tier color, or frame changes
  assert.ok(cui.includes('ch&&ch.dataset.tt'), 'signature should include title key');
  assert.ok(cui.includes("sv&&sv.getAttribute('aria-label')"), 'signature should include title label');
  assert.ok(cui.includes('tb&&tb.style.background'), 'signature should include tier background');
  assert.ok(cui.includes("$('homeAvatar').dataset.fr"), 'signature should include avatar frame');
});

test('tpPx generates valid sports broadcast SVG with aria-label and single-source text escaping', () => {
  const start = html.indexOf('function tpPx(');
  assert.ok(start > 0, 'tpPx should exist');
  const end = html.indexOf('function ttIn(', start);
  const src = html.slice(start, end);
  assert.ok(src.includes('role="img" aria-label="\'+e+\'"'), 'tpPx SVG must expose escaped aria-label');
  assert.ok(src.includes('class="ttb tpro" viewBox="0 0 800 200"'), 'tpPx SVG must have ttb tpro class and 4:1 viewBox');
});
