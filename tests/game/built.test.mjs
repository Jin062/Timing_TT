// The copy that goes live: tools/split.py moves the game script out of index.html, so that copy has to start and play too.
import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, start } from './harness.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the split copy starts, lacks no file and plays a point', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'tt-built-')), dist = path.join(tmp, 'dist');
  let app;
  try {
    execFileSync('python3', ['tools/split.py', 'public', dist], { cwd: REPO });
    app = await start(dist);
    const g = await open(app);
    assert.ok(g.requests.some(u => /\/js\/app\.[0-9a-f]+\.js$/.test(u)), 'the game script comes from its own file');
    const r = await g.run(() => {
      __begin({ mode: 'cpu', lv: 1 });
      const bad = __play(60, () => G.score[0] + G.score[1] > 0);
      return { bad, points: G.score[0] + G.score[1] };
    });
    assert.deepEqual(r, { bad: 0, points: 1 });
    assert.deepEqual(g.errors, []);
    assert.deepEqual(app.missing.filter(f => f !== '/favicon.ico'), []);
  } finally {
    await app?.close(); await rm(tmp, { recursive: true, force: true });
  }
});
