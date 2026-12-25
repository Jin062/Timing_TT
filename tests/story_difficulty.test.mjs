import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('public/index.html', 'utf8');

function extractBlock(startRe, endRe) {
  const s = html.search(startRe);
  assert.ok(s >= 0, `Could not find start pattern: ${startRe}`);
  const rest = html.slice(s);
  const e = rest.search(endRe);
  assert.ok(e > 0, `Could not find end pattern: ${endRe}`);
  return rest.slice(0, e);
}

function buildStoryEnv() {
  const storyDefs = extractBlock(/const amateur=\(o\)=>Object\.assign/, /const SP=\{stage:0/);
  const storyAiFn = extractBlock(/function storyAI\(st,sub,hard\)\{/, /function storyOpp\(st,sub\)\{/);
  const rampBlock = extractBlock(/function cpuSkill\(P\)\{/, /\/\/ ---- the computer's memory/);
  const paceLine = html.match(/function storyPace\(i,srv\)\{[^\n]+\}/);
  assert.ok(paceLine, 'storyPace function must exist');

  const src = `
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const G = { mode: 'cpu', story: { i: 0, sub: 0 }, hard: false };
    ${storyDefs}
    ${storyAiFn}
    ${rampBlock}
    ${paceLine[0]}
    return {
      G, STORY, TEAMS, LAST_AMATEUR,
      storyAI, cpuSkill, storyMissK, storyMissK0, storyWinK, storyWinK0, storyPace,
      STORY_RAMP, STORY_RAMP_HARD, STORY_WIN, STORY_WIN_HARD, STORY_HARD, SC_CURVE, SC_CURVE_HARD
    };
  `;
  return new Function(src)();
}

test('Normal Story China Ace is meaningfully toned down while staying the toughest normal stage', () => {
  const env = buildStoryEnv();
  const chinaIdx = env.STORY.findIndex((s) => s.id === 'team1c');
  const nigeriaIdx = env.STORY.findIndex((s) => s.id === 'team16c');
  const pro2Idx = env.LAST_AMATEUR;
  assert.equal(chinaIdx, env.STORY.length - 1, 'China Ace is the final stage');

  env.G.hard = false;
  env.G.story = { i: chinaIdx, sub: 0 };

  const chinaNormal = env.storyAI(env.STORY[chinaIdx], 0, false);
  const chinaSkill = env.cpuSkill(chinaNormal);
  const nigeriaNormal = env.storyAI(env.STORY[nigeriaIdx], 0, false);

  // Toned-down Normal China Ace bounds
  assert.ok(chinaSkill.perf <= 0.80, `Normal China Ace perf cap should be <= 0.80, got ${chinaSkill.perf}`);
  assert.ok(chinaNormal.spin <= 1.32, `Normal China Ace spin should be <= 1.32, got ${chinaNormal.spin}`);
  assert.ok(env.storyMissK() >= 0.75, `Normal China Ace storyMissK should be >= 0.75, got ${env.storyMissK()}`);
  assert.ok(env.storyWinK() >= 0.94, `Normal China Ace player window should be >= 0.94, got ${env.storyWinK()}`);
  assert.ok(env.storyPace(chinaIdx, false) >= 0.87, `Normal China Ace rally pace should be >= 0.87, got ${env.storyPace(chinaIdx, false)}`);
  assert.ok(env.SC_CURVE.end >= 0.48 && env.SC_CURVE.fall <= 0.35, 'Normal WC ladder curve stays rewarding');

  // China Ace still clearly harder than WC entry (Nigeria) and pro2
  assert.ok(chinaNormal.hit > nigeriaNormal.hit, 'China Ace still has higher hit accuracy than WC #16');
  assert.ok(env.storyMissK() < (() => { env.G.story.i = nigeriaIdx; return env.storyMissK(); })(), 'China Ace miss multiplier stays tighter than WC #16');
  env.G.story.i = pro2Idx;
  const pro2Miss = env.storyMissK();
  assert.ok(pro2Miss >= 0.74, `Normal pro2 storyMissK also toned down (>= 0.74), got ${pro2Miss}`);
});

test('Enhanced (강화) mode preserves its exact original difficulty curve untouched', () => {
  const env = buildStoryEnv();
  const chinaIdx = env.STORY.findIndex((s) => s.id === 'team1c');

  env.G.hard = true;
  env.G.story = { i: chinaIdx, sub: 0 };

  const chinaHard = env.storyAI(env.STORY[chinaIdx], 0, true);
  const chinaHardSkill = env.cpuSkill(chinaHard);

  // Original Enhanced numbers preserved
  assert.ok(chinaHardSkill.perf >= 0.94, `Hard China Ace perf stays >= 0.94, got ${chinaHardSkill.perf}`);
  assert.ok(Math.abs(env.storyMissK() - 0.58 * 0.34) < 1e-6, `Hard China Ace storyMissK exact original (0.58*0.34), got ${env.storyMissK()}`);
  assert.ok(Math.abs(env.storyWinK() - 0.90 * 0.85) < 1e-6, `Hard China Ace storyWinK exact original (0.90*0.85), got ${env.storyWinK()}`);
  assert.ok(Math.abs(env.storyPace(chinaIdx, false) - (1 - 0.18) * 0.95) < 1e-6, 'Hard China Ace pace exact original');
  assert.equal(env.SC_CURVE_HARD.end, 0.28, 'Hard WC ladder end preserved at 0.28');
  assert.equal(env.SC_CURVE_HARD.fall, 0.60, 'Hard WC ladder fall preserved at 0.60');
});

test('Free play / Ranked cpuSkill is unaffected by Normal Story toning', () => {
  const env = buildStoryEnv();
  env.G.story = null;
  env.G.hard = false;
  const sample = { hit: 0.97, read: 0.94, rcv: 0.93, perf: 0.85, kill: 0.96, press: 0.05, fade: 0.04, power: 0.3 };
  const sk = env.cpuSkill(sample);
  assert.ok(Math.abs(sk.perf - 0.94) < 1e-6, 'Non-story cpuSkill keeps original 0.94 perf cap');
  assert.ok(Math.abs(sk.wrong - 0.65) < 1e-6, 'Non-story cpuSkill keeps original 0.65 wrong-foot rate');
});
