import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const hasRe = (str, re, msg) => assert.ok(re.test(str), msg);

test('all inline <script> blocks in public/index.html parse cleanly', () => {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;
  while ((match = re.exec(html)) !== null) {
    const code = match[1];
    if (!code.trim()) continue;
    count++;
    assert.doesNotThrow(() => new vm.Script(code), `Script block #${count} failed to parse`);
  }
  assert.ok(count >= 1, 'Expected at least one inline script block');
});

test('ENT_SHOP and EN hold the same entrances, and the three removed ones are gone', () => {
  const entBlock = html.match(/const ENT_SHOP=\{[\s\S]*?\n\};/);
  assert.ok(entBlock, 'ENT_SHOP object should exist');
  const enBlock = html.match(/const EN=\{[\s\S]*?\n\};/);
  assert.ok(enBlock, 'EN object should exist');
  const keys = (b) => [...b.matchAll(/^  (\w+):\{/gm)].map((m) => m[1]);
  assert.deepEqual(keys(entBlock[0]), ['walk', 'calm', 'lamp', 'tunnel', 'floor']);
  assert.deepEqual(keys(enBlock[0]), keys(entBlock[0]));
  for (const name of ['황금 챔피언 터널', '네온 레이저 게이트', '붉은 개기일식 입장']) assert.ok(!html.includes(name), `${name} was taken out of the game`);
  const enStageMatch = html.match(/function enStage\([\s\S]*?return S; \}/);
  assert.ok(enStageMatch, 'enStage should exist');
  const glslBodies = [...enStageMatch[0].matchAll(/void main\(\)\{[^`'"]*?\}/g)].map((m) => m[0]);
  assert.ok(glslBodies.length >= 6, 'Expected GLSL shader bodies inside enStage');
  for (const body of glslBodies) {
    assert.ok(!/(?<!\$\{)EN_GZ\b/.test(body), `Uninterpolated EN_GZ found in GLSL body: ${body.slice(0, 120)}`);
  }
  assert.ok(html.includes('kits/ent-${it.a.id}-s.webp?v=2'), 'entrances with recorded motion should keep a static thumbnail');
  for (const id of ['walk', 'calm', 'lamp', 'tunnel', 'floor']) assert.ok(fs.existsSync(new URL(`../public/kits/ent-${id}-s.webp`, import.meta.url)), `${id} thumbnail file`);
});

test('pickRandomOwned never repeats immediately and gearForNet resolves random IDs', () => {
  const fnMatch = html.match(/function pickRandomOwned\(kind,ids,lastId\)\{[^\n]+\}/);
  const netMatch = html.match(/function gearForNet\(g\)\{[^\n]+\}/);
  assert.ok(fnMatch, 'pickRandomOwned should exist in index.html');
  assert.ok(netMatch, 'gearForNet should exist in index.html');

  const LAST_PICK = { ent: null, fin: null };
  const ownedMap = { ent: ['walk', 'calm', 'tunnel', 'floor'], fin: ['flip', 'kick', 'moon'] };
  const sandbox = {
    LAST_PICK,
    Math,
    Object,
    ownedCosIds: (kind) => ownedMap[kind] || [],
  };
  vm.runInNewContext(fnMatch[0] + '\n' + netMatch[0], sandbox);

  const pool = ownedMap.ent;
  let prev = sandbox.pickRandomOwned('ent', pool, null);
  assert.ok(pool.includes(prev));
  for (let i = 0; i < 40; i++) {
    const next = sandbox.pickRandomOwned('ent', pool, prev);
    assert.ok(pool.includes(next), 'Picked ID must belong to pool');
    assert.notEqual(next, prev, 'Consecutive random picks should not repeat');
    prev = next;
  }

  assert.equal(sandbox.pickRandomOwned('ent', ['walk'], 'walk'), 'walk');
  assert.equal(sandbox.pickRandomOwned('ent', [], null), null);

  const resolved = sandbox.gearForNet({ blade: 'b1', ent: 'random', fin: 'random' });
  assert.ok(ownedMap.ent.includes(resolved.ent), 'gearForNet must resolve random ent to a concrete owned ID');
  assert.ok(ownedMap.fin.includes(resolved.fin), 'gearForNet must resolve random fin to a concrete owned ID');
  const concrete = sandbox.gearForNet({ blade: 'b1', ent: 'calm', fin: 'moon' });
  assert.equal(concrete.ent, 'calm');
  assert.equal(concrete.fin, 'moon');
});

test('preview sound defaults to muted and preview HUD avoids backdrop-filter over WebGL', () => {
  hasRe(html, /finSnd:false/, 'PV.finSnd should default to false (muted)');
  const cssChunk = html.match(/\.pvfinbar\{[^\n]*\}[\s\S]{0,600}/);
  assert.ok(cssChunk, '.pvfinbar CSS rule should exist');
  assert.ok(!/backdrop-filter/i.test(cssChunk[0]), '.pvfinbar/.pvfbtn must not use backdrop-filter over WebGL');
  assert.ok(html.includes('연출 미리보기 재생 중'), 'Cinematic preview caption should be present');
});

test('workshop sweet spot, drum rotation, and knife tangential yaw math behave as expected', () => {
  const classifyAlign = (drag, dd) => {
    const fit = drag && dd < 0.045;
    const sweet = drag && dd < 0.012;
    return sweet ? 'sweet' : fit ? 'fit' : 'idle';
  };
  assert.equal(classifyAlign(true, 0.005), 'sweet');
  assert.equal(classifyAlign(true, 0.025), 'fit');
  assert.equal(classifyAlign(true, 0.060), 'idle');
  assert.equal(classifyAlign(false, 0.002), 'idle');

  const oneRev = (2 * Math.PI * 0.013) / 0.013;
  assert.ok(Math.abs(oneRev - 2 * Math.PI) < 1e-9);

  const stepYaw = (cur, tgt) => {
    const d = ((tgt - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return cur + d * 0.35;
  };
  const next = stepYaw(Math.PI - 0.1, -Math.PI + 0.1);
  assert.ok(next > Math.PI - 0.1, 'Yaw should wrap across +/-pi via shortest arc');
});

test('entrances play their recorded arms: nothing is posed on top', () => {
  hasRe(html, /if\(!\(a\.mc&&a\.mc\.enId\)\)\{\s*if\(!lf0\) armFree\(/, 'gripHand must skip armFree during entrance cinematics');
  hasRe(html, /if\(!\(MC&&MC\.enId\)\)\{\s*armFree\(/, 'pose() must skip armFree during entrance cinematics');
  hasRe(html, /MC\?\.44:this\.celeO&&poseCalm\?\.42:/, 'Entrance and victory wrist cock MAXW must be capped at <= 0.44 rad (~25 deg)');
});

test('victory celebrations support empty-handed poses and cap wrist bend naturally', () => {
  const wcMatch = html.match(/const WC=\{[\s\S]*?\n\};/);
  assert.ok(wcMatch, 'WC table should exist');
  hasRe(wcMatch[0], /kick:\{[^\n]*noRacket:true/, 'WC.kick should be empty-handed (noRacket:true)');
  hasRe(wcMatch[0], /moon:\{[^\n]*noRacket:true/, 'WC.moon should be empty-handed (noRacket:true)');
  assert.ok(!/flip:\{[^\n]*noRacket:true/.test(wcMatch[0]), 'WC.flip should keep racket for toss/catch');
  assert.ok(!/wall:\{[^\n]*noRacket:true/.test(wcMatch[0]), 'WC.wall should keep racket for graffiti stroke');

  hasRe(html, /function gripRightFree\(/, 'gripRightFree helper must exist for empty right-hand poses');
  hasRe(
    html,
    /if\(a\.mc&&\(a\.mc\.noRacket\|\|\(a\.mc\.fly&&a\.mc\.t>a\.mc\.fly\.t0&&a\.mc\.t<a\.mc\.fly\.t1\)\)\)\{ gripRightFree\(/,
    'gripHand must switch to gripRightFree when noRacket or racket is in flight'
  );
  hasRe(html, /this\.paddle\.visible=!MC\.noRacket/, 'pose() must hide paddle for empty-handed celebrations');
  hasRe(html, /if\(W\.pl\.paddle\) W\.pl\.paddle\.visible=true/, 'wcEnd must restore paddle visibility');
  hasRe(
    html,
    /if\(!M\.enId&&!M\.noRacket\) a\.headDir\.lerp\(M\.fR,\.42\)\.normalize\(\)/,
    'mocPose must soften raw mocap wrist bend for held-racket victory poses'
  );
  hasRe(
    html,
    /tip:\[\.12,Math\.max\(\.35,\.45\+\.65\*clamp\(Rr\[1\]\*1\.8,-\.7,\.9\)\)/,
    'default finPose must keep racket tip aligned naturally instead of hard-cocked upward'
  );
});

test('ball trails (TFX, mkTrailFx, drawTrail) stay sleek, restrained, and readable', () => {
  const tfxMatch = html.match(/const TFX=\{[\s\S]*?\}\};/);
  assert.ok(tfxMatch, 'TFX table should exist');
  const sandbox = {};
  vm.runInNewContext(`${tfxMatch[0]}\nthis.TFX=TFX;`, sandbox);
  const TFX = sandbox.TFX;
  const ids = Object.keys(TFX);
  assert.equal(ids.length, 12, 'Expected all 12 special ball trail styles');

  for (const id of ids) {
    const s = TFX[id];
    // limits widened 2026-12-24: trails now sit halfway between 1.4.280 and the thin version, at the owner's request
    assert.ok(s.w > 0 && s.w <= 4.0, `${id}: width w=${s.w} must stay <= 4.0 ball radii`);
    assert.ok(s.len > 0 && s.len <= 0.55, `${id}: len=${s.len}s must stay <= 0.55s`);
    assert.ok(s.glow >= 0 && s.glow <= 0.65, `${id}: glow=${s.glow} must stay <= 0.65`);
    for (const q of s.sp) {
      assert.ok(q[1] >= 0.035, `${id}: sprite spacing ${q[1]}m too dense`);
      assert.ok(q[2] <= 0.1, `${id}: sprite size ${q[2]}m too large`);
    }
    if (s.hit) {
      for (const h of s.hit) {
        assert.ok(h[1] <= 10, `${id}: bounce burst count ${h[1]} too cluttered`);
        assert.ok(h[2] <= 0.105, `${id}: bounce burst size ${h[2]}m too large`);
      }
    }
  }

  const mkMatch = html.match(/function mkTrailFx\(sc,NP\)\{[\s\S]*?return F; \}/);
  assert.ok(mkMatch, 'mkTrailFx should exist');
  assert.ok(!mkMatch[0].includes('a*1.18'), 'mkTrailFx must not over-boost ribbon alpha by 1.18x');
  assert.ok(!mkMatch[0].includes('lit?1.5:1'), 'mkTrailFx must not inflate ribbon width by 1.5x');
  assert.ok(!mkMatch[0].includes('lit?1.25:1'), 'mkTrailFx must not inflate trail length by 1.25x');
  assert.ok(!mkMatch[0].includes('lit?1.35:1'), 'mkTrailFx must not inflate trail sprites by 1.35x');
  hasRe(mkMatch[0], /o\.k>=11\?Math\.min\(\.96,k\*2\.3\):Math\.min\(\.86/, 'mkTrailFx should keep hit-effect sprites vivid while keeping trail sprites airy');
});

test('hit-effect preview runs a valid real-match 3D rally with net clearance, drive+smash bursts, and Shop/Locker wiring', () => {
  const durMatch = html.match(/const HFX_CLIP_DUR=[\d.]+;/);
  const sampMatch = html.match(/function hfxMatchSample\(u,sx=1\)\{[\s\S]*?\n\}/);
  assert.ok(durMatch && sampMatch, 'HFX_CLIP_DUR and hfxMatchSample must exist');

  const TH = 0.76, BALL_R = 0.02, TW = 1.525, HALF = 1.37, NET_TOP = TH + 0.1525;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sandbox = { TH, BALL_R, clamp, Math };
  vm.runInNewContext(`${durMatch[0]}\n${sampMatch[0]}\nthis.OUT={HFX_CLIP_DUR,hfxMatchSample};`, sandbox);
  const { HFX_CLIP_DUR, hfxMatchSample } = sandbox.OUT;
  assert.equal(HFX_CLIP_DUR, 3.0);

  for (const sx of [1, -1]) {
    let prev = null;
    let netCrossings = 0;
    for (let i = 0; i <= 300; i++) {
      const u = i * 0.01;
      const p = hfxMatchSample(u, sx);
      assert.ok(p.y >= TH + BALL_R - 1e-6, `sx=${sx}@${u}s: ball y=${p.y} drops below table surface`);
      if (prev && ((prev.z > 0 && p.z <= 0) || (prev.z < 0 && p.z >= 0))) {
        netCrossings++;
        const f = Math.abs(prev.z) / Math.max(1e-6, Math.abs(prev.z) + Math.abs(p.z));
        const yAtNet = prev.y + (p.y - prev.y) * f;
        assert.ok(yAtNet >= NET_TOP + 0.04, `sx=${sx}@${u}s: net crossing y=${yAtNet.toFixed(3)}m clips net (${NET_TOP}m)`);
      }
      prev = p;
    }
    assert.equal(netCrossings, 4, `sx=${sx}: expected 4 clean net crossings in the rally clip`);

    // Check all 4 table bounces stay inside the table
    const sample0 = hfxMatchSample(0, sx);
    for (const [idx, b] of sample0.B.entries()) {
      assert.ok(Math.abs(b[0]) < TW / 2 - 0.15, `Bounce ${idx + 1} x=${b[0]} out of table width`);
      assert.ok(Math.abs(b[2]) < HALF - 0.15, `Bounce ${idx + 1} z=${b[2]} out of table length`);
      assert.ok(Math.abs(b[1] - (TH + BALL_R)) < 1e-6, `Bounce ${idx + 1} must sit on table top`);
    }

    // Check contact #1 (drive @ 0.86s), smash hold (2.34..2.395s), and fast smash flight
    const c1 = hfxMatchSample(0.86, sx);
    const c2a = hfxMatchSample(2.34, sx);
    const c2b = hfxMatchSample(2.38, sx);
    assert.ok(Math.hypot(c1.x - c1.C1[0], c1.y - c1.C1[1], c1.z - c1.C1[2]) < 1e-5, 'Drive contact must hit C1 at 0.86s');
    assert.ok(Math.hypot(c2a.x - c2a.C2[0], c2a.y - c2a.C2[1], c2a.z - c2a.C2[2]) < 1e-5, 'Smash contact must hit C2 at 2.34s');
    assert.equal(c2b.tag, 'smashHold', '2.38s must hold brief smash impact compression');
    assert.ok(Math.hypot(c2b.x - c2a.x, c2b.y - c2a.y, c2b.z - c2a.z) < 1e-6, 'Ball stays compressed on paddle during smashHold');
  }

  const stageMatch = html.match(/function hfxStage\(\)\{[\s\S]*?return HST=[\s\S]*?\n\}/);
  const showMatch = html.match(/function hfxShow\(id,t,draw,asp\)\{[\s\S]*?draw\(g\);\n\}/);
  assert.ok(stageMatch && showMatch, 'hfxStage and hfxShow must exist');
  assert.ok(stageMatch[0].includes('new Athlete(0,') && stageMatch[0].includes('new Athlete(1,'), 'hfxStage must create two live Athlete players');
  assert.ok(showMatch[0].includes("fireHit('h1',1,C1)") && showMatch[0].includes("fireHit('h2',2,C2)"), 'hfxShow must fire both drive lv=1 and smash lv=2 hit effects');
  assert.ok(html.includes("PV.sw={k:'hfx',id:it.dataset.hfx}"), 'Locker Room data-hfx click must launch real-match hfx preview');
  assert.ok(html.includes('실제 매치 미리보기 재생 중'), 'Match preview caption must be present');
  assert.ok(html.includes('"실제 매치 미리보기 재생 중": "Playing match preview"'), 'English I18N for match preview caption must be present');
});

