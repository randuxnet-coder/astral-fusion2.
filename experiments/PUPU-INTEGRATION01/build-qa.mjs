// Builds the integrated Astral QA output locally; this script never deploys.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

fs.rmSync('board-source/dist', { recursive: true, force: true });
execFileSync(process.execPath, ['verify.cjs'], { cwd: 'board-source', stdio: 'inherit' });
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('board-source/dist', 'dist', { recursive: true });
execFileSync(process.execPath, ['experiments/PUPU-INTEGRATION01/publish.mjs'], {
  env: { ...process.env, ASTRAL_QA_BUILD: '1' },
  stdio: 'inherit'
});

const required = [
  'dist/index.html',
  'dist/liitutaulu/index.html',
  'dist/pupupeli/index.html',
  'dist/pupupeli/pupu-candidate-preview.html',
  'dist/games/astral-chase/pupu-shared-mesh-candidate.mjs',
  'dist/games/astral-chase/pupu-shared-mesh-runtime.mjs',
  'dist/games/astral-chase/shared-character-contract.mjs',
  'dist/games/astral-chase/shared-character-animation-bridge.mjs',
  'dist/games/astral-chase/pupu-shared-animation-adapter.mjs',
  'dist/games/astral-chase/pupupeli-reactor-coordinate-map.mjs',
  'dist/games/astral-chase/snake-shared-animation-adapter.mjs'
];
for (const file of required) {
  if (!fs.existsSync(file) || fs.statSync(file).size < 100) {
    throw new Error('Integrated QA output missing or empty: ' + file);
  }
}
const preview = fs.readFileSync('dist/pupupeli/pupu-candidate-preview.html', 'utf8');
const game = fs.readFileSync('dist/pupupeli/game.js', 'utf8');
if (!game.includes('uploadPupuRuntimeMeshes') || !game.includes('updatePupuRuntimeMeshes')) throw new Error('Live Pupupeli shared mesh runtime was not built');
for (const module of ['shared-character-animation-bridge.mjs','pupu-shared-animation-adapter.mjs','pupupeli-reactor-coordinate-map.mjs']) if (!game.includes('/games/astral-chase/' + module)) throw new Error('Pupupeli shared renderer module missing: ' + module);
const gameHtml = fs.readFileSync('dist/pupupeli/index.html', 'utf8');
if (!gameHtml.includes('data-astral-reactor-renderer') || !gameHtml.includes('/reaktori/?astralEmbedded=PUPUPELI')) throw new Error('Original reactor renderer iframe host missing');
const editor = fs.readFileSync('dist/liitutaulu/d16zr-rabbit-character.js', 'utf8');
if (!editor.includes('writePupuRuntimePacket') || !editor.includes('Päivitä pelin yhteinen 3D-malli')) throw new Error('Liitutaulu shared Pupu mesh publishing control missing');
for (const relative of [
  'pupu-skeleton01.js', 'pupu-rig02.js', 'pupu-animation01.js',
  'pupu-animation22.js', 'pupu-body03.js', 'pupu-texture07.js', 'pupu-material04.js'
]) {
  if (!fs.existsSync('dist/liitutaulu/' + relative) || !preview.includes('/liitutaulu/' + relative)) {
    throw new Error('Integrated QA preview dependency missing: ' + relative);
  }
}
console.log('PUPU_INTEGRATED_QA_BUILD_PASS ' + JSON.stringify({
  requiredOutputs: required.length,
  previewSources: 7,
  landingPage: 'QA-only; shared production landing page unchanged',
  deployment: false
}));
