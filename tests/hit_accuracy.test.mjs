import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('public/index.html', 'utf8');

function extractHitAccuracyProfile() {
  const m = html.match(/function hitAccuracyProfile\(o\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'hitAccuracyProfile must exist in public/index.html');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  return new Function('clamp', `${m[0]}\nreturn hitAccuracyProfile;`)(clamp);
}

test('timing window constants are loosened while keeping bullseye meaningful', () => {
  const m = html.match(/const WIN_PERF=([0-9.]+),\s*WIN_OK=([0-9.]+),\s*PACE=([0-9.]+),\s*GAME_SPD=([0-9.]+);/);
  assert.ok(m, 'timing constants found');
  const winPerf = Number(m[1]);
  const winOk = Number(m[2]);
  assert.ok(winOk >= 2.0, `WIN_OK should be loosened >= 2.0, got ${winOk}`);
  assert.ok(winPerf >= 1.6 && winPerf <= 1.8, `WIN_PERF stays balanced, got ${winPerf}`);
});

test('hitAccuracyProfile scales aimReach, spdK, spinK, and powerK monotonically with timing accuracy', () => {
  const hitAccuracyProfile = extractHitAccuracyProfile();
  const perf = 0.047;
  const ok = 0.185;
  const samples = [0, 0.02, 0.047, 0.08, 0.12, 0.16, 0.185].map((dt) =>
    hitAccuracyProfile({ dt, perf, ok, okEarly: ok, perfect: Math.abs(dt) <= perf, free: false, clutchSave: false })
  );

  for (let i = 1; i < samples.length; i++) {
    assert.ok(samples[i - 1].acc > samples[i].acc, `acc decreases as |dt| grows (${i})`);
    assert.ok(samples[i - 1].aimReach > samples[i].aimReach, `aimReach decreases as |dt| grows (${i})`);
    assert.ok(samples[i - 1].spdK > samples[i].spdK, `spdK decreases as |dt| grows (${i})`);
    assert.ok(samples[i - 1].spinK > samples[i].spinK, `spinK decreases as |dt| grows (${i})`);
  }

  // Bullseye vs outer edge spread is clear and strong
  const bullseye = samples[0];
  const edge = samples[samples.length - 1];
  assert.ok(bullseye.aimReach >= 0.70 && edge.aimReach <= 0.22, 'corner aim narrows near center on outer-edge hits');
  assert.ok(bullseye.spdK >= 1.25 && edge.spdK <= 0.68, 'ball speed scales strongly from loose edge to bullseye');
  assert.ok(bullseye.spinK >= 1.48 && edge.spinK <= 0.62, 'spin scales strongly from loose edge to bullseye');
  assert.ok(html.includes('if(q.spinAcc!=null) baseStr*=q.spinAcc;'), 'shotPath applies continuous spinAcc to baseStr');
  assert.ok(html.includes('1+.05*(1-z)'), 'late timing flavor never inverts spin accuracy');
  assert.ok(html.includes('const netBase=(1-accN)*.085'), 'loose outer hits carry deterministic net safety loft');
  assert.ok(html.includes("popup(side,'GREAT','#7df0b0')"), 'high-accuracy non-perfect hits show GREAT tier feedback');
  assert.ok(html.includes('const dull=!o.perfect&&acc<.32&&pw<.45;'), 'loose outer hits use duller racket contact audio');

  // Symmetric for early vs late
  const early = hitAccuracyProfile({ dt: -0.09, perf, ok, okEarly: ok, perfect: false, free: false });
  const late = hitAccuracyProfile({ dt: 0.09, perf, ok, okEarly: ok, perfect: false, free: false });
  assert.equal(early.acc, late.acc);
  assert.equal(early.spdK, late.spdK);
  assert.equal(early.spinK, late.spinK);
});

test('hitAccuracyProfile handles clutchSave softly and free/smash cleanly', () => {
  const hitAccuracyProfile = extractHitAccuracyProfile();
  const clutch = hitAccuracyProfile({ dt: 0.22, perf: 0.047, ok: 0.185, okEarly: 0.185, perfect: false, free: false, clutchSave: true });
  assert.ok(clutch.acc < 0.2 && clutch.spdK < 0.85 && clutch.aimReach < 0.3, 'clutchSave returns a soft safe ball');

  const smashPerf = hitAccuracyProfile({ dt: -0.05, perf: 0.14, ok: 0.24, okEarly: 0.24, perfect: true, free: true });
  const smashOk = hitAccuracyProfile({ dt: 0.18, perf: 0.14, ok: 0.24, okEarly: 0.24, perfect: false, free: true });
  assert.ok(smashPerf.spdK > smashOk.spdK && smashPerf.spinK > smashOk.spinK);
});
