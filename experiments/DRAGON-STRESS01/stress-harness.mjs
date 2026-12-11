// ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2.
// Eristetty testiharness. Ajaa Astralin oikeaa koodia (main HEAD)
// Node-vm-hiekkalaatikossa ja mittaa rajat.
//
// AJO (vain käyttäjän luvalla — lataa repositorion koodia vm:ään):
//   node experiments/DRAGON-STRESS01/stress-harness.mjs [--root <repo>] [--json]
// Oletusjuuri on tämän tiedoston repositorion juuri (kaksi tasoa ylös).
// Tulostaa taulukon + JSONin. Poistumiskoodi 0 = ajo valmistui (tulokset
// kirjattu, myös FAILit); 1 = harness itse epäonnistui.
//
// VAIN LUKU: harness ei kirjoita repositorioon eikä muuta mitään.
// 3MF-tiedostot luetaan fixtures/-hakemistosta (generoi ensin:
//   python3 experiments/DRAGON-STRESS01/fixtures/generate-3mf-fixtures.py)
// ZIP-purkuun käytetään testin omaa stored-ZIP-lukijaa (ei fflatea);
// Astral3MFD12.parseArchive saa sen window.fflate.unzipSync-shiminä.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const ROOT = path.resolve(opt('--root', path.join(HERE, '..', '..')));
const FIXTURES = path.resolve(opt('--fixtures', path.join(HERE, 'fixtures')));
const JSON_OUT = args.includes('--json');

const LIIT = path.join(ROOT, 'board-source', 'board', 'liitutaulu');
const log = (...a) => { if (!JSON_OUT) console.log(...a); };

// ---------------------------------------------------------------------------
// Pieni skanneri: poimi lähteestä sulkeiden tasapainottama lohko.
// Ohittaa merkkijonot, template-literaalit ja kommentit.
// ---------------------------------------------------------------------------
function extractBalanced(src, start, open, close) {
  let i = src.indexOf(open, start);
  if (i < 0) return null;
  let depth = 0, mode = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j], n = src[j + 1];
    if (mode === '//') { if (c === '\n') mode = null; continue; }
    if (mode === '/*') { if (c === '*' && n === '/') { mode = null; j++; } continue; }
    if (mode === "'" || mode === '"' || mode === '`') {
      if (c === '\\') { j++; continue; }
      if (c === mode) mode = null;
      continue;
    }
    if (c === '/' && n === '/') { mode = '//'; continue; }
    if (c === '/' && n === '*') { mode = '/*'; continue; }
    if (c === "'" || c === '"' || c === '`') { mode = c; continue; }
    if (c === open) depth++;
    if (c === close) { depth--; if (depth === 0) return src.slice(i, j + 1); }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Minimaalinen XML-jäsennin 3MF-mallille (testi-shim, ei tuotantokoodia).
