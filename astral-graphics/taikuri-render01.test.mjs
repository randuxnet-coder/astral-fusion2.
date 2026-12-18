/* Taikurin Babylon-renderöinti — node-testi Babylon-tynkällä.
   Lataa mallimoduulit vm-hiekkalaatikkoon (kuten magician-humanoid.test.mjs)
   ja tarkistaa meshien rakentamisen: määrät, lajit, vanhemmat ja
   synkkauksen posetetusta mallista. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWizardRenderer } from './taikuri-render01.mjs';
import { cloneParts } from './taikuri-logic01.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const boardDir = path.join(dir, '..', 'board-source', 'board', 'liitutaulu');
function loadModel() {
  const el = () => ({
    style: {}, classList: { add() {} }, dataset: {},
    setAttribute() {}, append() {}, appendChild() {}, addEventListener() {},
    querySelector() { return null; },
  });
  const sandbox = {
    console,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    CustomEvent: class { constructor(type, opts = {}) { this.type = type; this.detail = opts.detail; } },
    document: {
      documentElement: { lang: 'fi' },
      readyState: 'complete',
      getElementById: () => null,
      createElement: el,
      addEventListener() {},
      dispatchEvent() {},
      querySelector: () => null,
      head: { append() {} },
      body: {},
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ['attachment-d08a.js', 'd16zb-magician-model.js', 'd16v-magician.js', 'd16w-finger-joints.js', 'city-d06.js']) {
    vm.runInContext(readFileSync(path.join(boardDir, file), 'utf8'), sandbox, { filename: file });
  }
  return sandbox;
}
const { AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianD16V, AstralMagicianHandsD16W, AstralCity } = loadModel();

/** Pieni Babylon-tynkä: tallentaa luodut meshet ja niiden asetukset. */
function stubBabylon() {
  const created = [];
  class V3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    asArray() { return [this.x, this.y, this.z]; }
  }
  class Quat {
    constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  }
  class Node {
    constructor(name) {
      this.name = name;
      this.position = new V3();
      this.scaling = new V3(1, 1, 1);
      this.rotationQuaternion = null;
      this.parent = null;
      this.enabled = true;
      created.push(this);
    }
    setEnabled(v) { this.enabled = v; }
    isEnabled() { return this.enabled; }
  }
  const MeshBuilder = {
    CreateSphere: (name) => new Node(name),
    CreateCylinder: (name) => new Node(name),
    CreateTube: (name) => new Node(name),
  };
  return {
    Vector3: V3,
    Quaternion: Quat,
    TransformNode: Node,
    MeshBuilder,
    created,
  };
}

const model = {
  A08a: AstralAttachmentD08a,
  D16ZB: AstralMagicianModelD16ZB,
  D16W: AstralMagicianHandsD16W,
  D16V: AstralMagicianD16V,
  City: AstralCity,
};
const material = (color) => ({ color });

test('createWizardRenderer: 105 taikurimeshiä, kiinteä hattu, pupu piilossa', () => {
  const Babylon = stubBabylon();
  const r = createWizardRenderer(Babylon, {}, model, material);
  assert.equal(r.wizardMeshes.length, 105, 'wizard parts');
  assert.equal(r.rabbitMeshes.length, 25, 'rabbit parts');
  assert.equal(r.fingerStart, 75, 'fingers start after base + costume');
  assert.equal(r.hatOffset[1], 1.63, 'hat offset');
  assert.equal(r.hatRoot.parent, r.root, 'hat is a child of the wizard root');
  assert.equal(r.rabbitRoot.enabled, false, 'rabbit hidden at start');
  // Hatun kiinteät osat (3 sylinteriä) ovat hatRootin lapsia.
  const hatSolids = Babylon.created.filter((n) => n.name.startsWith('hs-'));
  assert.equal(hatSolids.length, 3, 'brim + crown + band');
  assert.ok(hatSolids.every((n) => n.parent === r.hatRoot), 'hat solids parented to the hat root');
  // Lajit: palloja ovaaleille, sylintereitä viivoille, putkia monipisteille.
  const kinds = new Set(r.wizardMeshes.map((m) => m.kind));
  assert.ok(kinds.has('sphere') && kinds.has('line2') && kinds.has('tube'), `kinds ${[...kinds]}`);
  assert.ok(r.wizardMeshes.every((m) => m.mesh.parent === r.root), 'all wizard meshes parented to the root');
  assert.ok(r.wizardMeshes.every((m) => m.mesh.material?.color), 'every mesh has a material');
});

test('sync: pallon paikka seuraa posetettua päätä', () => {
  const Babylon = stubBabylon();
  const r = createWizardRenderer(Babylon, {}, model, material);
  const headIdx = r.wizard.findIndex((p) => p.name === 'Taikurin pää');
  const before = r.wizardMeshes[headIdx].mesh.position;
  const live = cloneParts(r.wizard);
  // Siirrä päätä +0,2 m ylöspäin ja synkkaa.
  live[headIdx].points = live[headIdx].points.map((p) => [p[0], p[1] + 0.2, p[2]]);
  r.sync(live);
  const after = r.wizardMeshes[headIdx].mesh.position;
  assert.ok(Math.abs(after.y - before.y - 0.2) < 0.01, `head mesh moved up: ${before.y} -> ${after.y}`);
});
