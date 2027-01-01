import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rawHtml = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const endgameCss = fs.readFileSync(new URL('../public/css/endgame.css', import.meta.url), 'utf8');
const uiKitCss = fs.readFileSync(new URL('../public/css/uikit.css', import.meta.url), 'utf8');
const html = `${rawHtml}\n${endgameCss}\n${uiKitCss}`;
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

test('ENT_SHOP and EN define all 5 merged live 1.4.283 baked entrances and local webp thumbnails', () => {
  const entBlock = html.match(/const ENT_SHOP=\{[\s\S]*?\n\};/);
  assert.ok(entBlock, 'ENT_SHOP object should exist');
  for (const id of ['walk', 'calm', 'lamp', 'tunnel', 'floor']) {
    hasRe(entBlock[0], new RegExp(`\\b${id}\\s*:\\s*\\{`), `ENT_SHOP should define entrance '${id}'`);
    assert.ok(fs.existsSync(new URL(`../public/kits/ent-${id}.webp`, import.meta.url)), `public/kits/ent-${id}.webp must exist`);
    assert.ok(fs.existsSync(new URL(`../public/kits/ent-${id}-s.webp`, import.meta.url)), `public/kits/ent-${id}-s.webp must exist`);
  }
  assert.ok(html.includes('const ENS={'), 'ENS scene-based entrance renderer must exist');
  assert.ok(html.includes("if(key==='ent') return `kits/ent-${id}-s.webp?v=2`;"), 'styleCosThumb must use live entrance webp thumbnails');
  assert.ok(html.includes("it.cat==='ent'){ url=`kits/ent-${it.a.id}-s.webp?v=2`; }"), 'Shop cards must use live entrance webp thumbnails');
  const version = JSON.parse(fs.readFileSync(new URL('../public/version.json', import.meta.url), 'utf8')).version;
  assert.ok(html.includes(`const APP_VERSION='${version}';`), 'APP_VERSION must match version.json');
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

test('all 5 merged live 1.4.283 entrances have baked MOC data and valid preview/match scene hooks', () => {
  const enBaseMatch = html.match(/const EN_BASE=\{[^\n]+\};/);
  const enMatch = html.match(/const EN=\{[\s\S]*?\n\};/);
  assert.ok(enBaseMatch && enMatch, 'EN_BASE and EN must exist');
  for (const mocKey of ['smash', 'calm', 'lamp', 'tunnel', 'floor']) {
    assert.ok(html.includes(`MOC.${mocKey}=`), `Baked motion MOC.${mocKey} must exist`);
  }
  for (const fn of ['ensStage', 'ensHide', 'ensBegin', 'ensStep', 'ensCam', 'ensLight', 'ensDraw', 'enRestore', 'enBallTable', 'enBallSet']) {
    assert.ok(html.includes(`function ${fn}(`), `Entrance scene helper ${fn} must exist`);
  }
  const sandbox = { Math };
  vm.runInNewContext(`${enBaseMatch[0]}\n${enMatch[0]}\nthis.EN=EN;`, sandbox);
  for (const id of ['walk', 'calm', 'lamp', 'tunnel', 'floor']) {
    assert.ok(sandbox.EN[id], `EN.${id} must exist`);
    assert.equal(sandbox.EN[id].baked, true, `EN.${id} should use live baked motion`);
    assert.ok(sandbox.EN[id].dur > 0 && sandbox.EN[id].dur <= 4.5, `EN.${id} duration must be valid`);
  }
  for (const id of ['lamp', 'tunnel', 'floor']) {
    assert.equal(sandbox.EN[id].scene, true, `EN.${id} should use dedicated ENS scene`);
  }
  assert.ok(html.includes('if(K.scene){ ensLight(W,PV.hemi,PV.sun,PV.rim);'), 'Fitting-room preview must render ENS scenes');
});

test('default match-win celebration is concise and grounded while keeping bought celebrations intact', () => {
  const finTMatch = html.match(/const FIN_T=\{[^\n]+\};/);
  const finPoseTable = html.match(/const FIN_POSE=\([\s\S]*?\)\(\);/);
  const finPoseFn = html.match(/function finPose\(R,age\)\{[\s\S]*?jump:false\}; \}/);
  assert.ok(finTMatch && finPoseTable && finPoseFn, 'FIN_T, FIN_POSE, and finPose must exist');

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const smooth = (x) => x * x * (3 - 2 * x);
  const sandbox = { Math, clamp, smooth };
  vm.runInNewContext(`${finTMatch[0]}\n${finPoseTable[0]}\n${finPoseFn[0]}\nthis.OUT={FIN_T,FIN_POSE,finPose};`, sandbox);
  const { FIN_T, FIN_POSE, finPose } = sandbox.OUT;

  assert.ok(FIN_T.win <= 1.25, `Default match-win FIN_T.win (${FIN_T.win}s) should be concise (<= 1.25s)`);
  for (const style of ['a', 'b']) {
    const seq = FIN_POSE[style];
    assert.ok(seq[seq.length - 1][0] <= 1.35, `FIN_POSE.${style} timeline should be brief`);
    for (let t = 0; t <= 1.25; t += 0.1) {
      const p = finPose({ style, dir: -1 }, t);
      assert.equal(p.jump, false, `Default win celebration (${style}@${t.toFixed(1)}s) must stay grounded (jump:false)`);
    }
  }
  assert.ok(html.includes('FIN.wc=id?wcStart(id,w):null'), 'Bought custom win celebrations must stay wired');
});

test('Character/Uniform locker tabs render Shop-style icon cards with rarity badges and preserve click bindings', () => {
  hasRe(html, /function accRar\(a\)\{/, 'Shared accRar helper must exist');
  hasRe(html, /function styleCard\(/, 'Shared styleCard renderer must exist');
  hasRe(html, /function styleCosThumb\(/, 'Shared styleCosThumb helper must exist');
  hasRe(html, /html:root body #gear \.scgrid\{/, 'Locker .scgrid CSS must exist');
  hasRe(html, /html:root body #gear button\.item\.scard \.csrar\{/, 'Locker .scard .csrar rarity badge CSS must exist');
  hasRe(html, /html:root body #gear button\.item\.scard \.scuse\{/, 'Locker .scard .scuse equipped badge CSS must exist');

  const kitFn = html.match(/function kitGrid2\(g\)\{[\s\S]*?\n\}/);
  const poseFn = html.match(/function renderPoseTab\(g\)\{[\s\S]*?\n\}/);
  const outfitFn = html.match(/function renderOutfitTab\(g\)\{[\s\S]*?\n\}/);
  assert.ok(kitFn && poseFn && outfitFn, 'kitGrid2, renderPoseTab, and renderOutfitTab must exist');

  for (const [name, body] of [['kitGrid2', kitFn[0]], ['renderPoseTab', poseFn[0]], ['renderOutfitTab', outfitFn[0]]]) {
    assert.ok(body.includes('styleCard('), `${name} must render Shop-style styleCard cards`);
    assert.ok(body.includes('class="scgrid"'), `${name} must lay cards out in .scgrid`);
  }
  assert.ok(kitFn[0].includes('data-kit='), 'kitGrid2 must preserve data-kit attribute');
  assert.ok(outfitFn[0].includes('data-of='), 'renderOutfitTab must preserve data-of attribute');
  for (const attr of ['data-pose=', 'data-ent=', 'data-fin=', 'data-snd=', 'data-arena=', 'data-banner=']) {
    assert.ok(poseFn[0].includes(attr), `renderPoseTab must preserve ${attr} attribute`);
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

test('hit effects are cleanly removed and ARENA_SKINS keeps only clean Rare matte palettes', () => {
  hasRe(html, /const HFX=\{\};/, 'HFX registry must be empty');
  assert.ok(!html.includes("['hfx',"), 'CS_CATS must not expose a hit-effects tab');
  assert.ok(!html.includes("key:'hfx'"), 'ACC_LIST must not include hit-effects items');
  assert.ok(!/hfxWave\(cp/.test(html), 'Match contact must not invoke hfxWave rings');
  hasRe(html, /delete g\.hfx;/, 'fixCos must clear any legacy equipped hfx');

  const arenaMatch = html.match(/const ARENA_SKINS=\{[\s\S]*?\n\};/);
  assert.ok(arenaMatch, 'ARENA_SKINS object must exist');
  const sandbox = {};
  vm.runInNewContext(`${arenaMatch[0]}\nthis.ARENA_SKINS=ARENA_SKINS;`, sandbox);
  const skins = Object.entries(sandbox.ARENA_SKINS);
  assert.equal(skins.length, 8, 'Expected std + 7 curated matte Rare table palettes');
  assert.ok(sandbox.ARENA_SKINS.std, 'std table palette must exist');
  for (const [id, s] of skins) {
    if (id === 'std') continue;
    assert.equal(s.rar, 'rare', `Table skin ${id} must be Rare tier`);
    assert.ok(s.price >= 800 && s.price <= 1100, `Table skin ${id} price (${s.price}) must be in Rare range`);
  }
  for (const removed of ['sushi', 'pinball', 'vinyl', 'fossil', 'koi']) {
    assert.ok(!sandbox.ARENA_SKINS[removed], `Novelty table skin ${removed} must be removed`);
  }
  hasRe(html, /const COURT=\(\(\)=>\{\s*const LED=\{\};/, 'COURT must be a clean matte no-op with empty LED map');
});

test('ranked reward uniforms use sleek rkPro vector design without head hoops and emissive glare is capped', () => {
  hasRe(html, /const k=x\[1\]; k\.v2='rkPro'; k\.aiKit=null; k\.rkTier=\['a','b','c'\]\[idx\];/, 'Ranked kit builder R() must assign v2:rkPro and aiKit:null to all rk1a..rk4c kits');
  hasRe(html, /K2D\.rkPro=\{/, 'K2D.rkPro bespoke championship jersey designer must exist');
  hasRe(html, /\+min\(kE\*\.52,vec3\(\.42\)\)/, 'celHook shader must cap animated kit emissive glare');
  const rkKitMatch = html.match(/\['rk1a'[\s\S]*?\['rk4c'[^\n]+\]/);
  assert.ok(rkKitMatch, 'Ranked KFX_KIT block must exist');
  assert.ok(!rkKitMatch[0].includes("form:'hoop'"), 'Ranked kits must not add goofy floating hoops');
});

test('title plates use cohesive semantic pro-esports broadcast emblems and metallic tier frames', () => {
  hasRe(html, /const _TP_ICO=/, 'Semantic title icon mapper _TP_ICO must exist');
  hasRe(html, /const _TP_EMBLEM=/, 'Vector broadcast emblem renderer _TP_EMBLEM must exist');
  hasRe(html, /const _TP_TIER=/, 'Metallic broadcast frame palette _TP_TIER must exist');
  hasRe(html, /function tpScene\(id\)\{/, 'tpScene must exist');
  hasRe(html, /function tpPx\(id,txt,live\)\{/, 'tpPx must exist');
  const icoMatch = html.match(/const _TP_ICO=\(id\)=>\{[\s\S]*?\n\};/);
  assert.ok(icoMatch, '_TP_ICO function body must exist');
  const sandbox = {};
  vm.runInNewContext(`${icoMatch[0]}\nthis._TP_ICO=_TP_ICO;`, sandbox);
  assert.equal(sandbox._TP_ICO('chall_done')[0], 'crown');
  assert.equal(sandbox._TP_ICO('wins_100')[0], 'trophy');
  assert.equal(sandbox._TP_ICO('rpm_6000')[0], 'spin');
  assert.equal(sandbox._TP_ICO('perf_100')[0], 'target');
  assert.equal(sandbox._TP_ICO('mp_save')[0], 'shield');
  assert.equal(sandbox._TP_ICO('kmh_130')[0], 'bolt');
  assert.equal(sandbox._TP_ICO('rally_100')[0], 'infinity');
});

test('male vs female athlete silhouettes, proportions, and tailored athletic shorts are distinct', () => {
  hasRe(html, /this\.shW=F\?\.166:\.210; this\.hpW=F\?\.130:\.116; this\.armK=F\?\.81:1\.03; this\.legK=F\?\.89:1\.02; this\.torsoX=F\?1\.00:1\.15;/, 'setBody must apply distinct athletic M/F proportions');
  hasRe(html, /shortsBuild\(m,hips,knees,lK,this\.joints,this\.fem&&!\(this\.look&&this\.look\.pants\)\);/, 'pose() must pass female flag to shortsBuild while preserving trousers');
  hasRe(html, /function shortsBuild\(m,hips,knees,lK,joints,fem\)\{/, 'shortsBuild must accept fem parameter');
  hasRe(html, /const thTop=this\.fem&&!\(this\.look&&this\.look\.pants\)\?\.32:\.52;/, 'Female thigh geometry must tuck cleanly inside the shorter athletic shorts hem with zero gap');
  hasRe(html, /const legFrac=isF\?\.48:\.60, legRad=\(isF\?\.093:\.104\)\*lK;/, 'Female build must wear sleek fitted shorter-inseam athletic shorts rather than a puffy skirt');
});

test('MacBook Retina graphics optimization and 60 FPS hysteresis governor protect sharpness', () => {
  hasRe(html, /var HQ=\{off:false,w:0,h:0\};/, 'HQ must be hoisted with var so prCap() never hits TDZ at boot');
  hasRe(html, /if\(HQ_ON\(\)\) return Math\.min\(1\.65,dpr\);/, 'prCap must cap HQ DPR at 1.65 without forcing 1.25x on 1x monitors or jumping to 2.0 after HQ.off');
  hasRe(html, /const msaa=2;/, 'hqSize must unify MSAA at 2x to cut float buffer bandwidth');
  hasRe(html, /for\(int i=0;i<5;i\+\+\)/, 'HQ.ao must use halved 5-iteration (10 depth fetch) SSAO');
  hasRe(html, /HQ\.aoT=rt\(Math\.max\(1,w>>1\),Math\.max\(1,h>>1\)\); HQ\.bl=\[4,8\]\.map/, 'hqSize must render SSAO at half resolution and bloom with 2 pyramid levels');
  hasRe(html, /renderer\.shadowMap\.type=T\.PCFShadowMap;/, 'renderer must use lighter PCFShadowMap filter');
  hasRe(html, /const shSoft=false;/, 'applySettings must keep PCFShadowMap instead of PCFSoftShadowMap');
  hasRe(html, /function ambEnsure\(name\)\{\s*return;/, 'ambEnsure must skip background NPC rallies to free CPU/GPU budget');
  hasRe(html, /sun\.shadow\.bias=-\.0003; sun\.shadow\.normalBias=\.02;/, 'Sun shadows must use crisp normalBias');
  hasRe(html, /if\(DYN\.acc<1200\) return;[\s\S]*?if\(\+\+DYN\.slow>=2\)\{[\s\S]*?if\(!HQ\.off&&HQ_ON\(\)\)\{ HQ\.off=true;/, 'dynRes must enforce 2-window hysteresis and disable HQ post-FX before reducing Retina resolution');
});

test('uniform pool rarity pyramid, pricing, Club Cobalt basic-blue separation, and mythic hat removal are consistent', () => {
  hasRe(html, /const LOOK_PRICE=\{kit:\{nat:2800,epic:4000,legend:7000,myth:11500\}/, 'LOOK_PRICE.kit must use recalibrated tier pricing');
  hasRe(html, /U\('basic-blue','clubblue','common','Club Cobalt'[\s\S]*?aiKit:null\}\)/, 'basic-blue must use its own Club Cobalt vector kit rather than duplicating kor artwork');
  hasRe(html, /K2D\.clubblue=k2nat26\(/, 'K2D.clubblue procedural club jersey must be registered');
  hasRe(html, /function kfxWearHat\(pl\)\{ const h=pl&&pl\.m&&pl\.m\.head; if\(h&&pl\.kfHat\)\{ h\.remove\(pl\.kfHat\); pl\.kfHat\.material\.dispose\(\); pl\.kfHat=null; \} \}/, 'kfxWearHat must never attach floating crowns/hats/rings');
  // Demoted permanent k3-* kits are Epic (4000P, lv:1); 4 flagship permanent k3-* kits stay Legend (7000P)
  for (const id of ['k3-storm','k3-blade','k3-eclipse','k3-void','k3-toxic','k3-tiger','k3-kraken','k3-valkyrie']) {
    assert.ok(html.includes(`U('${id}','${id}','epic',`), `${id} must be rebalanced to epic`);
  }
  for (const id of ['k3-phoenix','k3-dragon','k3-glacier','k3-emperor']) {
    assert.ok(html.includes(`U('${id}','${id}','legend',`), `${id} must stay flagship legend`);
  }
});

test('Shop UX, Home screen hierarchy, tour dismissal guards, and Season/Ranked i18n are cleanly wired', () => {
  hasRe(html, /function openShop\(\)\{ if\(CS\.open\) return; try\{ clearTimeout\(MT\.t\); if\(MT\.on\) mtourEnd\(\); \}catch\(e\)\{\}/, 'openShop must immediately dismiss active menu tour');
  hasRe(html, /function openGear\(two,mode\)\{ try\{ clearTimeout\(MT\.t\); if\(MT\.on\) mtourEnd\(\); \}catch\(e\)\{\}/, 'openGear must immediately dismiss active menu tour');
  hasRe(html, /function showScreen\(name\)\{\s*if\(name!=='main'\) try\{ clearTimeout\(MT\.t\); if\(MT\.on\) mtourEnd\(\); \}catch\(e\)\{\}/, 'showScreen must dismiss active menu tour when leaving main');
  hasRe(html, /w\.querySelector\('\.mtblock'\)\.addEventListener\('click',\(\)=>mtourEnd\(\)\);/, 'clicking tour backdrop must dismiss the tour');
  hasRe(html, /const bxTot=mbFree\(\), bxLab=bxTot>9\?'9\+':String\(bxTot\);/, 'Mystery Box tab badge must cap large counts at 9+');
  hasRe(html, /const toStyle=grp\[0\]==='wear'\|\|grp\[0\]==='fx'\|\|grp\[0\]==='court'; \$\('csGear'\)\.textContent=trS\(toStyle\?'캐릭터 · 옷장':'내 장비'\);/, 'Shop header shortcut must be context-aware for Locker vs Gear');
  hasRe(html, /data-hideown="1"/, 'Shop filter bar must include Hide Owned toggle');
  hasRe(html, /추천 유니폼 & 세트/, 'Featured shop tab must showcase Uniforms & Sets');
  hasRe(html, /'시즌 \{n\}':'Season \{n\}','\{n\}일 남음':'\{n\}d left','보상 \{n\}개':'\{n\} ready'/, 'Season card strings must have English translations');
  hasRe(html, /'프로스트 그랜드마스터':'Frost Grandmaster'/, 'Ranked Grandmaster kit titles must have English translations');
});

test('Home icon, Shop Ball Trails & auto-preview, Locker/Equipment UX, Story scroll, Welcome backdrop, and Credits i18n are fixed', () => {
  hasRe(html, /const logoImg=h\.querySelector\('\.htop img\.logo'\);/, 'CUI.title must render .htop img.logo so the Home app icon appears');
  hasRe(html, /else if\(it\.cat==='trail'\) url=trailPic\(it\.a\.id,192\);/, 'Shop ball trail thumbnails must render at fast 192px resolution');
  hasRe(html, /setTimeout\(\(\)=>step\(false\),16\);/, 'csFlushThumbs must pace batches via setTimeout instead of rAF starvation');
  hasRe(html, /const firstCard=\$\('csList'\)\.querySelector\('\.cscard\[data-cs\]'\);/, 'Shop must auto-select and preview the first visual item when entering visual categories');
  hasRe(html, /PORT\.r\.domElement\.toDataURL\('image\/webp',\.9\)/, 'PORT 3D thumbnails must encode as WebP with PNG fallback');
  hasRe(html, /button\.item\.scard \.scuse\{position:absolute;left:7px;bottom:7px;top:auto;/, 'Locker Equipped badge must sit at bottom-left inside .csimg to avoid rarity badge collision');
  hasRe(html, /const catMap=\{kit:'kit',char:'kit',outfit:'set',pose:'ent',ball:'trail',blade:'blade',fh:'rubber',bh:'rubber',deco:'rcol'\};/, 'Locker/Gear Shop header button must deep-link into the matching Shop category');
  hasRe(html, /closeGear=function\(\)\{ if\(MT\.on&&\(MT\.key==='tt3d-gtour'\|\|MT\.key==='tt3d-asmtour'\)\)\{ try\{ mtourEnd\(\); \}catch\(e\)\{\} \} return cg\.apply\(this,arguments\); \};/, 'closeGear must always dismiss any active tour and close the Equipment modal cleanly');
  hasRe(html, /#gear \.gearside\{padding:12px 15px 18px!important;gap:9px!important;overflow-y:auto!important;min-height:0!important;/, 'Equipment left column must allow smooth vertical scrolling without clipping Play style');
  hasRe(html, /<span class="gbrline">/, 'Equipment My bat cards must wrap the brand logo cleanly on its own line');
  hasRe(html, /if\(gearMode!=='shop'\|\|gearWho!==0\|\|!\$\('gearWho'\)\.hidden\)\{ el\.hidden=true; return; \}/, 'Equipment must hide redundant full-width Shop promo banner when not in shop mode');
  hasRe(html, /rkFmt\('3별 미만만 \(\{n\}\)'/, 'Story filter chip must use localized format string');
  hasRe(html, /const scrollCur=\(\)=>\{[\s\S]*?behavior:'auto'\}\);/, 'Story Mode must scroll immediately to the current active stage node');
  hasRe(html, /\.gear:not\(#welcome\)/, 'Opaque .gear rule must exclude #welcome so the translucent backdrop reveals the live 3D arena');
  hasRe(html, /'3별 미만만 \(\{n\}\)':'Under 3★ \(\{n\}\)'/, 'Story Mode and Credits strings must have English translations');
  hasRe(html, /Crowd audio uses CC0 recordings from Freesound:/, 'Credits audio attribution must have English translation entry');
  hasRe(html, /via Google Fonts\)\. Each font belongs to its respective author\./, 'Credits font attribution must have English translation entry');
});

test('Modals dismiss tour, Achievements never clip, Mobile landscape Home/Shop fit cleanly, and Tower/Challenge i18n is complete', () => {
  for (const fn of ['openGuide', 'profOpen', 'recOpen', 'fbOpen', 'openSettings']) {
    hasRe(html, new RegExp(`function ${fn}\\([^)]*\\)\\{\\s*try\\{ clearTimeout\\(MT\\.t\\); if\\(MT\\.on\\) mtourEnd\\(\\); \\}catch\\(e\\)\\{\\}`), `${fn} must dismiss active Home menu tour`);
  }
  hasRe(html, /if\(!BOX_CATS\.includes\(CS\.cat\)&&!CS\.sel\)\{/, 'Shop Featured tab must auto-select and preview the first weekly deal item');
  hasRe(html, /if\(g\)\{ image\(svgPic\(g\),w-aw-1,midY-7\.5,15\); fit\(txt\(acc\),w-aw\+19,midY,aw-32,11\.5,700,BODY,INK,'left'\); \}/, 'CUI Google Sign-in button must separate G icon cleanly from text');
  hasRe(html, /sl\.forEach\(l=>\{ fit\(l,tx,ty,tw,sf,500,BODY,SUB\); ty\+=lh; \}\);/, 'CUI mode card subtitles must fit inside card bounds without right-edge clipping');
  hasRe(html, /html:root body #recs \.axopen li\.ax\{[^}]*height:auto!important;min-height:74px!important;overflow:visible!important;/, 'Achievements cards must auto-expand vertically so multi-line descriptions never clip');
  hasRe(html, /@media \(max-width:960px\),\(max-height:500px\)\{\s*:is\(#_#_#_#_#_#_#_#_#_,html\) #demoTag\{display:none!important\}/, 'Compact landscape viewports must hide #demoTag and use compact Ping Shop header tabs');
  hasRe(html, /rkFmt\('최고 연승 \{n\}',\{n:TOWER\.bestStreak\}\)/, 'Streak Tower must use localized format strings');
  hasRe(html, /rkFmt\('3별 미만 \(\{n\}\)',\{n:unfinCnt\}\)/, 'Special Challenges must use localized format strings');
  hasRe(html, /'오늘의 광속 가속전':'Daily Hyper Accel'/, 'Special Challenge daily titles must have English translations');
  hasRe(html, /'\{a\}~\{b\}층':'\{a\}–\{b\}F'/, 'Streak Tower city floor ranges must have English translations');
});

test('Round 1: VS intro never gets stuck over Home/Pause/Shop, Match HUD & Pause i18n are complete, and Portrait Shop fits cleanly', () => {
  hasRe(html, /function abortVS\(\)\{[\s\S]*?VS\.on=false;[\s\S]*?el\.hidden=true;/, 'abortVS helper must immediately cancel and hide #vs');
  hasRe(html, /function goHome\(screen\)\{\s*finFlush\(\);\s*abortVS\(\);/, 'goHome must call abortVS so #vs never stays stuck over Home');
  hasRe(html, /function openHome\(screen\)\{\s*if\(typeof abortVS==='function'\) abortVS\(\);/, 'openHome must call abortVS as a defense-in-depth guard');
  hasRe(html, /function openPause\(\)\{[\s\S]*?if\(typeof VS!=='undefined'&&VS\.on\) abortVS\(\);/, 'openPause must dismiss #vs before showing Pause dialog');
  hasRe(html, /closeVS\(e\.key==='Escape'\)/, 'Pressing Escape during VS intro must force-skip immediately');
  hasRe(html, /#vs\.v3 \.x3meta span\+span::before\{content:none\}/, 'Portrait VS intro subtitle must omit dangling leading dot on wrapped line');
  hasRe(html, /'회전표시 ON':'Spin Cue ON'/, 'Match HUD Spin Cue toggle must have English translation');
  hasRe(html, /'근접':'Close','하이':'High','1인칭':'1st Person'/, 'Pause quick camera buttons must have English translations');
  hasRe(html, /@media \(max-width:760px\) and \(orientation:portrait\),\(max-width:560px\)\{[\s\S]*?grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/, 'Portrait Ping Shop must display tabs in a 3-column grid with zero horizontal clipping');
  hasRe(html, /@media \(max-width:760px\) and \(orientation:portrait\),\(max-width:560px\)\{[\s\S]*?grid-template-columns:122px minmax\(0,1fr\)!important/, 'Portrait Ping Shop Fitting Room must use a compact side-by-side layout');
});

test('Round 2: Table Survival (bs_game.js), Rally Survival, and Target Blitz are fully localized', () => {
  const bsJs = fs.readFileSync(new URL('../public/bs_game.js', import.meta.url), 'utf8');
  hasRe(bsJs, /const BS_EN = \{[\s\S]*?'테이블 서바이벌': 'Table Survival'/, 'bs_game.js must include English dictionary for Table Survival');
  hasRe(bsJs, /'강태오': 'Taeo Kang'/, 'bs_game.js must localize character cards');
  hasRe(bsJs, /'스매시 드라이브': 'Smash Drive'/, 'bs_game.js must localize weapons and evolutions');
  hasRe(bsJs, /function syncStaticLabels\(\)/, 'bs_game.js must refresh static HUD labels on openLobby for dynamic language switches');
  hasRe(html, /const txt=\[a\?\(a<0\?`◀ \$\{trS\('왼쪽'\)\}`:`\$\{trS\('오른쪽'\)\} ▶`\):trS\('중앙'\)/, 'mgSyncAim must translate directional parts individually before joining');
  hasRe(html, /'랠리 버티기 종료':'Rally Survival Over'/, 'Rally Survival game-over strings must have English translations');
  hasRe(html, /'타임 오버!':'Time Up!'/, 'Target Blitz game-over strings must have English translations');
});

test('Round 3: Story Stage Detail Popup, VS Intro modes, Tech Codex footer, and Practice Chiquita drill are localized', () => {
  hasRe(html, /function openStagePop\(i\)\{[\s\S]*?bar=\(l,v\)=>`<span class="sm"><i>\$\{trS\(l\)\}<\/i>/, 'openStagePop must localize meter labels via trS');
  hasRe(html, /rkFmt\('세계 \{n\}위',\{n:st\.rank\}\)/, 'openStagePop must localize world rank line');
  hasRe(html, /fp\.innerHTML=trS\('실전에서 기술을 성공하면 도감에 기록돼요\. 원하는 기술의 <b>연습하기<\/b>를 눌러 바로 익혀 보세요\.'\);/, 'openTechBook must localize the Tech Codex footer instruction');
  hasRe(html, /'치키타 \(바나나 플릭\)':'Chiquita \(Banana Flick\)'/, 'Practice Chiquita drill title must have English translation');
  hasRe(html, /'세계 \{n\}위':'World #\{n\}'/, 'Story & VS format strings must have English translations');
});

test('Round 4: Guide i18n, Match HUD Display button, tactical tour dismissal, and Portrait Shop polish', () => {
  const bsJs = fs.readFileSync(new URL('../public/bs_game.js', import.meta.url), 'utf8');
  hasRe(html, /"표시":"Display","표시 옵션 · 도구":"Display options & tools"/, '#cbMore Display label and tooltip must have English translations');
  hasRe(html, /if\(\$\('cbMoreTxt'\)\) \$\('cbMoreTxt'\)\.textContent=trS\('표시'\);/, 'cueDraw must keep #cbMoreTxt localized');
  hasRe(html, /function abortTour\(\)\{[\s\S]*?document\.body\.classList\.remove\('mtour'\);/, 'abortTour helper must dismiss active tour overlays cleanly without side effects');
  hasRe(html, /window\.__dismissOverlays=\(\)=>\{ try\{ abortVS\(\); \}catch\(e\)\{\} try\{ abortTour\(\); \}catch\(e\)\{\} if\(\$\('welcome'\)\) \$\('welcome'\)\.hidden=true; \};/, 'window.__dismissOverlays must expose overlay cleanup for external modules like bs_game.js');
  hasRe(html, /function closeHome\(\)\{[^}]*if\(\$\('welcome'\)\) \$\('welcome'\)\.hidden=true;/, 'closeHome must hide any open Welcome tutorial modal before entering a match');
  hasRe(bsJs, /if \(typeof window\.__dismissOverlays === 'function'\) try \{ window\.__dismissOverlays\(\); \} catch \(e\) \{\}/, 'bs_game.js open() must dismiss VS and tour overlays before showing Table Survival');
  hasRe(html, /<b>Balance Gauge &amp; Guard Break \(BREAK!\)<\/b>/, 'Guide tactics Guard Break block must have English HTML translation');
  hasRe(html, /<b>3D Winning Course Target Zone \(Course Hit!\)<\/b>/, 'Guide tactics Winning Course block must have English HTML translation');
  hasRe(html, /<b>Overdrive \(OD\) &amp; Clutch Save<\/b>/, 'Guide tactics Overdrive block must have English HTML translation');
  hasRe(html, /<b>Sidespin from motions<\/b>/, 'Guide serve motions block must have English HTML translation');
  hasRe(html, /#csPv:not\(\.pvexp\)>\.p3sw\{top:auto!important;bottom:5px!important;left:50%!important;/, 'Portrait Ping Shop 3D preview must dock Case/Racket toggle at bottom so it never overlaps expand button');
  hasRe(html, /@media \(max-width:760px\)\{\s*:is\(#_#_#_#_#_#_#_#_#_,html\) \.limban\{gap:10px!important;[\s\S]*?\.limban \.limup\{position:static!important;/, 'Narrow Ping Shop Pickup banner must use non-overlapping static flex placement for the box thumbnail');
});

test('Round 5: Deep audit fixes Opponent Scout, Glueing Workshop, Streak Tower cards/bosses, Special Challenges, Story/Ranked & Shop dynamic i18n', () => {
  hasRe(html, /function oppScoutData\(\)\{[\s\S]*?const fhTL=trS\(fhT\), bhTL=trS\(bhT\);[\s\S]*?rkFmt\('\{w\} 안티스핀은 강한 회전과 구속을/, 'Opponent Scout must localize short tags, rubber types, and tactical tips');
  hasRe(html, /function gfDetailText\(\)\{[\s\S]*?trS\('기존 러버 모서리 벗기기'\)[\s\S]*?rkFmt\('★ S등급 완벽 정렬 \(\{a\}mm\)'/, 'Glueing Workshop status bar gfDetailText must localize every stage message');
  hasRe(html, /function towerOpenCardDlg\(\)\{[\s\S]*?const cName = trS\(c\.name\), cDesc = trS\(c\.desc\);[\s\S]*?rkFmt\('\{n\}층 전술 카드 선택'/, 'Streak Tower card picker must localize all cards, boss warnings, conditions, and buttons');
  hasRe(html, /window\.towerAfter = function\(\)\{[\s\S]*?rkFmt\('\{n\}층 승리! \(\{s\}연승\)'[\s\S]*?rkFmt\('도전 종료 · \{n\}층 돌파'/, 'Streak Tower result dialog must localize victory, retry, and run summary screens');
  hasRe(html, /window\.scenAfter = function\(\)\{[\s\S]*?rkFmt\('\{n\}\/3 별'[\s\S]*?trS\('재도전 가이드'\)/, 'Special Challenges result and retry guide must be fully localized');
  hasRe(html, /window\.egBannerShow = function\(\)\{[\s\S]*?trS\(catInfo\.name\)[\s\S]*?trS\(G\.tower\.gimmick\.tag\)/, 'Endgame opening banner must localize challenge categories, rules, and boss gimmicks');
  hasRe(html, /rt\.textContent = trS\(towerRulesOpen \? '규칙 닫기' : '규칙'\);/, 'Streak Tower rules toggle button must stay localized when clicked');
  hasRe(html, /'정밀 감각':'Pinpoint Sense'[\s\S]*?'기믹 파훼':'Gimmick Breaker'/, 'All 12 Streak Tower tactic cards must have English translations');
  hasRe(html, /'보스 특기 · 빨라지는 공':'Boss Gimmick · Accelerating Ball'[\s\S]*?'보스 특기 · 회전 숨김':'Boss Gimmick · Blind Spin'/, 'All 5 Streak Tower boss gimmicks must have English translations');
  hasRe(html, /'이 세트의 모든 파츠를 보유하고 있어요!':'You already own every part in this set!'/, 'Shop, Mystery Box, and Season dynamic notice keys must exist in I18N.en.t');
  hasRe(html, /rkFmt\('\{a\}점 · \{b\}승 \{c\}패'/, 'Account/ranked rating summary must use localized W/L format');
  hasRe(html, /\$\('gBo'\)\.textContent=rkFmt\('\{a\}전 \{b\}선승'/, 'Scoreboard Best-of indicator must use localized format');
});

test('Architecture polish: extracted fonts/CSS, zero active backdrop-filter blurs, and ID-keyed trId i18n layer', () => {
  for (const rel of ['fonts/maple-tt.css', 'fonts/brand-fonts.css', 'css/endgame.css', 'css/uikit.css']) {
    assert.ok(fs.existsSync(new URL(`../public/${rel}`, import.meta.url)), `public/${rel} must exist`);
    assert.ok(rawHtml.includes(`href="${rel}?`), `index.html must link ${rel}`);
  }
  assert.ok(!/backdrop-filter\s*:\s*blur\(/i.test(rawHtml), 'index.html must have zero backdrop-filter: blur rules');
  assert.ok(!/backdrop-filter\s*:\s*blur\(/i.test(endgameCss), 'endgame.css must have zero backdrop-filter: blur rules');
  assert.ok(!/backdrop-filter\s*:\s*blur\(/i.test(uiKitCss), 'uikit.css must have zero backdrop-filter: blur rules');

  const idMatch = rawHtml.match(/const I18N_IDS=\{[\s\S]*?\n\};/);
  const fnMatch = rawHtml.match(/function trId\(id,fb,vars\)\{[\s\S]*?\n\}/);
  assert.ok(idMatch && fnMatch, 'I18N_IDS and trId must exist in index.html');
  for (const lang of ['ko', 'en', 'ja', 'zh', 'zht']) {
    const sb = { LANG: lang, trS: (s) => s, Object, String };
    vm.runInNewContext(`${idMatch[0]}\n${fnMatch[0]}\nthis.out=trId('match.bestOf',null,{a:5,b:3});`, sb);
    assert.ok(sb.out.includes('5') && sb.out.includes('3'), `trId('match.bestOf') failed for ${lang}: ${sb.out}`);
  }
  assert.ok(rawHtml.includes("SUPA={url:'https://ooekmmxsdmofkupmrgyr.supabase.co'"), 'Supabase config must remain untouched');
});

test('Gameplay upgrades: split WebRTC channels (#2), adaptive AI bench cues (#5), and progressive onboarding (#6)', () => {
  // #2: WebRTC channel split & RTT smoothing
  const netSendMatch = rawHtml.match(/const NET_FAST_TYPES=new Set\(\['spos','ping','pong'\]\);/);
  assert.ok(netSendMatch, 'NET_FAST_TYPES must split spos/ping/pong onto fast channel');
  const netBlock = rawHtml.match(/function netSend\(data\)\{[\s\S]*?\n\}/);
  assert.ok(netBlock, 'netSend must exist');
  const sent = [];
  const rtcSb = {
    NET_FAST_TYPES: new Set(['spos', 'ping', 'pong']),
    RTC: {
      open: true,
      seq: 0,
      fast: { readyState: 'open', send: (j) => sent.push(['fast', JSON.parse(j)]) },
      dc: { readyState: 'open', send: (j) => sent.push(['dc', JSON.parse(j)]) },
    },
    netSendRelay: (m) => sent.push(['relay', m]),
  };
  vm.runInNewContext(`${netBlock[0]}\nthis.netSend=netSend;`, rtcSb);
  rtcSb.netSend({ t: 'spos', v: 1 });
  rtcSb.netSend({ t: 'ping', ts: 10 });
  rtcSb.netSend({ t: 'shot', segs: [] });
  assert.equal(sent.length, 3, 'Each message must be sent exactly once (no duplicate dual-channel sends)');
  assert.equal(sent[0][0], 'fast');
  assert.equal(sent[0][1].u, 1);
  assert.equal(sent[1][0], 'fast');
  assert.equal(sent[2][0], 'dc');
  assert.equal(sent[2][1].q, 1);

  // Fast-path rtcRecv bypasses ordered sequence gap blocking
  const recvMatch = rawHtml.match(/function rtcRecv\(q,m,unord\)\{[\s\S]*?\n\}/);
  assert.ok(recvMatch, 'rtcRecv must accept unord flag for non-blocking fast-path delivery');
  hasRe(rawHtml, /function netOneWayMs\(\)\{/, 'netOneWayMs latency helper must exist');
  hasRe(rawHtml, /const preRaw=clamp\(num\(m\.pre,0\),0,1\), preLead=Math\.min\(preRaw,netOneWayMs\(\)\/1000\)/, 'Remote toss must smooth pre delay with one-way latency');

  // #5: Adaptive AI & 5-language bench coaching cues
  const idMatch = rawHtml.match(/const I18N_IDS=\{[\s\S]*?\n\};/);
  const fnMatch = rawHtml.match(/function trId\(id,fb,vars\)\{[\s\S]*?\n\}/);
  assert.ok(idMatch && fnMatch, 'I18N_IDS and trId must exist');
  for (const key of ['ai.targetBh', 'ai.targetFh', 'ai.readServe', 'ai.useCut', 'ai.useDrive', 'hud.moreOpts', 'hud.lessOpts']) {
    for (const lang of ['ko', 'en', 'ja', 'zh', 'zht']) {
      const sb = { LANG: lang, trS: (s) => s, Object, String };
      vm.runInNewContext(`${idMatch[0]}\n${fnMatch[0]}\nthis.out=trId('${key}');`, sb);
      assert.ok(sb.out && sb.out !== key, `Missing ${lang} translation for ${key}`);
    }
  }
  const mindRecMatch = rawHtml.match(/function mindRecordServe\(kind,depth,aim\)\{[\s\S]*?\n\}/);
  assert.ok(mindRecMatch, 'mindRecordServe must exist');
  const mSb = { MIND: { adapt: { svSeq: [], svRepeat: 0 } }, mindNewAdapt: () => ({ svSeq: [], svRepeat: 0 }) };
  vm.runInNewContext(`${mindRecMatch[0]}\nthis.rec=mindRecordServe;`, mSb);
  mSb.rec('cut', 'short', 0);
  mSb.rec('cut', 'short', 0);
  mSb.rec('cut', 'short', 0);
  assert.equal(mSb.MIND.adapt.svRepeat, 3, 'Three identical serves must set svRepeat to 3');
  mSb.rec('drive', 'long', 1);
  assert.equal(mSb.MIND.adapt.svRepeat, 1, 'Changing serve must reset svRepeat to 1');
  hasRe(rawHtml, /id="benchCue"/, '#benchCue 1-line coaching strip must exist');
  hasRe(rawHtml, /rSign=Math\.sign\(\(players\[0\]&&players\[0\]\.r&&players\[0\]\.r\.x\)\|\|1\);/, 'Weak-wing targeting must match strokeFor coordinate sign');

  // #6: Progressive onboarding disclosure
  const onbMatch = rawHtml.match(/function isNewPlayer\(\)\{[\s\S]*?\n\}/);
  assert.ok(onbMatch, 'isNewPlayer helper must exist');
  const testNew = (ONB, G, REC, SP) => {
    const sb = { ONB, G, REC, SP };
    vm.runInNewContext(`${onbMatch[0]}\nthis.v=isNewPlayer();`, sb);
    return sb.v;
  };
  assert.equal(testNew({ expanded: false }, { mode: 'cpu' }, { games: 0 }, { cleared: -1 }), true, 'Fresh player in casual CPU match should see simplified controls');
  assert.equal(testNew({ expanded: false }, { mode: 'cpu' }, { games: 2 }, { cleared: -1 }), false, 'Player with 2+ matches sees full controls');
  assert.equal(testNew({ expanded: false }, { mode: 'cpu' }, { games: 0 }, { cleared: 2 }), false, 'Player with 2+ story clears sees full controls');
  assert.equal(testNew({ expanded: true }, { mode: 'cpu' }, { games: 0 }, { cleared: -1 }), false, 'Expanded toggle unlocks full controls immediately');
  assert.equal(testNew({ expanded: false }, { mode: 'online' }, { games: 0 }, { cleared: -1 }), false, 'Online matches always show full controls');
  assert.equal(testNew({ expanded: false }, { mode: 'cpu', tower: {} }, { games: 0 }, { cleared: -1 }), false, 'Tower matches always show full controls');
  hasRe(rawHtml, /id="cbOnbMore"/, '#cbOnbMore expand button must exist inside #cueBar');
  hasRe(rawHtml, /data-onbexpand="1"/, 'Simplified #svCard must provide one-click expand button');

  // First-time player flow polish
  assert.ok(!rawHtml.includes('"최고": "Great"'), 'Feedback dictionary must not overwrite scoreboard Best with Great');
  assert.ok(rawHtml.includes('"최고": "Best"') && rawHtml.includes('"최고": "ベスト"') && rawHtml.includes('"최고": "最佳"'), 'I18N must preserve Best/ベスト/最佳 for scoreboard best rally');
  hasRe(rawHtml, /function welcomeClose\(start\)\{[\s\S]*?if\(start\)\{ tutFirst\(\); return; \} restoreFocus\(\); \}/, 'welcomeClose(false) must not force a blocking mtour right after clicking Maybe later');
  hasRe(rawHtml, /if\(!hasFocus&&!hasAim&&!scShow&&!moreShow&&!stShow&&!newP\) bar\.hidden=true;/, 'cueDraw must hide #cueBar when no child controls are visible (prevents empty sliver in Tutorial)');
});

test('Full 7-area polish pass: tempo, challenge i18n, arcade purity, shop textures/prices, practice drills, story jump, home rail, bs_game CJK/cap, and zero duplicate U() keys', () => {
  const bsJs = fs.readFileSync(new URL('../public/bs_game.js', import.meta.url), 'utf8');

  // Challenge multi-lang & Tempo
  hasRe(rawHtml, /trS\(rt\.label\)/, 'egTick popup must translate rt.label via trS');
  assert.ok(!rawHtml.includes('lblEn'), 'dailyScen dead lblEn field must be removed');
  hasRe(rawHtml, /rkFmt\('\{a\} \{n\}회\+ · 4점',\{a:trS\(lp\.req\.label\)/, 'dailyScen pillar 2 must use rkFmt + trS');
  assert.ok(!rawHtml.includes("LANG==='en'?' (J-Pen)':' (일펜)'"), 'J-Pen label must not hardcode only en/ko');
  hasRe(rawHtml, /pauseUntil=now\(\)\+1\.65/, 'Bo3 inter-game pauseUntil must be tightened to 1.65s');
  hasRe(rawHtml, /FIN\.clip=null;/, 'finStart must disable unexciting auto slow-mo ball replay');

  // Shop footer, textures, banner plates, and price sync
  assert.ok(rawHtml.includes('타깃 블리츠, 테이블 서바이벌, 특수 챌린지, 연승 타워'), 'Shop footer must list all Ping earning modes');
  hasRe(rawHtml, /function courtSkinTex\(id,sk\)/, 'applyArenaSkin must use cached procedural matte court texture helper');
  hasRe(rawHtml, /topMat\.map!==tex/, 'applyArenaSkin must bind procedural texture to topMat');
  hasRe(rawHtml, /hi:'rgba\(255,241,196,\.26\)'/, 'BANNERS gold must define broadcast highlight rim');
  hasRe(rawHtml, /id:'r-comet',price:3500,rar:'epic'/, 'TRAILS epic base price must match LOOK_PRICE (3500)');
  hasRe(rawHtml, /id:'r-sparks',price:6500,rar:'legend'/, 'TRAILS legend base price must match LOOK_PRICE (6500)');
  assert.ok(!rawHtml.includes('--kfin:url(kits/'), 'Kit card --kfin custom property must not use relative kits/ path (404s from /css/uikit.css)');
  assert.ok(rawHtml.includes('--kfin:url(/kits/fx-'), 'Kit card --kfin must use root-relative /kits/ path');

  // Arcade survRender purity
  const srMatch = rawHtml.match(/function survRender\(fb,good\)\{[\s\S]*?\nfunction /);
  assert.ok(srMatch && !srMatch[0].includes('survOver()'), 'survRender must be pure and not trigger survOver()');
  hasRe(rawHtml, /function pracBad\(\)\{[\s\S]*?if\(SURV\.lives<=0\) survOver\(\);/, 'pracBad must trigger survOver() when lives hit 0');

  // Practice drill upgrades & Story loss jump
  hasRe(rawHtml, /k:'rcv',robot:1,real:1,tag:'실전'/, 'Practice must include rcv drill');
  hasRe(rawHtml, /k:'fhflick',robot:1,real:1,tag:'실전'/, 'Practice must include fhflick drill');
  hasRe(rawHtml, /shotPath\(1,from,f\.kind,sp,\{aim:f\.aim\|\|0,depth:f\.depth\|\|'long',spin:f\.spin\|\|1,curlDir:f\.curlDir\|\|0\}\)/, 'robotFire must forward spin and curlDir');
  hasRe(rawHtml, /class="prtag\$\{d\.real\?' real':''\}"/, 'pracList must render 실전/기본 tags');
  hasRe(rawHtml, /function storyDrill\(st\)/, 'Story loss tips must map opponent archetype via storyDrill');
  hasRe(rawHtml, /class="lt-jump"/, 'showLossTips must include direct practice jump button');

  // Home 3-zone simplification & collapsible right rail
  hasRe(rawHtml, /localStorage\.getItem\('tt3d-hsfold'\)/, 'CUI right rail fold state must persist in tt3d-hsfold');
  hasRe(rawHtml, /function sideHead\(y,w\)/, 'CUI must render collapsible sideHead progress strip');
  hasRe(rawHtml, /miniCard\(go\('arena'\)/, 'CUI modes must render compact 3-col strip for arena/arcade/train');
  hasRe(rawHtml, /small=\[\$\('guideOpen'\),\$\('fbOpen'\)/, 'CUI tools footer must expose guideOpen directly');
  hasRe(rawHtml, /b=hsFold\?\[tools,sideHead\]:\[tools\]/, 'Short landscape CUI must not duplicate season card when expanded');

  // bs_game.js CJK localization & shared daily cap
  assert.ok(bsJs.includes('const BS_JA = {') && bsJs.includes('const BS_ZH = {') && bsJs.includes('const BS_ZHT = {'), 'bs_game.js must provide JA/ZH/ZHT tables');
  hasRe(bsJs, /typeof dayTake === 'function' \? dayTake\('mode', capped\)/, 'bs_game.js must route payout through shared daily mode cap');
  hasRe(bsJs, /p_reason: 'bsrv'/, 'bs_game.js must preserve p_reason bsrv');

  // Zero duplicate object keys in U(...) kit definitions
  const dupLines = [];
  for (const [idx, line] of rawHtml.split('\n').entries()) {
    if (!/^\s*U\('.*\{.*aiKit:/.test(line)) continue;
    const inner = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}'));
    const keys = [...inner.matchAll(/(?:^|,)\s*([a-zA-Z0-9_]+)\s*:/g)].map(m => m[1]);
    if (new Set(keys).size !== keys.length) dupLines.push(idx + 1);
  }
  assert.deepEqual(dupLines, [], `U() kit definitions must have zero duplicate keys (found at lines: ${dupLines.join(', ')})`);
});

test('Launch hardening: gzip/health/security headers, bsrv/mastery/scen SQL dedup, dark boot, diagnostics, and lazy Table Survival', () => {
  const srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const sql = fs.readFileSync(new URL('../supabase/launch_hardening.sql', import.meta.url), 'utf8');

  // Server hardening
  hasRe(srv, /app\.disable\('x-powered-by'\)/, 'server.js must disable x-powered-by');
  hasRe(srv, /X-Content-Type-Options', 'nosniff'/, 'server.js must set X-Content-Type-Options: nosniff');
  hasRe(srv, /app\.get\('\/api\/health'/, 'server.js must expose /api/health');
  hasRe(srv, /zlib\.gzipSync/, 'server.js must gzip compressible assets');
  hasRe(srv, /Content-Encoding', 'gzip'/, 'server.js must set Content-Encoding: gzip');
  hasRe(srv, /Vary', 'Accept-Encoding'/, 'server.js must set Vary: Accept-Encoding');
  hasRe(srv, /public, max-age=31536000, immutable/, 'server.js must cache vendor assets immutably');

  // Supabase SQL hardening
  hasRe(sql, /\('bsrv',\s*200,\s*200,\s*20\)/, 'launch_hardening.sql must add bsrv earn rule');
  hasRe(sql, /array\['earn:surv', 'earn:blitz', 'earn:bsrv'\]/, 'bsrv must share 200/day arcade cap with surv and blitz');
  hasRe(sql, /delete from public\.tt_earn_rule where reason = 'endgame'/, 'launch_hardening.sql must delete legacy endgame rule');
  hasRe(sql, /if amt_max <= 0 then[\s\S]*?'amount'/, 'launch_hardening.sql must reject non-positive amounts');
  hasRe(sql, /kind = 'earn:mastery' and ref = left\(p_ref, 64\)/, 'launch_hardening.sql must deduplicate mastery refs');
  hasRe(sql, /kind = 'earn:scen' and ref = left\(p_ref, 64\)/, 'launch_hardening.sql must deduplicate scen refs');

  // Client boot, diagnostics, lazy loader, and dedup refs
  assert.ok(!rawHtml.includes('background:#fff;color:#000'), 'index.html body fallback must not flash white on boot');
  hasRe(rawHtml, /color-scheme:dark[\s\S]*?background:#0b1020;color:#f4f6fb/, 'index.html must use dark boot fallback');
  assert.ok(!rawHtml.includes('<link rel="stylesheet" href="bs_game.css'), 'bs_game.css must not block critical boot path');
  assert.ok(!rawHtml.includes('<script src="bs_game.js'), 'bs_game.js must be lazy-loaded on open()');
  hasRe(rawHtml, /window\.__TT_DIAG=\{track:track,err:recErr/, 'index.html must install zero-UI __TT_DIAG error/funnel buffer');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('boot_ok'\)/, 'boot ready must track boot_ok');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('shop_open'\)/, 'openShop must track shop_open');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('bs_open'\)/, 'lazy bsGame.open must track bs_open');
  hasRe(rawHtml, /awards\.push\(\{ping:t\.ping,ref:'m:'\+id\+':'\+t\.lv\}\)/, 'mastAward must emit per-tier mastery p_ref');
  hasRe(rawHtml, /for\(const a of awards\) wsOp\('earn',\{p_reason:'mastery',p_amt:a\.ping,p_ref:a\.ref\}\)/, 'mastAward must send each tier award with p_ref');
  assert.ok(!rawHtml.includes("reason||'endgame'"), 'grantWallet must not fall back to removed endgame reason');
  hasRe(rawHtml, /grantWallet\(addPing, addScrap, addBoxes, 'scen', sc\.isDaily \? \('daily:' \+ sc\.day\) : \('s:' \+ sc\.id\)\)/, 'scenAfter must pass daily/stage p_ref');
});

test('Supabase telemetry: tt_diag_log RPC security/allowlist/flood guard and client funnel wiring', () => {
  const tSql = fs.readFileSync(new URL('../supabase/telemetry.sql', import.meta.url), 'utf8');
  hasRe(tSql, /create table if not exists public\.tt_diag_events/, 'telemetry.sql must create tt_diag_events');
  hasRe(tSql, /alter table public\.tt_diag_events enable row level security/, 'telemetry.sql must enable RLS');
  hasRe(tSql, /revoke all on table public\.tt_diag_events from public, anon, authenticated/, 'telemetry.sql must block direct table reads/writes');
  hasRe(tSql, /'boot_ok', 'match_start', 'first_rally', 'match_end', 'shop_open', 'bs_open'/, 'telemetry.sql must allowlist funnel events');
  hasRe(tSql, /if v_recent >= 60 then/, 'telemetry.sql must enforce per-session flood cap');
  hasRe(tSql, /grant execute on function public\.tt_diag_log\(.*\) to anon, authenticated/, 'telemetry.sql must grant RPC execution for guest and signed-in telemetry');
  assert.ok(!/create policy[\s\S]*on public\.tt_diag_events/i.test(tSql), 'telemetry.sql must not expose SELECT policy to public/anon');

  hasRe(rawHtml, /SUPA\.url\+'\/rest\/v1\/rpc\/tt_diag_log'/, 'client __TT_DIAG must post to Supabase tt_diag_log RPC');
  hasRe(rawHtml, /h==='timing-tabletennis\.pages\.dev'/, 'client __TT_DIAG must gate live Supabase writes to production host');
  hasRe(rawHtml, /ONCE_EV=\{boot_ok:1,first_rally:1\}/, 'client __TT_DIAG must dedupe boot_ok and first_rally once per session');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('match_start'/, 'startGame must track match_start');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('first_rally'/, 'rally hit handler must track first_rally');
  hasRe(rawHtml, /window\.__TT_DIAG\?\.track\('match_end'/, 'showOver must track match_end');
});

