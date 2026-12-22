import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const page = read('public/index.html');
const src = fs.readdirSync(new URL('../src/mods/', import.meta.url)).filter(f => f.endsWith('.js')).sort().map(f => read('src/mods/' + f)).join('\n');

test('the page holds the current modules', () => {
  execFileSync('python3', [new URL('../tools/mods.py', import.meta.url).pathname, '--check']);
});

test('every inline script parses', () => {
  for (const [, attrs, code] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))
    if (!/src=|json|module/.test(attrs)) new Function(code);
});

test('no duplicate ids in the static page', () => {
  const html = page.replace(/<script[\s\S]*?<\/script>/g, ''), seen = new Set(), dup = [];
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) seen.has(id) ? dup.push(id) : seen.add(id);
  assert.deepEqual(dup, []);
});

test('every module string has four translations with the same placeholders', () => {
  const tx = new Function(read('src/mods/05-text.js').split('const mt=')[0] + read('src/mods/06-text-more.js').split('{ const n=')[0] + ';return MOD_TX')();
  const ph = s => (s.match(/\{\w\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(tx)) {
    assert.equal(v.length, 4, k);
    v.forEach((s, i) => { assert.equal(ph(s), ph(k), k); if (i !== 1) assert.doesNotMatch(s, /[가-힣]/, k); });
  }
  for (const [, s] of src.matchAll(/\bmt\('([^']*[가-힣][^']*)'/g)) assert.ok(tx[s], 'missing: ' + s);
  for (const [, s] of src.matchAll(/(?:tape\('\w+','\w+',|ball\('\w+',|kit\('\w+',|\{name:)'([^']*[가-힣][^']*)'/g)) assert.ok(tx[s], 'missing: ' + s);
});

test('season uniforms have their artwork', () => {
  for (const [, id] of src.matchAll(/kit\('(ss\d\w)'/g))
    for (const part of ['front', 'back', 'shorts']) assert.ok(fs.existsSync(new URL(`../public/kits/${id}_${part}.webp`, import.meta.url)), id + part);
});