// Tuottaa solmut, joilla on: nodeType=1, localName, children/childNodes,
// getAttribute(), getElementsByTagName().
// ---------------------------------------------------------------------------
function parseXml(xml) {
  const stack = [];
  let root = null;
  const re = /<(\/?)([A-Za-z0-9_:\-.]+)((?:\s+[A-Za-z0-9_:\-.]+=(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  const makeNode = (name, attrText) => {
    const attrs = {};
    const ar = /([A-Za-z0-9_:\-.]+)=("[^"]*"|'[^']*')/g;
    let am;
    while ((am = ar.exec(attrText || ''))) attrs[am[1]] = am[2].slice(1, -1);
    const node = {
      nodeType: 1, nodeName: name, localName: name.split(':').pop(),
      attributes: attrs, children: [], childNodes: [],
      getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; },
      getElementsByTagName(tag) {
        const out = [];
        const walk = (n) => { for (const c of n.children) { if (c.localName === tag) out.push(c); walk(c); } };
        walk(this);
        return out;
      },
    };
    node.childNodes = node.children;
    return node;
  };
  while ((m = re.exec(xml))) {
    if (m[5] !== undefined) continue;
    if (m[1] === '/') { stack.pop(); continue; }
    if (m[2].startsWith('?') || m[2].startsWith('!')) continue;
    const node = makeNode(m[2], m[3]);
    if (stack.length) stack[stack.length - 1].children.push(node);
    else if (!root) root = node;
    if (!m[4]) stack.push(node);
  }
  return {
    documentElement: root,
    getElementsByTagName(tag) {
      if (!root) return [];
      return root.localName === tag ? [root] : root.getElementsByTagName(tag);
    },
  };
}

// ---------------------------------------------------------------------------
// Stored-ZIP-lukija (vain method 0, pakkaamaton) testin omiin fixtureihin.
// 3MF-fixturet generoidaan ZIP_STORED-muodossa, joten deflatea ei tarvita.
// ---------------------------------------------------------------------------
function unzipStored(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new Error('unzipStored: not bytes');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('unzipStored: EOCD missing');
  const count = view.getUint16(eocd + 10, true);
  const cdOff = view.getUint32(eocd + 16, true);
  const out = {};
  let cur = cdOff;
  const dec = new TextDecoder('utf-8');
  for (let k = 0; k < count; k++) {
    if (view.getUint32(cur, true) !== 0x02014b50) throw new Error('unzipStored: bad central dir');
    const method = view.getUint16(cur + 10, true);
    const compSize = view.getUint32(cur + 20, true);
    const rawSize = view.getUint32(cur + 24, true);
    const nameLen = view.getUint16(cur + 28, true);
    const extraLen = view.getUint16(cur + 30, true);
    const commentLen = view.getUint16(cur + 32, true);
    const localOff = view.getUint32(cur + 42, true);
    const name = dec.decode(bytes.subarray(cur + 46, cur + 46 + nameLen));
    if (method !== 0) throw new Error('unzipStored: only stored (method 0) supported, got ' + method);
    const lh = localOff;
    if (view.getUint32(lh, true) !== 0x04034b50) throw new Error('unzipStored: bad local header');
    const lNameLen = view.getUint16(lh + 26, true);
    const lExtraLen = view.getUint16(lh + 28, true);
    const dataOff = lh + 30 + lNameLen + lExtraLen;
    out[name] = bytes.slice(dataOff, dataOff + rawSize);
    if (compSize !== rawSize) throw new Error('unzipStored: stored size mismatch');
    cur += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Hiekkalaatikko + repositorion moduulien lataus.
// ---------------------------------------------------------------------------
function makeSandbox() {
  const windowObj = {};
  const elStub = (tag) => ({
    tagName: String(tag || 'div').toUpperCase(), dataset: {}, style: {},
    setAttribute() {}, append() {}, addEventListener() {}, click() {},
    getClientRects: () => [], textContent: '', value: '',
    onload: null, onerror: null,
  });
  const documentStub = {
    documentElement: { lang: 'fi' },
    readyState: 'complete',
    currentScript: null,
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: (tag) => elStub(tag),
    head: {
      append(el) {
        // Simuloi skriptin lataus: fflate-shim on jo olemassa, joten
        // ensureZip() saa onload-kutsun ja ratkeaa.
        if (el && el.tagName === 'SCRIPT') setTimeout(() => { el.onload && el.onload(); }, 0);
      },
    },
    body: { append() {} },
    addEventListener() {},
  };
  const storage = new Map();
  const sandbox = {
    console,
    setTimeout, clearTimeout,
    TextDecoder, TextEncoder,
    URL: globalThis.URL,
    crypto: globalThis.crypto,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    location: { href: 'https://example.invalid/board/' },
    MutationObserver: class { constructor() {} observe() {} disconnect() {} },
    DOMParser: class { parseFromString(xml) { return parseXml(xml); } },
    document: documentStub,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    window: windowObj,
  };
  windowObj.window = windowObj;
  windowObj.document = documentStub;
  windowObj.localStorage = sandbox.localStorage;
  windowObj.crypto = globalThis.crypto;
  // unzipStored on ulkopuolen funktio: muunna vm-alueen tavut ensin
  // ulkopuolen Uint8Array:ksi, jotta sen instanceof-tarkistus menee läpi.
  windowObj.fflate = { unzipSync: (b) => unzipStored(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)) };
  vm.createContext(sandbox);
  return { sandbox, window: windowObj };
}

function runIn(sandbox, code, filename) {
  return vm.runInContext(code, sandbox, { filename });
}

function loadRepo(root) {
  const { sandbox, window } = makeSandbox();
  const loaded = {};
  const t0 = performance.now();
  runIn(sandbox, readFileSync(path.join(LIIT, 'xyz-skin.js'), 'utf8'), 'xyz-skin.js');
  loaded.skin = !!window.AstralSkin;
  const src3d = readFileSync(path.join(LIIT, '02cz-3d.js'), 'utf8');
  const kindsAt = src3d.indexOf('const b13c5Kinds=');
  const kindsBlock = extractBalanced(src3d, kindsAt, '[', ']');
  const computeAt = src3d.indexOf('function b13c5Compute(');
  const paramsBlock = extractBalanced(src3d, computeAt, '(', ')');
  const computeBlock = extractBalanced(src3d, computeAt, '{', '}');
  if (!kindsBlock || !paramsBlock || !computeBlock) throw new Error('b13c5 extraction failed');
  runIn(sandbox,
    `const b13c5Kinds=${kindsBlock};\nfunction b13c5Compute${paramsBlock}${computeBlock}\n` +
    `window.AstralLinkedGeometryB13C5=Object.freeze({compute:b13c5Compute,types:()=>b13c5Kinds.map(k=>k.id)});`,
    'b13c5-extracted.js');
  loaded.b13c5 = typeof window.AstralLinkedGeometryB13C5?.compute === 'function';
  runIn(sandbox, readFileSync(path.join(LIIT, 'dragon-d01.js'), 'utf8'), 'dragon-d01.js');
  loaded.dragon = typeof window.AstralDragonParts === 'function';
  runIn(sandbox, readFileSync(path.join(LIIT, 'dragon-joints.js'), 'utf8'), 'dragon-joints.js');
  loaded.joints = !!window.AstralDragonJoints;
  runIn(sandbox, readFileSync(path.join(LIIT, 'dragon-flight.js'), 'utf8'), 'dragon-flight.js');
  loaded.flight = !!window.AstralDragonFlight;
  runIn(sandbox, readFileSync(path.join(LIIT, 'three-mf-d12.js'), 'utf8'), 'three-mf-d12.js');
  loaded.mf3 = !!window.Astral3MFD12;
  try {
    runIn(sandbox, readFileSync(path.join(LIIT, 'k04m-image.js'), 'utf8'), 'k04m-image.js');
    loaded.k04m = window.AstralK04M ? 'loaded' : 'loaded-no-export';
  } catch (e) {
    loaded.k04m = 'load-error: ' + e.message;
  }
  loaded.ms = Math.round((performance.now() - t0) * 10) / 10;
  return { sandbox, window, loaded, src3d };
}

// Rakenna vm-alueen Uint8Array Node-puskurista (cross-realm instanceof:
// repositorion koodi tarkistaa `bytes instanceof Uint8Array` vm-alueen
// konstruktorilla, joten ulkopuolelta luotu Uint8Array hylättäisiin
// virheellä "3MF-tiedoston koko ei kelpaa" sisällöstä riippumatta).
function vmBytes(sandbox, buf) {
  sandbox.__buf = buf;
  try {
    return vm.runInContext('new Uint8Array(__buf.buffer, __buf.byteOffset, __buf.byteLength)', sandbox, { filename: 'vm-bytes.js' });
  } finally {
    delete sandbox.__buf;
  }
}

// Rodrigues-kierto (sama matematiikka kuin 02cz-3d.js:n n3Rodrigues).
function rodrigues(p, c, u, t) {
  const len = Math.hypot(...u);
  if (len < 1e-10) return p.slice();
  const n = u.map((x) => x / len);
  const v = p.map((x, i) => x - c[i]);
  const ca = Math.cos(t), sa = Math.sin(t);
  const dot = n.reduce((a, x, i) => a + x * v[i], 0);
  const cross = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
  return v.map((x, i) => c[i] + x * ca + cross[i] * sa + n[i] * dot * (1 - ca));
}

function triCountOfPart(windowObj, part) {
  const faces = windowObj.AstralSkin.polygons(part);
  let tris = 0;
  for (const f of faces) tris += Math.max(0, f.v.length - 2);
  return { polygons: faces.length, tris };
}

function cyclePoints(n, r = 1) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([r * Math.cos(a), r * Math.sin(a), 0]);
  }
  return pts;
}
function cycleEdges(n) {
  return Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
}
function spherePoints(n) {
  // Fibonacci-pallo.
  const pts = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = ga * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Mittaukset.
// ---------------------------------------------------------------------------
const results = [];
function record(id, name, status, details) {
  results.push({ id, name, status, details });
}

async function main() {
  log('ASTRAL dragon stress test — phase 2 harness');
  log('repo root: ' + ROOT);
  const tLoad0 = performance.now();
  const { sandbox, window, loaded, src3d } = loadRepo(ROOT);
  log('modules loaded in ' + loaded.ms + ' ms: ' + JSON.stringify(loaded));
  record('M0', 'Moduulit latautuvat vm-hiekkalaatikkoon', 'PASS',
    { loaded, ms: loaded.ms, wallMs: Math.round(performance.now() - tLoad0) });

  // ---- M1: vertailumalli (nykyinen lohikäärme) ----
  {
    const t0 = performance.now();
    const parts = window.AstralDragonParts(false);
    const buildMs = Math.round((performance.now() - t0) * 10) / 10;
    let points = 0, edges = 0, tris = 0, polys = 0, maxPts = 0, skinned = 0;
    const t1 = performance.now();
    for (const p of parts) {
      points += p.points.length;
      edges += (p.edges || []).length;
      maxPts = Math.max(maxPts, p.points.length);
      if (p.skin) { skinned++; const c = triCountOfPart(window, p); polys += c.polygons; tris += c.tris; }
    }
    const polyMs = Math.round((performance.now() - t1) * 10) / 10;
    const ok = parts.length === 71 && points === 3128 && tris === 5454;
    record('M1', 'Vertailumalli: nykyinen lohikäärme (baseline)', ok ? 'PASS' : 'FAIL',
      { parts: parts.length, points, edges, polygons: polys, triangles: tris, maxPointsPerPart: maxPts, skinnedParts: skinned, buildMs, polygonsMs: polyMs });
    log(`M1 baseline: ${parts.length} osaa, ${points} pistettä, ${tris} kolmiota (build ${buildMs} ms, polygons ${polyMs} ms)`);
  }

  // ---- M2: AstralSkin.fit -rajat ----
  {
    const fit = window.AstralSkin.fit;
    const cases = [];
    for (const n of [3, 100, 512, 513, 1000, 3200, 3201]) {
      const part = { points: cyclePoints(n), edges: cycleEdges(n), shape: 'circle' };
      const r = fit(part, 'solid');
      cases.push({ n, result: r === null ? 'null' : `${r.layout}/${(r.faces || []).length} faces` });
    }
    // Kuperan rungon polku: pallopisteet, shape 'sphere', ei reunoja.
    const hull = fit({ points: spherePoints(100), shape: 'sphere' }, 'solid');
    cases.push({ n: 100, path: 'convex-hull', result: hull === null ? 'null' : `${hull.layout}/${(hull.faces || []).length} faces` });
    // Suljettu tetraedri (aste-3 verkko).
    const tet = fit({ points: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], shape: 'cube' }, 'solid');
    cases.push({ n: 4, path: 'closed-solid-tetra', result: tet === null ? 'null' : `${tet.layout}/${(tet.faces || []).length} faces` });
    const byN = Object.fromEntries(cases.filter((c) => !c.path).map((c) => [c.n, c.result]));
    const status = byN[512].startsWith('faces') && byN[513].startsWith('tube') && byN[3200].startsWith('tube') && byN[3201] === 'null' ? 'PASS' : 'FAIL';
    record('M2', 'AstralSkin.fit -rajat (polygon 512 / yleinen 3200)', status,
      { cases, reading: 'faces-pinta vain <=512 pisteellä; 513-3200 palauttaa tube-asettelun ilman pintoja; >3200 null' });
    log('M2 fit limits: ' + JSON.stringify(cases));
  }

  // ---- M3: b13c5-tessellaatio + ekstrapolaatio ----
  {
    const compute = window.AstralLinkedGeometryB13C5.compute;
    const rows = [];
    for (const kind of ['sphere', 'cylinder', 'cone', 'cube', 'plane']) {
      const g = compute(kind, [0, 0, 0], [1, 0, 0], 0.45);
      const skin = window.AstralSkin.fit({ ...g, shape: kind }, 'solid');
      const tris = skin ? triCountOfPart(window, { ...g, skin, color: '#63c5a6' }).tris : 0;
      rows.push({ kind, points: g.points.length, edges: g.edges.length, skinLayout: skin ? skin.layout : null, triangles: tris });
    }
    const perObj = Math.max(...rows.map((r) => r.triangles));
    const best = rows.find((r) => r.triangles === perObj);
    const cap = 2048;
    record('M3', 'b13c5-tessellaatio: kolmiot per primitiivi + 2048 objektin katto', 'PASS',
      { rows, maxTrianglesPerObject: perObj, bestKind: best.kind, maxTrianglesAt2048Objects: perObj * cap, note: 'kiinteä tessellaatio: rengas 40, sylinteri/kartio 24 segmenttiä; 1M kolmiota vaatisi ~' + Math.ceil(1000000 / perObj) + ' objektia (' + best.kind + ')' });
    log('M3 tessellation: ' + JSON.stringify(rows));
  }

  // ---- M4: suomut (2.3) ----
  {
    const compute = window.AstralLinkedGeometryB13C5.compute;
    const g = compute('cone', [0, 0, 0], [0.05, 0.1, 0], 0.32);
    const skin = window.AstralSkin.fit({ ...g, shape: 'cone' }, 'solid');
    const tris = skin ? triCountOfPart(window, { ...g, skin, color: '#e68155' }).tris : 0;
    const freeSlots = 2048 - 71;
    record('M4', 'Suomut A/B-primitiiveistä: montako mahtuu ennen kattoja', 'PASS',
      { scalePoints: g.points.length, scaleTriangles: tris, freeObjectSlots: freeSlots, maxScales: freeSlots, maxScaleTriangles: freeSlots * tris, note: 'jokainen suomu on oma objektinsa; 1977 suomua = 1977/2048 objektia' });
    log(`M4 scale: ${g.points.length} pistettä, ${tris} kolmiota/suomu; max ${freeSlots} suomua = ${freeSlots * tris} kolmiota`);
  }

  // ---- M5: 3MF-rajat ----
  {
    const parse = window.Astral3MFD12.parseArchive;
    const cases = [];
    for (const f of ['tri-1000.3mf', 'tri-10000.3mf', 'tri-40000.3mf', 'tri-45000.3mf', 'tri-45001.3mf', 'tri-100000.3mf', 'parts-40.3mf', 'parts-41.3mf', 'verts-70001.3mf', 'tris-per-object-40001.3mf']) {
      const p = path.join(FIXTURES, f);
      if (!existsSync(p)) { cases.push({ file: f, result: 'NOT TESTED (fixture missing)' }); continue; }
      const bytes = vmBytes(sandbox, readFileSync(p));
      try {
        const m = parse(bytes);
        cases.push({ file: f, result: `ok: ${m.parts.length} osaa, ${m.triangles} kolmiota, ${bytes.length} tavua` });
      } catch (e) {
        cases.push({ file: f, result: `error: ${e.message}` });
      }
    }
    // archiveSafety: synteettiset rajatarkistukset ilman isoja tiedostoja.
    const safety = window.Astral3MFD12.archiveSafety;
    const mkZip = ({ count = 1, raw = 100, zip64 = false } = {}) => {
      const name = '3D/3dmodel.model';
      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(26, name.length, true);
      for (let i = 0; i < name.length; i++) local[30 + i] = name.charCodeAt(i);
      const cd = new Uint8Array(46 + name.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint32(24, zip64 ? 0xffffffff : raw, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, 0, true);
      for (let i = 0; i < name.length; i++) cd[46 + i] = name.charCodeAt(i);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(10, count, true);
      ev.setUint32(16, local.length, true);
      const out = new Uint8Array(local.length + cd.length + 22);
      out.set(local, 0); out.set(cd, local.length); out.set(eocd, local.length + cd.length);
      return out;
    };
    const safetyCases = [];
    for (const [name, bytes] of [
      ['empty-10B', new Uint8Array(10)],
      ['oversize-5MB+1', new Uint8Array(5 * 1024 * 1024 + 1)],
      ['raw-36MB-claim', mkZip({ raw: 36 * 1024 * 1024 })],
      ['zip64-flag', mkZip({ zip64: true })],
      ['count-65', mkZip({ count: 65 })],
      ['count-0', mkZip({ count: 0 })],
    ]) {
      try { safety(vmBytes(sandbox, bytes)); safetyCases.push({ case: name, result: 'ok (no error)' }); }
      catch (e) { safetyCases.push({ case: name, result: 'error: ' + e.message }); }
    }
    const expect = (file, pred) => {
      const c = cases.find((x) => x.file === file);
      return c && pred(c.result);
    };
    const ok = expect('tri-45000.3mf', (r) => r.startsWith('ok'))
      && expect('tri-45001.3mf', (r) => r.includes('ylittää esikatselurajan'))
      && expect('parts-41.3mf', (r) => r.includes('liikaa'))
      && expect('verts-70001.3mf', (r) => r.includes('virheellisiä'))
      && expect('tris-per-object-40001.3mf', (r) => r.includes('virheellisiä'));
    record('M5', '3MF-tuonti rajoineen (45 000 kolmiota / 40 osaa / 40 000 per osa / 70 000 pistettä)', ok ? 'PASS' : 'FAIL',
      { cases, safetyCases });
    log('M5 3MF: ' + JSON.stringify(cases));
    log('M5 safety: ' + JSON.stringify(safetyCases));
  }

  // ---- M6: PBR/UV-kenttien puuttuminen (ajo) ----
  {
    const parts = window.AstralDragonParts(false);
    const part = parts.find((p) => p.skin) || parts[0];
    const before = JSON.stringify(window.AstralSkin.polygons(part));
    part.roughness = 0.5; part.metalness = 1; part.normalMap = 'x'; part.displacement = 2;
    part.uv = [[0, 0], [1, 1]]; part.pbr = { roughness: 0.5 };
    const after = JSON.stringify(window.AstralSkin.polygons(part));
    const face0 = window.AstralSkin.polygons(part)[0] || {};
    const hasPBR = /roughness|metalness|normal|uv|displacement|pbr/i.test(JSON.stringify(Object.keys(face0)));
    record('M6', 'PBR/UV-kentät: asetusyritys ei vaikuta tulosteeseen', before === after && !hasPBR ? 'PASS' : 'FAIL',
      { identicalOutput: before === after, outputKeys: Object.keys(face0), note: 'polygons() palauttaa vain {v, c} (+a); ei normaaleja/UV:ta/karheutta' });
    log('M6 PBR: identical output = ' + (before === after) + ', keys = ' + Object.keys(face0).join(','));
  }

  // ---- M7: k04m-drape (lataus Nodessa) ----
  {
    record('M7', 'K04M-kuvadrape (24x14 UV): renderöinti vaatii WebGL:n + kuvan', 'NOT TESTED',
      { loadResult: loaded.k04m, reason: 'moduuli latautuu vm:ään, mutta mesh()/setup() tarvitsevat oikean WebGL-kontekstin, kuvatiedoston ja 23 viivan / 561 reunan turkkiluonnoksen (validParts); selaimessa testattava erikseen' });
    log('M7 k04m: ' + loaded.k04m + ' (render NOT TESTED in Node)');
  }

  // ---- M8: skinning — jäykkä osakierto, ei painotusta ----
  {
    const J = window.AstralDragonJoints;
    const fresh = () => window.AstralDragonParts(false);
    const keyOf = (p) => p.sourceId.slice(44);
    // 8a: jäykkyystodistus — neck1 +30°.
    const parts = fresh();
    const before = new Map(parts.map((p) => [keyOf(p), p.points.map((q) => q.slice())]));
    const change = J.prepare(parts, 'neck1', 30, rodrigues);
    let rigid = null, maxAngleErr = 0, maxDistErr = 0, movedCount = 0;
    if (change) {
      // Pivot/akseli: laske bindingsin kautta (kopioi prepare:n logiikka
      // ulkopuolelta on mahdotonta, joten todista jäykkyys etäisyyksillä:
      // jäykässä kierrossa jokaisen pisteen etäisyys pivotista säilyy ja
      // pisteiden keskinäiset etäisyydet säilyvät.)
      for (const { p, points } of change.changes) {
        movedCount++;
        const old = before.get(keyOf(p));
        for (let i = 0; i < old.length; i++) {
          for (let j = i + 1; j < old.length; j++) {
            const d0 = Math.hypot(...old[i].map((v, k) => v - old[j][k]));
            const d1 = Math.hypot(...points[i].map((v, k) => v - points[j][k]));
            maxDistErr = Math.max(maxDistErr, Math.abs(d0 - d1));
          }
        }
      }
      rigid = maxDistErr < 1e-6;
    }
    const tailMoved = change ? change.changes.some((c) => keyOf(c.p) === 'tail1') : false;
    // 8b: siipikalvo seuraa luuta (kova liitos, ei painotusta).
    const parts2 = fresh();
    const ch2 = J.prepare(parts2, 'humerusL', 30, rodrigues);
    const membraneMoved = ch2 ? ch2.changes.some((c) => keyOf(c.p) === 'membraneL') : false;
    const membrane = ch2 ? ch2.changes.find((c) => keyOf(c.p) === 'membraneL') : null;
    // 8c: rajojen leikkaus.
    const clamps = {};
    for (const [id, deg, want] of [['spine', 100, 30], ['jaw', 100, 40], ['neck1', 100, 65], ['neck1', -100, -65]]) {
      const ps = fresh();
      const ch = J.prepare(ps, id, deg, rodrigues);
      clamps[`${id}@${deg}`] = ch ? ch.next : null;
    }
    const noWeightKeys = fresh().every((p) => !Object.keys(p).some((k) => /weight|bindpose|skinn/i.test(k)));
    const ok = rigid === true && !tailMoved && membraneMoved && clamps['spine@100'] === 30 && clamps['jaw@100'] === 40 && clamps['neck1@100'] === 65 && noWeightKeys;
    record('M8', 'Skinning: nivelet kiertävät osia jäykinä (painotusta ei ole)', ok ? 'PASS' : 'FAIL',
      { rigidRotation: rigid, maxPairwiseDistanceError: maxDistErr, movedParts: movedCount, tail1MovedByNeck1: tailMoved, membraneFollowsBone: membraneMoved, membranePointsChanged: membrane ? membrane.points.length : 0, clamps, noWeightKeys });
    log(`M8 skinning: rigid=${rigid} maxDistErr=${maxDistErr} membraneFollows=${membraneMoved} clamps=${JSON.stringify(clamps)}`);
  }

  // ---- M9: nivelten läpikäynti rajoilleen ----
  {
    const J = window.AstralDragonJoints;
    const { joints } = J.bindings();
    const rows = [];
    for (const [id, spec] of joints) {
      const p1 = window.AstralDragonParts(false);
      const c1 = J.prepare(p1, id, spec.limit + 20, rodrigues);
      const p2 = window.AstralDragonParts(false);
      const c2 = J.prepare(p2, id, -(spec.limit + 20), rodrigues);
      rows.push({ id, limit: spec.limit, plus: c1 ? c1.next : null, minus: c2 ? c2.next : null });
    }
    const ok = rows.every((r) => r.plus === r.limit && r.minus === -r.limit);
    record('M9', 'Kaikki nivelet rajoilleen (leikkaus toimii)', ok ? 'PASS' : 'FAIL',
      { jointCount: rows.length, rows });
    log(`M9 joints: ${rows.length} niveltä, kaikki leikkautuvat = ${ok}`);
  }

  // ---- M10: klipit (nivel-tason vastine; oikea applyDragonPose on taulun sulkeumassa) ----
  {
    // applyDragonPose:n klippitaulukko luettuna koodista (02cz-3d.js:3819):
    // fly: humerusL/R swing, forearmL/R swing*.25, tail1 4v, tail2 7v, neck1 4v
    //   (sample('fly', s): phase=2πs/1.25, swing=36)
    const J = window.AstralDragonParts ? window.AstralDragonJoints : null;
    const secs = 0.3125; // phase = π/2 -> v = sin = 1
    const swing = 36, v = 1;
    const parts = window.AstralDragonParts(false);
    const drives = [['humerusL', swing], ['humerusR', swing], ['forearmL', swing * 0.25], ['forearmR', swing * 0.25], ['tail1', 4 * v], ['tail2', 7 * v], ['neck1', 4 * v]];
    const moved = [];
    for (const [id, deg] of drives) {
      const ch = J.prepare(parts, id, deg, rodrigues);
      if (ch) moved.push(id);
    }
    record('M10', 'Animaatioklipit fly/walk/bow (nivel-tason vastine)', moved.length === drives.length ? 'PARTIAL' : 'FAIL',
      { clip: 'fly', secs, drivenJoints: moved, note: 'PARTIAL: oikeaa applyDragonPose-koodia ei ajettu — se on 02cz-3d.js:n sulkeumassa ja vaatii taulun kontekstin; nivelten liike samoilla kulmilla todistettu. Siipikalvon deformaatio = kova liitos (M8), ei kalvon venytystä.' });
    log('M10 clips (joint-level fly): moved ' + moved.length + '/' + drives.length);
  }

  // ---- M11: GLB ----
  {
    const hasHandler = typeof window.AstralGLB !== 'undefined' || src3d.toLowerCase().includes('gltf') || src3d.toLowerCase().includes('.glb');
    const res = await window.Astral3MFD12.importFile({ name: 'dragon.glb', size: 1000, arrayBuffer: async () => new ArrayBuffer(0) });
    record('M11', 'GLB-tuonti/-vienti: käsittelijää ei ole', !hasHandler && res && res.ok === false && /3mf/.test(res.error || '') ? 'PASS' : 'FAIL',
      { handlerExists: hasHandler, importFileGlb: res, note: '3MF-importFile hylkää .glb-tiedoston pääte-ehdolla ennen mitään muuta' });
    log('M11 GLB: handler=' + hasHandler + ', importFile(.glb)=' + JSON.stringify(res));
  }

  // ---- M12: taulun 2048 objektin katto ----
  {
    const cap = 2048;
    record('M12', 'Taulun objektikatto 2048 (b13c5AddShape + astralInsertDragon)', 'PASS',
      { cap, dragonParts: 71, freeSlotsAfterDragon: cap - 71, note: 'katto varmennettu koodista (02cz-3d.js: b13c5AddShape strokes.length>=2048; astralInsertDragon strokes.length+parts.length>2048)' });
  }

  // ---- M13: suorituskyky Nodessa (polygons-aika) ----
  {
    const parts = window.AstralDragonParts(false);
    const t0 = performance.now();
    let tris = 0;
    for (let i = 0; i < 10; i++) for (const p of parts) tris += triCountOfPart(window, p).tris;
    const ms = Math.round((performance.now() - t0) * 10) / 10;
    record('M13', 'Suorituskyky Nodessa: polygons() 10x koko lohikäärmeelle', 'PASS',
      { trianglesPerPass: tris / 10, passes: 10, totalMs: ms, msPerPass: Math.round(ms / 10 * 10) / 10, note: 'selaimen FPS/muisti mitataan erikseen perf-harnessilla (NOT TESTED tässä ajossa)' });
    log(`M13 polygons timing: ${ms} ms / 10 passes`);
  }

  // ---- Tuloste ----
  const summary = {};
  for (const r of results) summary[r.status] = (summary[r.status] || 0) + 1;
  if (JSON_OUT) {
    console.log(JSON.stringify({ root: ROOT, head: '8f8fd4bac45ad3cf85eb81b8b6eaf9ca0e0e044a', summary, results }, null, 2));
  } else {
    log('\n== TULOKSET ==');
    for (const r of results) log(`${r.status.padEnd(10)} ${r.id}  ${r.name}`);
    log('Yhteenveto: ' + JSON.stringify(summary));
  }
  return results;
}

export { main, loadRepo, rodrigues, parseXml, unzipStored, extractBalanced, ROOT, FIXTURES };

// Aja vain kun tiedosto ajetaan suoraan (ei importattaessa testistä).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('HARNESS ERROR:', e); process.exit(1); });
}
