import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
const objectCatalog = read('games/astral-chase/shared-object-catalog.mjs');
const objectRegistry = read('games/astral-chase/shared-object-registry.mjs');
const pupuCandidate = read('games/astral-chase/pupu-shared-mesh-candidate.mjs');
const pupuRuntime = read('games/astral-chase/pupu-shared-mesh-runtime.mjs');
const rabbitEditor = read('board-source/board/liitutaulu/d16zr-rabbit-character.js');
const foxSharedAdapter = read('games/astral-chase/fox-shared-character-adapter.mjs');
const foxAnimation = read('games/astral-chase/fox-procedural-animation.mjs');
const sharedAnimationRuntime = read('games/astral-chase/shared-character-animation-runtime.mjs');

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

test('animated Pupu preview dependencies form a clean independent output', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'astral-pupu-preview-'));
  const boardFiles = [
    'liitutaulu/pupu-skeleton01.js',
    'liitutaulu/pupu-rig02.js',
    'liitutaulu/pupu-animation01.js',
    'liitutaulu/pupu-animation22.js',
    'liitutaulu/pupu-body03.js',
    'liitutaulu/pupu-texture07.js',
    'liitutaulu/pupu-material04.js',
    'pupupeli/pupu-candidate-preview.html'
  ];
  const sharedFiles = [
    'games/astral-chase/pupu-shared-mesh-candidate.mjs',
    'games/astral-chase/shared-character-contract.mjs',
    'games/astral-chase/shared-object-catalog.mjs',
    'games/astral-chase/pupu-shared-mesh-runtime.mjs'
  ];
  const copy = (from, relative) => {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(from, target);
    assert.ok(fs.statSync(target).size > 100, 'empty built asset: ' + relative);
  };
  try {
    for (const relative of boardFiles) copy(path.join('board-source/board', relative), relative);
    for (const relative of sharedFiles) copy(relative, relative);
    const builtPreview = read(path.join(root, 'pupupeli/pupu-candidate-preview.html'));
    for (const match of builtPreview.matchAll(/src="(\/liitutaulu\/[^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(root, match[1].slice(1))), 'built preview script missing: ' + match[1]);
    }
    for (const match of builtPreview.matchAll(/from\s+["'](\/games\/[^"']+)["']/g)) {
      assert.ok(fs.existsSync(path.join(root, match[1].slice(1))), 'built preview module missing: ' + match[1]);
    }
    const candidate = read(path.join(root, 'games/astral-chase/pupu-shared-mesh-candidate.mjs'));
    assert.match(candidate, /from "\.\/shared-character-contract\.mjs"/);
    assert.ok(fs.existsSync(path.join(root, 'games/astral-chase/shared-character-contract.mjs')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('shared character contract is included in the independent build', () => {
  assert.ok(build.includes('\'games/astral-chase/shared-character-contract.mjs\''));
  assert.match(sharedContract, /SHARED_CHARACTER_SCHEMA/);
  assert.ok(build.includes('\'games/astral-chase/shared-object-catalog.mjs\''));
  assert.match(objectCatalog, /ASTRAL_OBJECT_SCHEMA/);
  assert.match(objectCatalog, /validateAstralObjectDescriptor/);
  assert.ok(build.includes('\'games/astral-chase/pupu-shared-mesh-candidate.mjs\''));
  assert.match(pupuCandidate, /buildPupuSharedCandidate/);
  assert.match(pupuCandidate, /AstralPupuSharedMesh08/);
  assert.ok(board.includes('/games/astral-chase/pupu-shared-mesh-candidate.mjs'));
});

test('Liitutaulu publishes a validated shared Pupu mesh and Pupupeli consumes it live',()=>{
  for(const token of ['writePupuRuntimePacket','toGameCharacterParts','buildPupuBodyFromLibraryParts','Päivitä pelin yhteinen 3D-malli','Avaa mesh-vertailu','restoreSharedMesh','Palauta edellinen pelimalli','registerPupuGalleryCandidate','Rekisteröi galleriaan ehdokkaana']){
    assert.ok(rabbitEditor.includes(token),'Liitutaulu shared mesh control missing '+token);
  }
  for(const token of ['readPupuRuntimePacket','uploadPupuRuntimeMeshes','updatePupuRuntimeMeshes','buildPupuBodyFromLibraryParts','buildPupuTextureMaterialsFromLibraryParts','PUPU-ANIM-01','PUPU-ANIM-22','PUPU_RUNTIME_PACKET_KEY']){
    assert.ok(game.includes(token),'Pupupeli live mesh runtime missing '+token);
  }
  for(const token of ['writePupuRuntimePacket','readPupuRuntimePacket','PUPU_RUNTIME_BACKUP_KEY','restorePupuRuntimePacket','pupu-runtime-packet-readback-failed']){
    assert.ok(pupuRuntime.includes(token),'Shared packet handoff missing '+token);
  }
  assert.ok(build.includes("'games/astral-chase/pupu-shared-mesh-runtime.mjs'"));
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


test('shared object registry is included in independent build and preserves Pupu activation boundary', () => {
  assert.ok(build.includes("'games/astral-chase/shared-object-registry.mjs'"));
  assert.match(objectRegistry, /stageAstralObjectVersion/);
  assert.match(objectRegistry, /approveAstralObjectVersion/);
  assert.match(objectRegistry, /rollbackAstralObjectVersion/);
  assert.match(objectRegistry, /getApprovedAstralObjectVersion/);
  assert.match(objectRegistry, /ASTRAL_OBJECT_REGISTRY_BACKUP_KEY/);
  assert.match(objectRegistry, /validateAstralObjectDescriptor/);
  assert.ok(fs.existsSync('games/astral-chase/shared-object-registry.test.mjs'));
});


test('Liitutaulu exposes explicit non-activating Pupu gallery candidate registration', () => {
  assert.match(rabbitEditor, /registerStoredPupuRuntimePacket\(localStorage\)/);
  assert.match(rabbitEditor, /ei hyväksytty eikä aktivoitu/i);
  assert.match(objectRegistry, /stagePupuRuntimePacket/);
  assert.match(objectRegistry, /verifyPupuGalleryAsset/);
  assert.match(objectRegistry, /registerStoredPupuRuntimePacket/);
  assert.ok(build.includes("'games/astral-chase/shared-object-registry.mjs'"));
});


test('CP06d Fox source audit is in the independent build and blocks premature gallery registration', () => {
  const audit = read('games/astral-chase/fox-gallery-audit.mjs');
  assert.ok(build.includes("'games/astral-chase/fox-gallery-audit.mjs'"));
  assert.match(audit, /auditFoxGallerySourcePacket/);
  assert.match(audit, /triangle-mesh-not-yet-generated/);
  assert.match(audit, /registrationReady/);
});


test('CP06d Fox mesh builder is included in independent builds', () => {
  const mesh = read('games/astral-chase/fox-gallery-mesh.mjs');
  assert.ok(build.includes("'games/astral-chase/fox-gallery-mesh.mjs'"));
  assert.match(mesh, /triangulateFoxLibraryPacket/);
  assert.match(mesh, /surfaceVertices/);
  assert.match(mesh, /sourcePointCount/);
});


test('Fox shared character adapter is included in independent builds and retains explicit animation gate',()=>{
  const file='games/astral-chase/fox-shared-character-adapter.mjs';
  assert.ok(build.includes("'"+file+"'"));
  assert.ok(fs.existsSync(file));
  assert.match(foxSharedAdapter,/buildFoxSharedCharacterPacket/);
  assert.match(foxSharedAdapter,/editableSource/);
  assert.match(foxSharedAdapter,/buildFoxProceduralAnimationData/);
  assert.match(foxSharedAdapter,/runtimeAnimationReady:false/);
  assert.match(foxAnimation,/buildFoxProceduralAnimationData/);
  assert.match(foxAnimation,/fox-jump/);
  assert.match(foxSharedAdapter,/validateSharedCharacterPacket/);
});


test('Fox procedural animation sampler is included in independent builds',()=>{
  const file='games/astral-chase/fox-procedural-animation.mjs';
  assert.ok(build.includes("'"+file+"'"));
  assert.ok(fs.existsSync(file));
  assert.match(foxSharedAdapter,/animationClips:animation\.clips/);
  assert.match(foxSharedAdapter,/animationBindings:animation\.bindings/);
  assert.match(foxAnimation,/id:\"fox-\"\+mode/);
  assert.match(foxAnimation,/locomotion=\[\"idle\",\"walk\",\"trot\",\"run\"\]/);
});


test('Pupupeli main runtime loads the shared character animation evaluator without auto-activating a candidate',()=>{
  assert.ok(build.includes("'games/astral-chase/shared-character-animation-runtime.mjs'"));
  assert.match(game,/shared-character-animation-runtime\.mjs/);
  assert.match(game,/evaluateSharedCharacterAnimation/);
  assert.match(sharedAnimationRuntime,/buildSharedCharacterSkinMatrices/);
  assert.match(sharedAnimationRuntime,/deformSharedCharacterMesh/);
  assert.match(game,/shared-animation-runtime-unavailable/);
});
