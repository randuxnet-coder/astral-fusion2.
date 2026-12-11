// ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2.
// STAATTISET väitteet (vain tiedostojen luku, ei koodin ajoa).
// Tämän voi ajaa ilman erillistä lupaa:
//   node --test experiments/DRAGON-STRESS01/dragon-stress-static.test.mjs
//
// Jokainen väite perustuu lähteen lukemiseen, ei ajamiseen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
};
// Juuri: --root, ASTRAL_ROOT, tai oletus (kolme tasoa ylös repojuureen).
const ROOT = path.resolve(opt('--root') || process.env.ASTRAL_ROOT || path.join(HERE, '..', '..', '..'));
const LIIT = path.join(ROOT, 'board-source', 'board', 'liitutaulu');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

function walkJs(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (e === 'node_modules' || e === '.git') continue;
      walkJs(p, out);
    } else if (/\.(js|mjs)$/.test(e)) out.push(p);
  }
  return out;
}
const allJs = walkJs(ROOT);
const searchAll = (re) => {
  const hits = [];
  for (const f of allJs) {
    const src = readFileSync(f, 'utf8');
    if (re.test(src)) hits.push(path.relative(ROOT, f));
  }
  return hits;
};

test('S1 AstralSkin.fit -rajat koodissa: polygon 512, yleinen 3200', () => {
  const skin = read('board-source/board/liitutaulu/xyz-skin.js');
  assert.match(skin, /a\.length>512/);
  assert.match(skin, /i\.length>3200/);
  assert.match(skin, /\["glass","solid"\]\.includes\(i\.kind\)/);
});

test('S2 pääshaderi: vain a_pos + a_col, fragmentti palauttaa värin', () => {
  const src = read('board-source/board/liitutaulu/02cz-3d.js');
  assert.match(src, /attribute vec3 a_pos;attribute vec4 a_col;/);
  assert.match(src, /gl_FragColor=v_col;/);
  assert.doesNotMatch(src, /drawElements/);
  assert.doesNotMatch(src, /frustum|CULL_FACE/);
  assert.match(src, /gl\.drawArrays\(gl\.TRIANGLES,0,count\)/);
  assert.match(src, /new Float32Array\(data\)/);
});

test('S3 taulun katto 2048 koodissa', () => {
  const src = read('board-source/board/liitutaulu/02cz-3d.js');
  assert.match(src, /strokes\.length>=2048/);
  assert.match(src, /strokes\.length \+ parts\.length > 2048/);
});

test('S4 PBR-kenttiä ei ole missään (roughness/metalness/normalMap/displacement)', () => {
  const hits = searchAll(/roughness|metalness|normalMap|displacementMap|specular|envMap/);
  assert.deepEqual(hits, []);
});

test('S5 GLB/glTF-käsittelijää ei ole missään', () => {
  const hits = searchAll(/gltf|\.glb|GLTFLoader/i);
  assert.deepEqual(hits, []);
});

test('S6 painotettua skinningiä ei ole: ei weight/binding-painoja', () => {
  const joints = read('board-source/board/liitutaulu/dragon-joints.js');
  assert.doesNotMatch(joints, /weight/i);
  assert.doesNotMatch(joints, /skinn/i);
  // 'bindings' on paikallinen apufunktio ({joints, owners}), ei ihon painoja.
  assert.match(joints, /function bindings\(\)/);
  assert.doesNotMatch(joints, /bindPose|bind pose/i);
});

test('S7 3MF-rajat koodissa', () => {
  const mf = read('board-source/board/liitutaulu/three-mf-d12.js');
  assert.match(mf, /MAX_COMP=5\*1024\*1024/);
  assert.match(mf, /MAX_RAW=35\*1024\*1024/);
  assert.match(mf, /ts\.length>40000/);
  assert.match(mf, /vs\.length>70000/);
  assert.match(mf, /triangles>45000/);
  assert.match(mf, /items\.length>40/);
  assert.match(mf, /count>64/);
  assert.match(mf, /0xffffffff/); // ZIP64-hylkäys
});

test('S8 nivelrajoitukset koodissa: spine 30, jaw 40, oletus 65', () => {
  const joints = read('board-source/board/liitutaulu/dragon-joints.js');
  assert.match(joints, /joint\('spine',null,\[0,1,0\],\[.11,.02,0\],30\)/);
  assert.match(joints, /joint\('jaw','skull',\[0,0,1\],\[-.68,.31,0\],40\)/);
  assert.match(joints, /limit=65/);
});

test('S9 lentorata on kiinteä 9,5 s spline (9 avainta)', () => {
  const flight = read('board-source/board/liitutaulu/dragon-flight.js');
  assert.match(flight, /\[9\.5,-\.50,.26,1\.22\]/);
  assert.match(flight, /legs\(t\)/);
});

test('S10 K04M-drape: 24x14 UV-ruudukko, oma shaderi', () => {
  const k = read('board-source/board/liitutaulu/k04m-image.js');
  assert.match(k, /nx=24,ny=14/);
  assert.match(k, /attribute vec2 a_uv/);
  assert.match(k, /texture2D\(u_photo,v_uv\)/);
  assert.match(k, /first\.length!==23/);
  assert.match(k, /!==561/);
});

test('S11 turkin LOD: max 6000 säiettä, near stride 1 / far stride 3', () => {
  const fur = read('board-source/board/liitutaulu/k04l-fur.js');
  assert.match(fur, /6000/);
  assert.match(fur, /stride:1/);
  assert.match(fur, /stride:3/);
});

test('S12 tallennusrajat 7 Mt / 12 Mt', () => {
  const ps = read('experiments/SCENE-CLOCK01/project-storage.mjs');
  assert.match(ps, /maxArchive=7\*1024\*1024/);
  assert.match(ps, /maxResources=12\*1024\*1024/);
});

test('S13 klipit koodissa: fly/cityflight/walk/run/hop/jump/bow', () => {
  const src = read('board-source/board/liitutaulu/02cz-3d.js');
  for (const clip of ['fly', 'cityflight', 'walk', 'run', 'hop', 'jump', 'bow']) {
    assert.ok(src.includes(`'${clip}'`), `clip ${clip} puuttuu`);
  }
});

test('S14 test:build-ajuri puuttuu mainista', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['test:build'], 'node tests/build01-runner.mjs');
  assert.equal(existsSync(path.join(ROOT, 'tests', 'build01-runner.mjs')), false);
});

test('S15 b13c5-tessellaatio on kiinteä: rengas 40, sylinteri/kartio 24', () => {
  const src = read('board-source/board/liitutaulu/02cz-3d.js');
  assert.match(src, /function ring\(center,radU,radV,U,V,n=40\)/);
  assert.match(src, /count=round\?24:4/);
});
