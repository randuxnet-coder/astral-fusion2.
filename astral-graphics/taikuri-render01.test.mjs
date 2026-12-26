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
import { buildTaikuri30 } from './taikuri-3-0-logic01.mjs';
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
    constructor(name, options) {
      this.name = name;
      this.options = options || null;
      this.position = new V3();
      this.rotation = new V3();
      this.scaling = new V3(1, 1, 1);
      this.rotationQuaternion = null;
      this.parent = null;
      this.enabled = true;
      created.push(this);
    }
    setEnabled(v) { this.enabled = v; }
    isEnabled() { return this.enabled; }
  }
  class Mesh extends Node {
    constructor(name) { super(name); }
  }
  class VertexData {
    constructor() { this.positions = []; this.indices = []; this.normals = []; }
    applyToMesh(mesh) { mesh.vertexData = this; }
  }
  const MeshBuilder = {
    CreateSphere: (name) => new Node(name),
    CreateCylinder: (name) => new Node(name),
    CreateTube: (name) => new Node(name),
    CreateTorus: (name, options) => new Node(name, options),
    CreatePolyhedron: (name, options) => new Node(name, options),
  };
  return {
    Vector3: V3,
    Quaternion: Quat,
    TransformNode: Node,
    Mesh,
    VertexData,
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

test('createWizardRenderer 3.0: 118 meshiä, fingerStart 75, hatun tähtirengas (2026-12-23)', () => {
  const Babylon = stubBabylon();
  const parts30 = buildTaikuri30(model).wizard;
  const r = createWizardRenderer(Babylon, {}, model, material, parts30, { hatRing: true });
  assert.equal(r.wizardMeshes.length, 118, 'wizard parts');
  // fingerStart nimellä: pituusaritmetiikka (118 - 30 = 88) olisi
  // väärä — ensimmäinen sormi on indeksissä 75, lisäosat sen jälkeen.
  assert.equal(r.fingerStart, 75, 'fingers start after base + costume');
  // Sormien uudelleenjohtaminen ei korvaa partaa (indeksi 105).
  const live = cloneParts(r.wizard);
  const fresh = model.D16W.fingers(live);
  for (let i = 0; i < fresh.length && r.fingerStart + i < live.length; i++) {
    live[r.fingerStart + i] = fresh[i];
  }
  assert.equal(live[105].name, 'Taikurin parta', 'parta korvautui sormella?');
  assert.ok(live[105].color === '#d5d5d5', 'parta ei ole harmaa?');
  // Hatun tähtirengas: kultainen rengas + sininen tähti + lierin
  // kultareuna, kaikki hatRootin lapsia.
  assert.equal(r.hatExtras.length, 3, 'rengas + tähti + lierin reuna');
  const [ring, star, brimEdge] = r.hatExtras;
  assert.equal(ring.name, 'hat-ring');
  assert.ok(ring.parent === r.hatRoot, 'rengas hatun lapsi');
  assert.equal(ring.options.diameter, 0.20, 'renkaan halkaisija');
  assert.equal(ring.material.color, '#e7bd6b', 'rengas kultainen');
  assert.equal(star.name, 'hat-star');
  assert.ok(star.parent === r.hatRoot, 'tähti hatun lapsi');
  assert.equal(star.material.color, '#4fa3e8', 'tähti sininen');
  assert.equal(star.vertexData.indices.length, 30, 'tähti on kolmioista (10 kolmiota, ei earcutia)');
  assert.equal(brimEdge.name, 'hat-brim-edge');
  assert.ok(brimEdge.parent === r.hatRoot, 'lierin reuna hatun lapsi');
  assert.ok(Math.abs(brimEdge.rotation.x - Math.PI / 2) < 0.01, 'lierin reuna vaakatasossa');
  // Nauha kultainen (hatSolids i 2), lieri ja kruunu ennallaan.
  const hatSolids = Babylon.created.filter((n) => n.name.startsWith('hs-'));
  assert.equal(hatSolids[2].material.color, '#e7bd6b', 'nauha kultainen');
  assert.equal(hatSolids[0].material.color, '#273245', 'lieri ennallaan');
  assert.equal(hatSolids[1].material.color, '#212e43', 'kruunu ennallaan');
  // V1:llä ei ole tähtirengasta, fingerStart silti 75.
  const Babylon2 = stubBabylon();
  const r1 = createWizardRenderer(Babylon2, {}, model, material);
  assert.equal(r1.hatExtras.length, 0, 'V1:llä ei hatun lisäosia');
  assert.equal(r1.fingerStart, 75, 'V1:n fingerStart');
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

test('hahmonvaihto 3.0: juuri pysyy näkyvissä vaihdon jälkeen (korjauskierros 5, 2026-12-24)', () => {
  // Selaintarkistus 2026-12-24: 3.0 katosi 3D:stä kahdesti valinnan
  // jälkeen ja palasi vasta vaihdettaessa takaisin V1:een. Vaihto
  // (demon setCharacter30) ottaa 3.0:n juuren käyttöön ja V1:n
  // juuren pois — sync ei saa poistaa juurta käytöstä, eikä
  // vilkkuminen saa piilottaa sitä (vilkkuminen on nyt
  // skaalapulssi, testi karttapohja-demossa).
  const Babylon = stubBabylon();
  const r1 = createWizardRenderer(Babylon, {}, model, material);
  const r30 = createWizardRenderer(Babylon, {}, model, material, buildTaikuri30(model).wizard, { hatRing: true });
  assert.equal(r30.wizardMeshes.length, 118, '3.0 meshit');
  // setCharacter30:n järjestys: uusi juuri käyttöön, vanha pois.
  r30.root.setEnabled(true);
  r1.root.setEnabled(false);
  assert.equal(r30.root.isEnabled(), true, '3.0 näkyvissä vaihdon jälkeen');
  assert.equal(r1.root.isEnabled(), false, 'V1 piilossa vaihdon jälkeen');
  // 120 ruutua synkkausta (idle): juuri pysyy käytössä, meshet
  // äärellisiä — sync ei piilota hahmoa.
  for (let f = 0; f < 120; f++) {
    const live = cloneParts(r30.wizard);
    model.D16V.pose(live, { clip: 'idle' }, f / 60);
    r30.sync(live);
  }
  assert.equal(r30.root.isEnabled(), true, '3.0 näkyvissä synkkauksen jälkeen');
  for (const { mesh } of r30.wizardMeshes) {
    assert.ok([mesh.position.x, mesh.position.y, mesh.position.z].every(Number.isFinite), `${mesh.name}: paikka äärellinen`);
  }
  // Takaisin V1:een ja uudelleen 3.0:een — juuri palaa käyttöön.
  r1.root.setEnabled(true);
  r30.root.setEnabled(false);
  r30.root.setEnabled(true);
  r1.root.setEnabled(false);
  assert.equal(r30.root.isEnabled(), true, '3.0 näkyvissä toisen vaihdon jälkeen');
});


test("hat transform is recomputed from the posed head on every sync", () => {
  const source = readFileSync(path.join(dir, "taikuri-render01.mjs"), "utf8");
  assert.match(source, /const posedHatOffset = hatOnHeadOffset\(live, hat\);/);
  assert.match(source, /hatRoot\.position = new Babylon\.Vector3\(\.\.\.posedHatOffset\);/);
});
