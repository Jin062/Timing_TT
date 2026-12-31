import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const exportDir = path.join(process.cwd(), 'unity-export');
const jsonPath = path.join(exportDir, 'Data', 'game_data_export.json');

test('Unity export blueprint and all 5 C# core scripts exist and are non-empty', () => {
  const expectedFiles = [
    'README_UNITY_AAA_ARCHITECTURE.md',
    'extract_data.mjs',
    'Data/game_data_export.json',
    'Scripts/TableTennisPhysics.cs',
    'Scripts/TimingShotController.cs',
    'Scripts/EquipmentStats.cs',
    'Scripts/OpponentAIController.cs',
    'Scripts/MatchRuleEngine.cs',
  ];
  for (const rel of expectedFiles) {
    const full = path.join(exportDir, rel);
    assert.ok(fs.existsSync(full), `Missing expected Unity export file: ${rel}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 500, `File too small or empty: ${rel} (${stat.size} bytes)`);
  }
});

test('game_data_export.json contains valid real game data extracted from public/index.html', () => {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

  assert.equal(data.physics.tableLengthM, 2.74);
  assert.equal(data.physics.tableWidthM, 1.525);
  assert.equal(data.physics.tableHeightM, 0.76);
  assert.equal(data.physics.ballRadiusM, 0.02);
  assert.equal(data.physics.misreadPerfectScale, 0.45);

  assert.ok(data.equipment.blades.length >= 15, `Expected >=15 blades, got ${data.equipment.blades.length}`);
  assert.ok(data.equipment.rubbers.length >= 15, `Expected >=15 rubbers, got ${data.equipment.rubbers.length}`);
  assert.ok(data.equipment.balls.length >= 10, `Expected >=10 balls, got ${data.equipment.balls.length}`);
  assert.ok(data.equipment.trails.length >= 10, `Expected >=10 trails, got ${data.equipment.trails.length}`);

  const presetKeys = Object.keys(data.ai.cpuPresets);
  for (const k of ['looper', 'chopper', 'pips', 'tricky', 'jpen', 'server']) {
    assert.ok(presetKeys.includes(k), `Missing AI preset: ${k}`);
  }

  assert.ok(data.modes.arcadeModes.length === 4, 'Expected 4 arcade modes');
  assert.ok(data.modes.tours.length >= 1, 'Expected world tour definitions');
  assert.ok(data.modes.challenges.length >= 5, 'Expected special challenge scenarios');
});
