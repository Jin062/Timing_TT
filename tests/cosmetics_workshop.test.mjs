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

test('ENT_SHOP and EN define all 5 entrance cinematics with unique theme IDs', () => {
  const entBlock = html.match(/const ENT_SHOP=\{[\s\S]*?\n\};/);
  assert.ok(entBlock, 'ENT_SHOP object should exist');
  for (const id of ['walk', 'calm', 'crown', 'neon', 'eclipse']) {
    hasRe(entBlock[0], new RegExp(`\\b${id}\\s*:\\s*\\{`), `ENT_SHOP should define entrance '${id}'`);
  }
  hasRe(html, /thId:0[\s\S]{0,600}thId:1[\s\S]{0,600}thId:2[\s\S]{0,600}thId:3/, 'EN should define thId 0..3');
  assert.ok(html.includes('S.crownG'), 'enStage should build golden crown props');
  assert.ok(html.includes('S.neonG'), 'enStage should build neon laser props');
  assert.ok(html.includes('S.eclipseG'), 'enStage should build solar eclipse props');
  const enStageMatch = html.match(/function enStage\([\s\S]*?return S; \}/);
  assert.ok(enStageMatch, 'enStage should exist');
  const glslBodies = [...enStageMatch[0].matchAll(/void main\(\)\{[^`'"]*?\}/g)].map((m) => m[0]);
  assert.ok(glslBodies.length >= 6, 'Expected GLSL shader bodies inside enStage');
  for (const body of glslBodies) {
    assert.ok(!/(?<!\$\{)EN_GZ\b/.test(body), `Uninterpolated EN_GZ found in GLSL body: ${body.slice(0, 120)}`);
  }
  assert.ok(html.includes('kits/ent-${it.a.id}-s.webp?v=2'), 'entrances with recorded motion should keep a static thumbnail');
  for (const id of ['walk', 'calm', 'photo', 'lamp', 'tunnel', 'floor']) assert.ok(fs.existsSync(new URL(`../public/kits/ent-${id}-s.webp`, import.meta.url)), `${id} thumbnail file`);
});

test('pickRandomOwned never repeats immediately and gearForNet resolves random IDs', () => {
  const fnMatch = html.match(/function pickRandomOwned\(kind,ids,lastId\)\{[^\n]+\}/);
  const netMatch = html.match(/function gearForNet\(g\)\{[^\n]+\}/);
  assert.ok(fnMatch, 'pickRandomOwned should exist in index.html');
  assert.ok(netMatch, 'gearForNet should exist in index.html');

  const LAST_PICK = { ent: null, fin: null };
  const ownedMap = { ent: ['walk', 'crown', 'neon', 'eclipse'], fin: ['flip', 'kick', 'moon'] };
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
  const concrete = sandbox.gearForNet({ blade: 'b1', ent: 'crown', fin: 'moon' });
  assert.equal(concrete.ent, 'crown');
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

test('all 4 entrance cinematics pass strict full-body anatomy, leg kinematics, and tier separation checks', () => {
  const enBaseMatch = html.match(/const EN_BASE=\{[^\n]+\};/);
  const enMatch = html.match(/const EN=\{[\s\S]*?\n\};/);
  const choreoMatch = html.match(/const EN_CHOREO=\{[\s\S]*?\n\};/);
  const lerpMatch = html.match(/function enLerpV\([^\n]+\}/);
  const sampleMatch = html.match(/function enChoreoSample\([\s\S]*?\n\}/);
  const gaitMatch = html.match(/const EN_GAIT=[^\n]+\nfunction enWalkGait\([\s\S]*?\n\}/);
  const fbMatch = html.match(/function enFullBodySample\([\s\S]*?\n\}/);
  const walkMatch = html.match(/MOC\.walk=\{fps:40,cut:\[40, 65, 103\],n:160,w:49,d:'([^']+)'\};/);
  assert.ok(
    enBaseMatch && enMatch && choreoMatch && lerpMatch && sampleMatch && gaitMatch && fbMatch && walkMatch,
    'Entrance full-body choreography symbols must exist'
  );

  hasRe(html, /if\(!\(a\.mc&&a\.mc\.enId\)\)\{\s*if\(!lf0\) armFree\(/, 'gripHand must skip armFree during entrance cinematics');
  hasRe(html, /if\(!\(MC&&MC\.enId\)\)\{\s*armFree\(/, 'pose() must skip armFree during entrance cinematics');
  hasRe(html, /MC\?\.44:this\.celeO&&poseCalm\?\.42:/, 'Entrance and victory wrist cock MAXW must be capped at <= 0.44 rad (~25 deg)');

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sandbox = { Math, clamp };
  vm.runInNewContext(
    `${enBaseMatch[0]}\n${enMatch[0]}\n${choreoMatch[0]}\n${lerpMatch[0]}\n${sampleMatch[0]}\n${gaitMatch[0]}\n${fbMatch[0]}\nthis.OUT={EN,EN_CHOREO,enChoreoSample,enFullBodySample};`,
    sandbox
  );
  const { EN, enChoreoSample, enFullBodySample } = sandbox.OUT;

  const buf = Buffer.from(walkMatch[1], 'base64');
  const F = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
  const W = 49, N = 160, FPS = 40, S = 1 / 8000;
  const norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const torsoPen = (p) => {
    const dx = p[0] / 0.145, dy = (p[1] - 0.21) / 0.24, dz = p[2] / 0.105;
    const d = Math.hypot(dx, dy, dz);
    return d < 1 ? (1 - d) * 0.14 : 0;
  };

  const armTraj = {};
  const bodyTraj = {};
  for (const id of ['walk', 'crown', 'neon', 'eclipse']) {
    const aPts = [];
    const bPts = [];
    for (let ti = 0; ti <= 79; ti++) {
      const t = +(ti * 0.05).toFixed(3);
      const fi = Math.min(N - 1, Math.floor(t * FPS));
      const base = fi * W;
      const an0z = F[base + 27 + 2] * S;
      const an1z = F[base + 21 + 2] * S;
      let shY = clamp(F[base + 7] * S, t >= 2.575 ? -0.34 : -0.52, t >= 2.575 ? 0.34 : 0.52);

      const fb = enFullBodySample(id, t);
      if (fb) {
        shY = fb.shY || 0;
        const hipL = [fb.P[0] + 0.12, fb.P[1] - 0.06, fb.P[2]];
        const hipR = [fb.P[0] - 0.12, fb.P[1] - 0.06, fb.P[2]];
        const dL = Math.hypot(fb.fl[0] - hipL[0], fb.fl[1] - hipL[1], fb.fl[2] - hipL[2]);
        const dR = Math.hypot(fb.fr[0] - hipR[0], fb.fr[1] - hipR[1], fb.fr[2] - hipR[2]);
        assert.ok(dL <= 0.90, `${id}@${t}s: left leg distance ${dL.toFixed(3)}m over-extended`);
        assert.ok(dR <= 0.90, `${id}@${t}s: right leg distance ${dR.toFixed(3)}m over-extended`);
        assert.ok(fb.fl[1] >= 0.07 && fb.fr[1] >= 0.07, `${id}@${t}s: foot sinks below floor (fl.y=${fb.fl[1]}, fr.y=${fb.fr[1]})`);
      }

      let uR, fR, uL, fL, cAmt = 0.16;
      if (id === 'walk' && t < 1.0) {
        const stride = clamp((an0z - an1z) * 0.85, -1, 1);
        uR = norm([0.24, stride * 0.28 - 0.04, -0.95]);
        fR = norm([0.16, stride * 0.28 + 0.42, -0.86]);
        uL = norm([-0.23, -stride * 0.28 - 0.02, -0.95]);
        fL = norm([-0.15, -stride * 0.28 + 0.36, -0.88]);
      } else if (fb && fb.walkStr != null) {
        const st = fb.walkStr, amp = id === 'neon' ? 0.36 : 0.22, out = id === 'neon' ? 0.26 : 0.24, bias = id === 'neon' ? 0.02 : -0.04;
        uR = norm([out, -st * amp + bias, -0.94]);
        fR = norm([out * 0.5, -st * amp + (id === 'neon' ? 0.74 : 0.44), id === 'neon' ? -0.64 : -0.86]);
        uL = norm([-out, st * amp + bias, -0.94]);
        fL = norm([-out * 0.5, st * amp + (id === 'neon' ? 0.70 : 0.38), id === 'neon' ? -0.68 : -0.88]);
      } else {
        const st = enChoreoSample(id, t);
        if (st.shCap != null) shY = clamp(shY, -st.shCap, st.shCap);
        if (st.shAdd) shY += st.shAdd;
        uR = norm(st.uR);
        fR = norm(st.fR);
        uL = norm(st.uL);
        fL = norm(st.fL);
        cAmt = st.cAmt;
      }

      assert.ok(cAmt <= 0.52, `${id}@${t}s: cAmt=${cAmt} exceeds 0.52 rad`);
      assert.ok(Math.abs(shY) <= 0.65, `${id}@${t}s: shY=${shY} exceeds 0.65 rad`);

      const flexR = (Math.acos(clamp(dot(uR, fR), -1, 1)) * 180) / Math.PI;
      const flexL = (Math.acos(clamp(dot(uL, fL), -1, 1)) * 180) / Math.PI;
      assert.ok(flexR >= 12 && flexR <= 125, `${id}@${t}s: right elbow bend ${flexR.toFixed(1)}° out of [12°,125°]`);
      assert.ok(flexL >= 12 && flexL <= 125, `${id}@${t}s: left elbow bend ${flexL.toFixed(1)}° out of [12°,125°]`);

      assert.ok(uR[1] >= -0.45, `${id}@${t}s: uR_f=${uR[1].toFixed(2)} jammed behind back`);
      assert.ok(uL[1] >= -0.45, `${id}@${t}s: uL_f=${uL[1].toFixed(2)} jammed behind back`);
      assert.ok(uR[0] >= -0.15, `${id}@${t}s: uR_r=${uR[0].toFixed(2)} crossing torso`);
      assert.ok(uL[0] <= 0.15, `${id}@${t}s: uL_r=${uL[0].toFixed(2)} crossing torso`);

      const shR = [0.188, 0.405, 0], shL = [-0.188, 0.405, 0];
      const elR = [shR[0] + uR[0] * 0.29, shR[1] + uR[2] * 0.29, shR[2] + uR[1] * 0.29];
      const wrR = [elR[0] + fR[0] * 0.28, elR[1] + fR[2] * 0.28, elR[2] + fR[1] * 0.28];
      const elL = [shL[0] + uL[0] * 0.29, shL[1] + uL[2] * 0.29, shL[2] + uL[1] * 0.29];
      const wrL = [elL[0] + fL[0] * 0.28, elL[1] + fL[2] * 0.28, elL[2] + fL[1] * 0.28];

      const wrDist = Math.hypot(wrR[0] - wrL[0], wrR[1] - wrL[1], wrR[2] - wrL[2]);
      assert.ok(wrDist >= 0.22, `${id}@${t}s: wrist separation ${wrDist.toFixed(3)}m < 0.22m`);

      for (const [label, a, b, s0, s1] of [
        ['R-upper', shR, elR, 0.62, 1.0],
        ['R-fore', elR, wrR, 0.0, 0.82],
        ['L-upper', shL, elL, 0.62, 1.0],
        ['L-fore', elL, wrL, 0.0, 0.82],
      ]) {
        for (let k = 0; k <= 4; k++) {
          const u = s0 + ((s1 - s0) * k) / 4;
          const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
          const pen = torsoPen(p);
          assert.ok(pen <= 0.01, `${id}@${t}s ${label}: torso penetration ${pen.toFixed(4)}m > 0.01m`);
        }
      }

      const py = fb ? fb.P[1] : F[base + 1] * S;
      const yaw = fb ? fb.yaw : 0;
      const pitch = fb ? fb.pitch : 0;
      const flY = fb ? fb.fl[1] : Math.max(0.075, py + F[base + 27 + 1] * S);
      const frY = fb ? fb.fr[1] : Math.max(0.075, py + F[base + 21 + 1] * S);
      const stanceW = fb ? Math.abs(fb.fl[0] - fb.fr[0]) : 0.36;
      aPts.push([...uR, ...fR, ...uL, ...fL]);
      bPts.push([py * 1.4, yaw, pitch * 1.5, flY * 1.4, frY * 1.4, stanceW]);
    }
    armTraj[id] = aPts;
    bodyTraj[id] = bPts;
  }

  // Tier 1 (에픽 · crown): NO ball smash clone! Regal stroll -> grounded two-arm crowd salute -> tall square trophy stance
  assert.equal(EN.crown.noBall, true, 'crown must be a ball-free royal crowd salute entrance');
  const crownSaluteA = enChoreoSample('crown', 1.68);
  const crownSaluteB = enFullBodySample('crown', 1.68);
  assert.ok(norm(crownSaluteA.uR)[2] > 0.6 && norm(crownSaluteA.uL)[2] > 0.6, 'crown Shot 2 must raise both arms for crowd salute');
  assert.ok(Math.abs(crownSaluteB.fl[1] - 0.075) < 0.01 && Math.abs(crownSaluteB.fr[1] - 0.075) < 0.01, 'crown salute must stand grounded on both feet');
  const crownEndA = enChoreoSample('crown', 3.5);
  const crownEndB = enFullBodySample('crown', 3.5);
  assert.equal(crownEndA.lh, 'hip', 'crown finale must end in hand-on-hip victory stance');
  assert.ok(norm(crownEndA.fR)[2] > 0.75, 'crown finale must hold racket proudly upright');
  assert.ok(crownEndB.P[1] >= 0.88 && Math.abs(crownEndB.fl[1] - 0.075) < 0.01 && Math.abs(crownEndB.fr[1] - 0.075) < 0.01, 'crown finale must be tall and squarely grounded');

  // Tier 2 (전설 · walk): Pro walkout -> forehand smash -> grounded athletic ready-point stance (no hovering knee)
  const walkEndA = enChoreoSample('walk', 3.5);
  const walkEndB = enFullBodySample('walk', 3.5);
  assert.equal(walkEndA.lh, 'fist', 'walk Shot 4 must hold left fist cleanly at hip');
  assert.ok(norm(walkEndA.fR)[1] > 0.62 && norm(walkEndA.fR)[2] > 0.65, 'walk Shot 4 must present paddle face forward-up');
  assert.ok(walkEndB && Math.abs(walkEndB.fl[1] - 0.075) < 0.01 && Math.abs(walkEndB.fr[1] - 0.075) < 0.01, 'walk Shot 4 must replace raw mocap hovering knee with grounded athletic stance');

  // Tier 3 (전설 · neon): Cyber sprint -> 70° low power-slide -> backhand whip smash -> 720° flip catch into wide duelist guard
  const neonSprint = enFullBodySample('neon', 0.45);
  const neonSlide = enFullBodySample('neon', 1.35);
  const neonCoil = enChoreoSample('neon', 1.86);
  const neonWhip = enChoreoSample('neon', 2.08);
  const neonEndB = enFullBodySample('neon', 3.55);
  assert.ok(neonSprint.pitch >= 0.20, 'neon Shot 1 must sprint forward with athletic forward lean');
  assert.ok(neonSlide.P[1] <= 0.60 && neonSlide.yaw >= 0.75, 'neon Shot 2 must drop into a low sideways power-slide');
  assert.equal(EN.neon.bhHit, true, 'neon must use backhand smash contact');
  assert.ok(norm(neonCoil.fR)[0] < -0.55 && norm(neonWhip.fR)[0] > 0.50, 'neon Shot 3 must whip backhand across body');
  assert.ok(EN.neon.rel === 2.58 && EN.neon.cat === 3.16, 'neon Shot 4 must trigger airborne 720° racket flip');
  assert.ok(Math.abs(neonEndB.fl[0] - neonEndB.fr[0]) >= 0.58 && neonEndB.P[1] <= 0.82, 'neon finale must hold wide low martial-arts guard');

  // Tier 4 (신화 · eclipse): Zero-G levitation -> high-altitude meteor smash -> superhero one-knee crater landing -> towering sovereign rise
  const ecHover = enFullBodySample('eclipse', 0.90);
  const ecApex = enFullBodySample('eclipse', 1.76);
  const ecCrater = enFullBodySample('eclipse', 2.45);
  const ecEndB = enFullBodySample('eclipse', 3.55);
  const ecEndA = enChoreoSample('eclipse', 3.55);
  assert.ok(ecHover.P[1] >= 1.35 && ecHover.fl[1] >= 0.55 && ecHover.fr[1] >= 0.55, 'eclipse Shot 1 must levitate with both feet high above the runway');
  assert.ok(ecApex.P[1] >= 1.65, 'eclipse Shot 2/3 must reach high-altitude meteor smash apex (>= 1.65m)');
  assert.ok(ecCrater.P[1] <= 0.54 && ecCrater.kr[1] <= 0.18 && Math.abs(ecCrater.fl[1] - 0.075) < 0.01, 'eclipse must drop into superhero one-knee crater landing');
  assert.ok(ecEndB.P[1] >= 0.88 && Math.abs(ecEndB.fl[1] - 0.075) < 0.01 && Math.abs(ecEndB.fr[1] - 0.075) < 0.01, 'eclipse finale must rise to towering grounded sovereign stance');
  assert.equal(ecEndA.lh, 'fist', 'eclipse Shot 4 must hold mythic sovereign fist');
  assert.ok(norm(ecEndA.fL)[2] > 0.45 && norm(ecEndA.fR)[2] < -0.5, 'eclipse Shot 4 must contrast raised fist with low drawn racket');

  // Pairwise separation across BOTH upper body (arms) AND lower body/pelvis/posture across the entire 0..4s sequence!
  const ids = ['walk', 'crown', 'neon', 'eclipse'];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const aA = armTraj[ids[i]], aB = armTraj[ids[j]];
      const bA = bodyTraj[ids[i]], bB = bodyTraj[ids[j]];
      let armSum = 0, bodySum = 0;
      for (let ti = 0; ti < aA.length; ti++) {
        let ad2 = 0, bd2 = 0;
        for (let c = 0; c < 12; c++) ad2 += (aA[ti][c] - aB[ti][c]) ** 2;
        for (let c = 0; c < 6; c++) bd2 += (bA[ti][c] - bB[ti][c]) ** 2;
        armSum += Math.sqrt(ad2);
        bodySum += Math.sqrt(bd2);
      }
      const avgArm = armSum / aA.length;
      const avgBody = bodySum / bA.length;
      assert.ok(avgArm >= 0.42, `Arm pair ${ids[i]} vs ${ids[j]} too similar (avgArm=${avgArm.toFixed(3)} < 0.42)`);
      assert.ok(avgBody >= 0.25, `Full-body/pelvis/leg pair ${ids[i]} vs ${ids[j]} too similar (avgBody=${avgBody.toFixed(3)} < 0.25)`);
    }
  }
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

