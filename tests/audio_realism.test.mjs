import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('public/index.html', 'utf8');

function extractSlice(startMarker, endMarker) {
  const s = html.indexOf(startMarker);
  assert.ok(s >= 0, `missing marker: ${startMarker}`);
  const e = html.indexOf(endMarker, s);
  assert.ok(e > s, `missing end marker: ${endMarker}`);
  return html.slice(s, e);
}

test('Menu and unlock sounds remain restored verbatim to original', () => {
  const uiBlock = extractSlice('function sTick(', '// Organic foley helpers');
  assert.ok(uiBlock.includes('const UI_TONE={go:[820,2600],back:[560,1700],pad:[700,2300],tap:[680,2100]};'), 'original UI_TONE restored');
  assert.ok(uiBlock.includes('sTick(t,g,body,snap,kind===\'pad\'?.6:.72);'), 'original sUI tick call restored');
  assert.ok(uiBlock.includes('[[1318.5,0],[1975.5,.09],[2637,.18],[659.3,0]]'), 'original sChime frequencies restored');
});

test('Non-Overdrive audio functions remain restored verbatim to original', () => {
  const sAudioFn = extractSlice('function sAudio()', 'function auReset(');
  assert.ok(!sAudioFn.includes("hpf.type='highpass'"), 'sAudio master chain restored without extra highpass');
  assert.ok(!sAudioFn.includes("airLp.type='lowpass'"), 'sAudio master chain restored without extra air lowpass');

  const sVoiceFn = extractSlice('function sVoice(', 'function sMode(');
  assert.ok(sVoiceFn.includes('src.connect(AU.send||AU.bus);'), 'original sVoice send routing restored');
  assert.ok(!sVoiceFn.includes('pn.pan.value='), 'original sVoice panner line restored');

  const packs = extractSlice('const SND_PACKS={', 'function sndPackOf(');
  assert.ok(packs.includes('modeF:980'), 'original SND_PACKS restored');

  const fireFn = extractSlice('function fireTick(', 'function sFire(');
  assert.ok(fireFn.includes('sub.frequency.value=48;'), 'original fireTick sub drone restored');

  const sampleFn = extractSlice('function sSample(', 'const RUB_TONE=');
  assert.ok(sampleFn.includes('s.start(t); return true;'), 'original sSample signature restored');
  assert.ok(!sampleFn.includes('off=0'), 'original sSample signature has no off parameter');

  const snd = extractSlice('function sound(', '// ---------- flow ----------');
  assert.ok(snd.includes("os.type='triangle';"), 'original squeak oscillator restored');
});

test('Overdrive & Balance tactical cues use organic sample/foley layers without synth arpeggios', () => {
  const helpers = extractSlice('// Organic foley helpers', 'function sWhoomp(');
  assert.ok(helpers.includes('function sOdAir('), 'sOdAir helper present');
  assert.ok(helpers.includes('function sOdThump('), 'sOdThump helper present');
  assert.ok(helpers.includes('function sOdScuff('), 'sOdScuff helper present');

  const snd = extractSlice('function sound(', '// ---------- flow ----------');
  for (const cue of ["type==='odReady'", "type==='odFire'", "type==='guardBreak'", "type==='clutchSave'"]) {
    assert.ok(snd.includes(cue), `missing cue ${cue}`);
  }
  const odSection = extractSlice("else if(type==='odReady')", "else if(type==='floor')");
  assert.ok(odSection.includes("sSample('soft'"), 'odReady/guardBreak use real soft WAV takes');
  assert.ok(odSection.includes("sSample('hard'"), 'odFire/clutchSave use real hard WAV takes');
  assert.ok(odSection.includes('sOdAir('), 'tactical cues use filtered air foley');
  assert.ok(odSection.includes('sOdThump('), 'tactical cues use organic thump foley');
  assert.ok(odSection.includes('sOdScuff('), 'tactical cues use sole scuff foley');

  const forbidden = ['523,', '659,', '1046,', '440,', '880,', '1174,'];
  for (const pat of forbidden) {
    assert.ok(!odSection.includes(`sMode(t` ) || !odSection.includes(pat), `synthetic arpeggio pitch present in OD cues: ${pat}`);
  }
  assert.ok(!odSection.includes('sFire('), 'odFire should not layer synthetic sFire roar');
  assert.ok(!odSection.includes('sMode('), 'OD/Balance cue bodies should not call sMode directly');
});

test('Inline scripts in public/index.html parse without syntax errors', () => {
  const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0);
  for (const [, code] of scripts) {
    if (!code.trim()) continue;
    assert.doesNotThrow(() => new Function(code), 'inline script syntax error');
  }
});
