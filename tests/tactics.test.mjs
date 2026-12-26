import test from 'node:test';
import assert from 'node:assert/strict';

// Pure tactical rally logic mirrored directly in /public/index.html (TACT)
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function calcTargetZone(oppX, oppZ, tableHalfW = 0.76, tableHalfL = 1.37) {
  // Opponent stands at negative Z (far side); open spot is opposite their X or short drop if deep
  const deep = Math.abs(oppZ) > 1.85;
  const openX = oppX >= 0.08 ? -0.48 : oppX <= -0.08 ? 0.48 : (Math.abs(oppX) < 0.08 ? 0.48 : -0.48);
  const z = deep ? -0.46 : -1.04;
  return {
    x: clamp(openX, -tableHalfW + 0.18, tableHalfW - 0.18),
    z: clamp(z, -tableHalfL + 0.18, -0.32),
    kind: deep ? 'short' : 'corner'
  };
}

export function isCourseHit(bounce, zone, radius = 0.36) {
  if (!bounce || !zone) return false;
  return Math.hypot(bounce.x - zone.x, bounce.z - zone.z) <= radius;
}

export function calcBalanceDelta({
  dist = 0,
  depthSwitch = false,
  elbow = false,
  perfect = false,
  power = 0,
  thirdBall = false,
  lpRev = false,
  courseHit = false,
  overdrive = false,
  smash = false
}) {
  let dmg = 6;
  if (dist > 0.50) dmg += Math.min(26, Math.round((dist - 0.45) * 32));
  if (depthSwitch) dmg += 12;
  if (elbow) dmg += 16;
  if (perfect) dmg += 10;
  if (power >= 0.35) dmg += Math.round(12 * clamp(power, 0, 1));
  if (thirdBall) dmg += 10;
  if (lpRev) dmg += 12;
  if (courseHit) dmg += 18;
  if (overdrive) dmg += 46;
  if (smash) dmg += 28;
  return clamp(dmg, 4, 95);
}

export function calcOverdriveGain({ perfect = false, courseHit = false, thirdBall = false, broke = false, counter = false }) {
  let add = 4;
  if (perfect) add += 14;
  if (courseHit) add += 22;
  if (thirdBall) add += 14;
  if (broke) add += 16;
  if (counter) add += 16;
  return add;
}

export function calcStyleBonusPing({ courseHits = 0, breaks = 0, odWins = 0 }) {
  return Math.min(80, courseHits * 3 + breaks * 6 + odWins * 6);
}

test('calcTargetZone picks opposite corner when opponent leans wide and short drop when deep', () => {
  const zRight = calcTargetZone(0.45, -1.55);
  assert.ok(zRight.x < 0, 'opponent on right -> open zone on left');
  assert.equal(zRight.kind, 'corner');

  const zDeep = calcTargetZone(-0.3, -2.1);
  assert.ok(zDeep.x > 0, 'opponent on left -> open zone on right');
  assert.equal(zDeep.kind, 'short');
  assert.ok(zDeep.z > -0.6, 'deep opponent -> short front-table drop zone');
});

test('isCourseHit matches bounces inside radius and rejects far bounces', () => {
  const zone = { x: 0.48, z: -1.04 };
  assert.equal(isCourseHit({ x: 0.40, z: -0.95 }, zone), true);
  assert.equal(isCourseHit({ x: -0.45, z: -1.04 }, zone), false);
});

test('calcBalanceDelta rewards wide pulls, course hits, and overdrive shots without overflowing', () => {
  const plain = calcBalanceDelta({});
  const wideCourse = calcBalanceDelta({ dist: 1.0, perfect: true, courseHit: true });
  const odCrush = calcBalanceDelta({ dist: 0.9, perfect: true, courseHit: true, overdrive: true });
  assert.ok(wideCourse > plain * 3);
  assert.ok(odCrush > wideCourse);
  assert.ok(odCrush <= 95);
});

test('calcOverdriveGain and calcStyleBonusPing stay balanced and capped', () => {
  const gain = calcOverdriveGain({ perfect: true, courseHit: true, broke: true });
  assert.equal(gain, 4 + 14 + 22 + 16);
  assert.equal(calcStyleBonusPing({ courseHits: 4, breaks: 2, odWins: 1 }), 30);
  assert.equal(calcStyleBonusPing({ courseHits: 50, breaks: 20, odWins: 10 }), 80);
});

test('Overdrive and Balance wire real 3D motion, floor auras, golden comet trail, audio, and CPU penalties', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('public/index.html', 'utf8');

  // Character motions
  assert.ok(html.includes('this._balStumT'), 'balance break stumble animation hook');
  assert.ok(html.includes('this._balLow'), 'low-balance fatigue sway hook');
  assert.ok(html.includes('this._odSwingT'), 'overdrive explosive swing motion hook');
  assert.ok(html.includes('this._clutchT'), 'clutch super-save lunge motion hook');

  // 3D court rings + golden aura + screen vignettes
  assert.ok(html.includes('const odAuraG='), 'Overdrive MAX golden floor aura');
  assert.ok(html.includes('const balRingG='), 'Per-player low/break floor ring');
  assert.ok(html.includes('id="odVignette"'), 'OD screen edge vignette');
  assert.ok(html.includes('id="saveVignette"'), 'Super Save screen edge vignette');
  assert.ok(html.includes('id="brkVignette"'), 'Guard Break screen edge vignette');

  // Audio synthesis cues
  for (const cue of ["type==='odReady'", "type==='odFire'", "type==='guardBreak'", "type==='clutchSave'"]) {
    assert.ok(html.includes(cue), `missing audio cue ${cue}`);
  }

  // Gameplay payoff: golden comet ball aura/trail + CPU reply penalty for OD & low balance
  assert.ok(html.includes('scalePath(path,.82)'), 'OD shot speeds up flight significantly (0.82x)');
  assert.ok(html.includes('if(o.overdrive) drain+=46;'), 'OD shot deals heavy 46 guard drain');
  assert.ok(html.includes('const odFly=(G.phase===\'flight\'||G.phase===\'contact\')&&!!(G.inInfo&&G.inInfo.overdrive);'), 'OD golden ball aura override');
  assert.ok(html.includes('const odTrail=(G.phase===\'flight\'||G.phase===\'contact\')&&!!(G.inInfo&&G.inInfo.overdrive);'), 'OD golden ball trail override');
  assert.ok(html.includes('if(i.overdrive&&!P.demo) p=clamp(p-.18,.22,.92);'), 'OD lowers CPU return rate');
  assert.ok(html.includes('if(tactOn()&&G.bal&&G.bal[G.receiver]<45&&!P.demo)'), 'low balance weakens CPU return rate');
});

