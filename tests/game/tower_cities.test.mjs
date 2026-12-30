import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
// a save from the time of the World Tour: one cup won and a tour half played
before(async () => { app = await start(); g = await open(app, { width: 1100, height: 700, before: () => { if (!localStorage.getItem('tt3d-tour')) localStorage.setItem('tt3d-tour', '{"won":{"nation":2},"cur":{"ti":1,"rd":2,"opp":[1,2]},"day":"2026-12-01"}'); } }); await g.run(() => { renderer.render = () => {}; }); });
after(() => app.close());

test('the World Tour is gone from the menu, its cups are kept', async () => {
  const r = await g.run(() => ({ menu: document.querySelectorAll('[data-go="tour"],[data-screen="tour"]').length, won: CUPS.won, merged: JSON.parse(accMerge({ 'tt3d-tour': '{"won":{"city":1},"cur":{"ti":0}}' }, { 'tt3d-tour': '{"won":{"city":3,"asia":1}}' })['tt3d-tour']) }));
  assert.deepEqual(r, { menu: 0, won: { nation: 2 }, merged: { won: { city: 3, asia: 1 } } });
});

test('every fifth floor is the city rival, in the right place, looking like a player of that city', async () => {
  // plays the floors by winning each at once
  const seen = await g.run(() => {
    window.__stop = true; goHome('tower'); document.getElementById('twStartNew').click(); const out = [];
    for (let n = 1; n <= 25; n++) {
      if (n === 1) document.getElementById('twCardDlg').click(); else { G.tower._act = 'retry'; towerAgain(); }   // straight to the next floor, without a card
      if (VS.on) closeVS(true);
      out.push({ n, f: G.tower.floor, boss: G.tower.boss, venue: G.tower.venue, name: G.tower.oppName, art: G.tower.art, kit: GEAR[1].kit, conds: G.tower.condIds });
      G.winner = 0; G.phase = 'over'; towerAfter();
      if (n % 5 === 0) out[out.length - 1].text = document.getElementById('menuText').textContent;
    }
    return { out, won: CUPS.won, saved: localStorage.getItem('tt3d-tour'), ach: ['tour_1', 'tour_all'].map(k => !!REC.ach[k]), story: STORY.flatMap(s => s.lineup || []), kitOf: Object.fromEntries(STORY.map(s => [s.id, s.kit])), arts: TW_CITY.map(c => c.arts) };
  });
  const B = seen.out.filter(x => x.boss);
  assert.deepEqual(B.map(x => x.n), [5, 10, 15, 20, 25]);
  assert.deepEqual(B.map(x => x.venue), ['roof', 'busan', 'shanghai', 'paris', 'roof']);
  // names are made up afresh: nobody from the story, nobody twice in one climb
  const names = seen.out.map(x => x.name); assert.equal(new Set(names).size, 25, names.join()); for (const n of names) assert.ok(n && !seen.story.some(s => n.includes(s)), n);
  B.forEach((x, i) => assert.ok(seen.arts[i % 4].includes(x.art), x.art)); for (const x of seen.out) assert.equal(x.kit, seen.kitOf[x.art], x.art);
  const h = await open(app, { width: 1100, height: 700 });
  const other = await h.run(() => { renderer.render = () => {}; window.__stop = true; const o = []; goHome('tower'); document.getElementById('twStartNew').click(); for (let n = 1; n <= 5; n++) { if (n === 1) document.getElementById('twCardDlg').click(); else { G.tower._act = 'retry'; towerAgain(); } if (VS.on) closeVS(true); o.push(G.tower.oppName); G.winner = 0; G.phase = 'over'; towerAfter(); } return o; });
  assert.notDeepEqual(other, names.slice(0, 5));
  assert.match(B[0].text, /서울 트로피 획득/); assert.doesNotMatch(B[1].text, /트로피/); assert.doesNotMatch(B[4].text, /트로피/);
  assert.deepEqual(seen.won, { nation: 3, city: 2, asia: 1, world: 1 }); assert.deepEqual(JSON.parse(seen.saved), { won: seen.won }); assert.deepEqual(seen.ach, [true, true]);
  assert.deepEqual(g.errors, []);
});

test('the climb paints its whole picture, so no earlier frame shows through', async () => {
  const seen = await g.run(() => { window.__stop = true; G.tower._act = 'pickCard'; document.getElementById('menu').hidden = true; towerAgain(); const c = document.querySelector('.twk canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) clear++; return clear; });
  assert.equal(seen, 0);
});
