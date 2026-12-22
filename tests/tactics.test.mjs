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
  if (overdrive) dmg += 34;
  if (smash) dmg += 28;
  return clamp(dmg, 4, 85);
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
  assert.ok(odCrush <= 85);
});

test('calcOverdriveGain and calcStyleBonusPing stay balanced and capped', () => {
  const gain = calcOverdriveGain({ perfect: true, courseHit: true, broke: true });
  assert.equal(gain, 4 + 14 + 22 + 16);
  assert.equal(calcStyleBonusPing({ courseHits: 4, breaks: 2, odWins: 1 }), 30);
  assert.equal(calcStyleBonusPing({ courseHits: 50, breaks: 20, odWins: 10 }), 80);
});
