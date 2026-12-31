#!/usr/bin/env node
/**
 * Extracts real game data (physics constants, blades, rubbers, balls, trails,
 * CPU style presets, practice/arcade drills, story stages, world tour,
 * special challenges, and tower gimmicks) directly from public/index.html
 * into unity-export/Data/game_data_export.json for Unity import.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = process.cwd();
const htmlPath = path.join(rootDir, 'public', 'index.html');
const outDir = path.join(rootDir, 'unity-export', 'Data');
const outPath = path.join(outDir, 'game_data_export.json');

const html = fs.readFileSync(htmlPath, 'utf8');

function extractBlock(marker, openChar, closeChar) {
  const startIdx = html.indexOf(marker);
  if (startIdx < 0) return null;
  const openIdx = html.indexOf(openChar, startIdx + marker.length - 1);
  if (openIdx < 0) return null;

  let depth = 0;
  let inStr = null;
  let escaped = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openIdx; i < html.length; i++) {
    const c = html[i];
    const next = html[i + 1];

    if (inLineComment) {
      if (c === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (c === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (c === '\\') {
        escaped = true;
      } else if (c === inStr) {
        inStr = null;
      }
      continue;
    }

    if (c === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (c === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      inStr = c;
      continue;
    }
    if (c === openChar) depth++;
    else if (c === closeChar) {
      depth--;
      if (depth === 0) {
        return html.slice(openIdx, i + 1);
      }
    }
  }
  return null;
}

function evalLiteral(src, sandbox = {}) {
  if (!src) return null;
  return vm.runInNewContext(`(${src})`, sandbox, { timeout: 1000 });
}

// 1. Physics & timing constants
const physics = {
  tableLengthM: 2.74,
  tableWidthM: 1.525,
  tableHeightM: 0.76,
  netHeightM: 0.1525,
  netTopY: 0.76 + 0.1525,
  ballRadiusM: 0.02,
  gravityMps2: 9.81,
  misreadPerfectScale: 0.45,
  windowPerfectMultiplier: 1.68,
  windowOkMultiplier: 2.05,
  paceScale: 0.78,
  gameSpeedScale: 1.18,
  cpuForwardSwingSec: 0.12,
  serveForwardSwingSec: 0.17,
  tossDurationSec: 0.54,
  tossHeightM: 0.32,
  timingWindowsSec: evalLiteral(extractBlock('const WIN={', '{', '}')) || {},
};

// 2. Blades
const rawBlades = evalLiteral(extractBlock('const BLADES=[', '[', ']')) || [];
const blades = rawBlades.map((b, idx) => ({
  id: `blade_${idx}_${String(b[0]).toLowerCase()}_${String(b[1]).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
  brand: b[0],
  name: b[1],
  material: b[2],
  speed: Number(b[3]),
  control: Number(b[4]),
  rarity: b[5],
  note: b[6] || '',
  shape: b[7]?.shape || 'standard',
  extra: b[7] || {},
}));

// 3. Rubbers
const rawRubbers = evalLiteral(extractBlock('const RUBBERS=[', '[', ']')) || [];
const rubbers = rawRubbers.map((r, idx) => ({
  id: `rubber_${idx}_${String(r[0]).toLowerCase()}_${String(r[1]).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
  brand: r[0],
  name: r[1],
  type: r[2],
  speed: Number(r[3]),
  spin: Number(r[4]),
  control: Number(r[5]),
  rarity: r[6],
  note: r[7] || '',
  isOx: Boolean(r[8]?.ox),
  extra: r[8] || {},
}));

// 4. Balls & Trails (capture initial literal + all subsequent .push(...) literals)
function extractWithPushes(varName) {
  const baseSrc = extractBlock(`const ${varName}=[`, '[', ']');
  const items = baseSrc ? evalLiteral(baseSrc) : [];
  const pushMarker = `${varName}.push(`;
  let cursor = html.indexOf(pushMarker);
  while (cursor >= 0) {
    const openIdx = html.indexOf('(', cursor);
    let depth = 0, inStr = null, esc = false;
    let endIdx = -1;
    for (let i = openIdx; i < html.length; i++) {
      const c = html[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === inStr) inStr = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
      if (c === '(') depth++;
      else if (c === ')') {
        depth--;
        if (depth === 0) { endIdx = i; break; }
      }
    }
    if (endIdx > openIdx) {
      const argsSrc = html.slice(openIdx + 1, endIdx).trim();
      if (argsSrc && !argsSrc.includes('ssItems(')) {
        try {
          const pushed = evalLiteral(`[${argsSrc}]`);
          if (Array.isArray(pushed)) items.push(...pushed);
        } catch {
          // Ignore dynamic runtime pushes referencing closures
        }
      }
      cursor = html.indexOf(pushMarker, endIdx + 1);
    } else {
      break;
    }
  }
  return JSON.parse(JSON.stringify(items));
}

const balls = extractWithPushes('BALLS');
const trails = extractWithPushes('TRAILS');

// 5. CPU Playstyle Presets
const cpuPresets = evalLiteral(extractBlock('const CPU_STYLE_PRESETS={', '{', '}')) || {};

// 6. Practice & Arcade Drills
const rawDrills = evalLiteral(extractBlock('const PRAC_DRILLS=[', '[', ']')) || [];
const drills = rawDrills.map((d) => JSON.parse(JSON.stringify(d)));

// Also include arcade modes pushed later (surv, blitz, sniper)
const arcadeModes = [
  { id: 'surv', name: '랠리 버티기', category: 'arcade', description: '연속 랠리 생존 기록 도전' },
  { id: 'bsurv', name: '테이블 서바이벌', category: 'arcade', description: '끝없이 날아오는 공을 쳐내는 아케이드 생존전' },
  { id: 'blitz', name: '타깃 블리츠', category: 'arcade', description: '30초 제한 시간 내 표적 연속 타격' },
  { id: 'sniper', name: '서브 스나이퍼', category: 'arcade', description: '정밀 표적 서브 10구 챌린지' },
];

// 7. World Tour, Challenges, Tower Boss Gimmicks
const tours = evalLiteral(extractBlock('const TOURS=[', '[', ']')) || [];
const tourCities = evalLiteral(extractBlock('const TOUR_CITY=[', '[', ']')) || [];
const challengeCategories = evalLiteral(extractBlock('const SCEN_CATS = [', '[', ']')) || [];
const rawChallenges = evalLiteral(extractBlock('const SCEN_LIST = [', '[', ']')) || [];
const challenges = JSON.parse(JSON.stringify(rawChallenges));
const towerBossGimmicks = evalLiteral(extractBlock('const TOWER_BOSS_GIMMICKS = {', '{', '}')) || {};

// 8. Story Stages (stub amateur/lv helpers to preserve exact stage metadata & AI params)
let storyStages = [];
const storySrc = extractBlock('const STORY=[', '[', ']');
if (storySrc) {
  try {
    const parsed = evalLiteral(storySrc, {
      CPU_STYLE_PRESETS: cpuPresets,
      amateur: (o) => ({ tier: 'amateur', ...o }),
      lv: (level, o = {}) => ({ level, ...o }),
      pro: (o) => ({ tier: 'pro', ...o }),
    });
    storyStages = JSON.parse(JSON.stringify(parsed));
  } catch {
    storyStages = [];
  }
}

const payload = {
  schemaVersion: '1.0.0',
  exportedAt: new Date().toISOString(),
  source: 'public/index.html',
  physics,
  counts: {
    blades: blades.length,
    rubbers: rubbers.length,
    balls: balls.length,
    trails: trails.length,
    cpuPresets: Object.keys(cpuPresets).length,
    drills: drills.length,
    arcadeModes: arcadeModes.length,
    tours: tours.length,
    tourCities: tourCities.length,
    challenges: challenges.length,
    towerBossGimmicks: Object.keys(towerBossGimmicks).length,
    storyStages: storyStages.length,
  },
  equipment: {
    blades,
    rubbers,
    balls,
    trails,
  },
  ai: {
    cpuPresets,
  },
  modes: {
    drills,
    arcadeModes,
    tours,
    tourCities,
    challengeCategories,
    challenges,
    towerBossGimmicks,
    storyStages,
  },
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
console.log('Exported Unity game data to', outPath);
console.log('Summary:', JSON.stringify(payload.counts));
