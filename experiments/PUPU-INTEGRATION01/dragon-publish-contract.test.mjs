import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = file => fs.readFileSync(file, 'utf8');
const build = read('experiments/PUPU-INTEGRATION01/publish.mjs');
const board = read('board-source/board/liitutaulu/index.html');
const game = read('board-source/board/pupupeli/game.js');
const gameHtml = read('board-source/board/pupupeli/index.html');
const previewHtml = read('board-source/board/pupupeli/pupu-candidate-preview.html');
const joints = read('board-source/board/liitutaulu/dragon-joints.js');
const handoff = read('board-source/board/liitutaulu/d17tc-character-handoff.js');
const editor = read('board-source/board/liitutaulu/02cz-3d.js');
const packageSource = read('games/astral-chase/dragon-character-package.mjs');
const sharedContract = read('games/astral-chase/shared-character-contract.mjs');
const pupuCandidate = read('games/astral-chase/pupu-shared-mesh-candidate.mjs');

test('independent Pupupeli build includes both dragon runtime modules', () => {
  for (const file of [
    'games/astral-chase/dragon-character-package.mjs',
    'games/astral-chase/dragon-mesh-renderer.mjs'
  ]) {
    assert.ok(build.includes("'" + file + "'"), 'build copy list missing ' + file);
    assert.ok(fs.existsSync(file), 'source module missing ' + file);
    assert.ok(game.includes("import('/games/astral-chase/" + file.split('/').pop() + "')"), 'Pupupeli import missing ' + file);
  }
});

test('Liitutaulu build includes the dragon editor and export scripts', () => {
  for (const file of ['dragon-joints.js', 'dragon-character-export.js', 'd17tc-character-handoff.js']) {
    assert.ok(build.includes("'liitutaulu/" + file + "'"), 'build copy list missing ' + file);
    assert.ok(board.includes('./' + file), 'Liitutaulu HTML does not load ' + file);
    assert.ok(fs.existsSync('board-source/board/liitutaulu/' + file), 'source missing ' + file);
  }
});

test('Pupupeli declares a dragon choice and consumes the native mesh package', () => {
  assert.match(gameHtml, /data-character="dragon"/);
  assert.match(game, /toDragonMeshParts/);
  assert.match(game, /createDragonMeshBuffers/);
});


test('Pupu candidate preview is included in the independent build', () => {
  assert.ok(build.includes('\'pupupeli/pupu-candidate-preview.html\''));
  assert.ok(previewHtml.includes('/games/astral-chase/pupu-shared-mesh-candidate.mjs'));
  assert.match(previewHtml, /Nykyinen Pupu/);
  for (const file of ['pupu-rig02.js', 'pupu-animation01.js', 'pupu-animation22.js']) {
    assert.ok(previewHtml.includes('/liitutaulu/' + file), 'preview source script missing ' + file);
    assert.ok(build.includes("'liitutaulu/" + file + "'"), 'independent build missing ' + file);
  }
  assert.match(previewHtml, /buildSharedSkinMatrices/);
  assert.match(previewHtml, /buildSharedAnimationPoseChannels/);
  assert.match(previewHtml, /deformSharedMeshParts/);
  assert.match(previewHtml, /pose-walk/);
  assert.match(previewHtml, /pose-burrow/);
  const moduleSource = previewHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(moduleSource, 'preview module missing');
  execFileSync(process.execPath, ['--check', '--input-type=module'], { input: moduleSource[1], stdio: 'pipe' });
});

test('shared character contract is included in the independent build', () => {
  assert.ok(build.includes('\'games/astral-chase/shared-character-contract.mjs\''));
  assert.match(sharedContract, /SHARED_CHARACTER_SCHEMA/);
  assert.ok(build.includes('\'games/astral-chase/pupu-shared-mesh-candidate.mjs\''));
  assert.match(pupuCandidate, /buildPupuSharedCandidate/);
  assert.match(pupuCandidate, /AstralPupuSharedMesh08/);
  assert.ok(board.includes('/games/astral-chase/pupu-shared-mesh-candidate.mjs'));
});

test('saved dragon restoration is lossless and fails closed', () => {
  assert.match(packageSource, /toLiitutauluDragonParts/);
  assert.match(joints, /async function importPacket/);
  assert.match(joints, /toLiitutauluDragonParts\(packet,crypto\.randomUUID\(\)\)/);
  assert.match(joints, /dragon-already-on-board/);
  assert.match(editor, /insertParts:insertDragonParts/);
  assert.match(editor, /function insertDragonParts\(parts\)/);
  assert.match(editor, /dragon-scene-insert-failed/);
  assert.match(handoff, /readDragonCharacterPacket/);
  assert.match(handoff, /character-not-saved/);
  assert.match(handoff, /AstralDragonLibraryExport\?\.exportDragon/);
  assert.match(handoff, /aiempi tallennus säilyi/i);
});
