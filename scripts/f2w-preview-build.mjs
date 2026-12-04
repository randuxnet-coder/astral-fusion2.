import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const branch = process.env.VERCEL_GIT_COMMIT_REF ?? '';
const env = process.env.VERCEL_ENV ?? '';
if (env !== 'preview' || branch !== 'f2w-integration-test') {
  console.log('F2W preview build skipped outside its isolated preview branch.');
  process.exit(0);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'reactor-source');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'astral-f2w-'));
const workSource = path.join(work, 'source');
const workDist = path.join(workSource, 'dist');
const output = path.join(root, 'dist', 'f2w');
const run = (file) => {
  const result = spawnSync(process.execPath, [file], {
    cwd: workSource, stdio: 'inherit', timeout: 240000
  });
  if (result.error || result.status !== 0) {
    throw new Error('F2W build failed at ' + file + ': ' +
      (result.error?.message || result.signal || result.status));
  }
};
const replaceExactly = (text, before, after, label) => {
  const count = text.split(before).length - 1;
  assert.equal(count, 1, label + ' expected one match, got ' + count);
  return text.replace(before, () => after);
};
const extractEmbeddedEditor = (html) => {
  const marker = html.indexOf('window.AstralOfflineEmbeddedEditor');
  assert.ok(marker >= 0, 'embedded editor marker missing');
  const start = html.indexOf('atob("', marker);
  assert.ok(start >= 0, 'embedded editor payload missing');
  const valueStart = start + 6;
  const end = html.indexOf('"', valueStart);
  assert.ok(end > valueStart, 'embedded editor payload is malformed');
  const encoded = html.slice(valueStart, end);
  assert.match(encoded, /^[A-Za-z0-9+/=]+$/);
  return Buffer.from(encoded, 'base64').toString('utf8');
};
const patchImportMap = (html) => {
  const re = /<script type="importmap">([\s\S]*?)<\/script>/;
  const match = html.match(re);
  assert.ok(match, 'reactor import map missing');
  const map = JSON.parse(match[1]);
  const key = Object.keys(map.imports || {}).find(k =>
    k.endsWith('/cp-r2/transfer-reactor.mjs'));
  assert.ok(key, 'CP-R2 reactor transfer module missing');
  const data = map.imports[key];
  assert.ok(typeof data === 'string' && data.startsWith('data:text/javascript;base64,'),
    'CP-R2 transfer module is not embedded');
  let code = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64').toString('utf8');
  code = replaceExactly(code, "const url='/suunnittelupoyta/?",
    "const url='/f2w/suunnittelupoyta/?", 'CP-R2 desk route');
  map.imports[key] = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  return html.replace(re, '<script type="importmap">' + JSON.stringify(map) + '</script>');
};

const restoreTransferStorage = (html, label) => {
  const re = /<script type="importmap">([\s\S]*?)<\/script>/;
  const match = html.match(re);
  assert.ok(match, label + ' import map missing');
  const map = JSON.parse(match[1]);
  let changed = 0;
  for (const [key, value] of Object.entries(map.imports || {})) {
    if (!key.includes('/cp-r2/')) continue;
    if (typeof value !== 'string' || !value.startsWith('data:text/javascript;base64,')) continue;
    const prefix = 'data:text/javascript;base64,';
    const code = Buffer.from(value.slice(prefix.length), 'base64').toString('utf8');
    const restored = code.replaceAll('window.__ASTRAL_TRANSFER_STORAGE', 'sessionStorage');
    if (restored !== code) {
      map.imports[key] = prefix + Buffer.from(restored).toString('base64');
      changed++;
    }
  }
  assert.ok(changed > 0, label + ' CP-R2 session storage adapter was not found');
  return html.replace(re, '<script type="importmap">' + JSON.stringify(map) + '</script>');
};

const verifyTransferStorage = (html, label) => {
  const match = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(match, label + ' import map missing');
  const map = JSON.parse(match[1]);
  const moduleCode = (suffix) => {
    const key = Object.keys(map.imports || {}).find(k => k.endsWith(suffix));
    assert.ok(key, label + ' missing ' + suffix);
    const value = map.imports[key];
    assert.ok(typeof value === 'string' && value.startsWith('data:text/javascript;base64,'));
    return Buffer.from(value.slice(value.indexOf(',') + 1), 'base64').toString('utf8');
  };
  const reactorTransfer = moduleCode('/cp-r2/transfer-reactor.mjs');
  const deskTransfer = moduleCode('/cp-r2/transfer-chalkboard.mjs');
  return reactorTransfer.includes('storage:sessionStorage') &&
    deskTransfer.includes('storage:sessionStorage') &&
    !reactorTransfer.includes('window.__ASTRAL_TRANSFER_STORAGE') &&
    !deskTransfer.includes('window.__ASTRAL_TRANSFER_STORAGE');
};

try {
  fs.cpSync(source, workSource, {recursive:true});
  run('build.cjs');
  run('qa-final.cjs');

  const qaPath = path.join(workDist, 'qa01c4d-result.json');
  assert.ok(fs.existsSync(qaPath), 'QA01c4d report missing');
  const qa = JSON.parse(fs.readFileSync(qaPath, 'utf8'));
  assert.ok(Array.isArray(qa.tests) && qa.tests.length > 0, 'QA01c4d tests missing');
  assert.ok(qa.tests.every(t => t.pass === true), 'QA01c4d contains a failed test');

  let reactor = fs.readFileSync(path.join(workDist, 'reaktori', 'index.html'), 'utf8');
  const offlinePath = path.join(workDist, 'Astral-QA01c4d.html');
  let offline = fs.readFileSync(offlinePath, 'utf8');
  let editor = extractEmbeddedEditor(offline);
  const entryPath = path.join(workSource, 'recovered', 'astral-entry-20261117.js');
  let entry = fs.readFileSync(entryPath, 'utf8');
  assert.ok(!entry.includes('</script'), 'entry script cannot be safely inlined');

  entry = replaceExactly(entry, "const DESK='/suunnittelupoyta/'",
    "const DESK='/f2w/suunnittelupoyta/'", 'F2P desk route');
  entry = replaceExactly(entry, "dest=new URL('/',location.origin)",
    "dest=new URL('/f2w/reaktori/',location.origin)", 'F2X reactor route');
  editor = replaceExactly(editor,
    "new URL('ASTRAL_F2W_REAKTORI_PUPU_NATIVE_2026-11-16.html',location.href)",
    "new URL('/f2w/reaktori/',location.origin)", 'F2X editor route');
  if (editor.includes('<script type="importmap">')) {
    editor = restoreTransferStorage(editor, 'editor');
  } else {
    editor = editor.replaceAll('src="/cp-r2/', 'src="/f2w/cp-r2/');
  }
  reactor = replaceExactly(reactor, '</body>',
    '<script>' + entry + '</script></body>', 'reactor entry injection');

  fs.rmSync(output, {recursive:true, force:true});
  fs.mkdirSync(path.join(output, 'reaktori'), {recursive:true});
  fs.mkdirSync(path.join(output, 'suunnittelupoyta'), {recursive:true});
  fs.cpSync(workDist, output, {recursive:true});
  fs.cpSync(path.join(workSource, 'recovered', 'suunnittelupoyta'),
    path.join(output, 'suunnittelupoyta'), {recursive:true});
  fs.cpSync(path.join(workSource, 'recovered', 'cp-r2'),
    path.join(output, 'cp-r2'), {recursive:true});
  fs.writeFileSync(path.join(output, 'reaktori', 'index.html'), reactor);
  fs.writeFileSync(path.join(output, 'suunnittelupoyta', 'index.html'), editor);
  fs.writeFileSync(path.join(output, 'Astral-QA01c4d.html'), offline);

  const landing = [
    '<!doctype html>',
    '<html lang="fi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>ASTRAL F2W – 3D-siirtotesti</title>',
    '<style>:root{color-scheme:dark;font:16px/1.5 system-ui;background:#081525;color:#f2f7fb}body{max-width:760px;margin:0 auto;padding:24px}a{display:block;padding:14px;margin:10px 0;border:1px solid #6396ad;border-radius:10px;background:#123047;color:#eafaff;text-decoration:none}small{color:#c5d5e0}.warning{padding:14px;border:1px solid #c69b62;border-radius:10px;background:#202b39}</style>',
    '</head><body>',
    '<h1>ASTRAL F2W – 3D-siirtotesti</h1>',
    '<p>Erillinen testireitti nykyisen Astralin preview-julkaisussa. Tuotantoversio ei muutu.</p>',
    '<a href="/f2w/suunnittelupoyta/">Avaa 3D-liitutaulu ja siirrä luonnos reaktoriin</a>',
    '<a href="/f2w/reaktori/">Avaa 3D-reaktori ja suunnittelun esikatselu</a>',
    '<a href="/f2w/Astral-QA01c4d.html" download>Lataa offline-reaktorin HTML-testi</a>',
    '<a href="/f2w/qa01c4d-result.json">Avaa laskennan QA01c4d-testiraportti</a>',
    '<div class="warning"><strong>Testiversio – ei tuotanto.</strong><p>F2W:n 3D-luonnos on katselunäkymä. Siirto ei kirjoita reaktorin fysiikkaan, ratkaisimelle tai palvelintallennukseen. Offline-käytössä käytä 3D-JSON-vientiä ja -tuontia.</p></div>',
    '<p><small>Automaattiset lähde-, eheys- ja syntaksitarkistukset on ajettu. Selaimen välilehtien välistä siirtoa ja fyysistä Android-laitetta ei ole vielä varmennettu.</small></p>',
    '</body></html>'
  ].join('\n');
  fs.writeFileSync(path.join(output, 'index.html'), landing);

  const report = {
    checkpoint: 'F2W-PORT-01',
    branch,
    target: 'isolated /f2w/ preview route in the existing Astral Vercel project',
    source: {
      reactorSha1: crypto.createHash('sha1').update(Buffer.concat(
        JSON.parse(fs.readFileSync(path.join(workSource, 'manifest.json'), 'utf8')).chunks
          .map(x => fs.readFileSync(path.join(workSource, x.file)))
      )).digest('hex'),
      editorSha1: crypto.createHash('sha1').update(
        fs.readFileSync(path.join(workSource, 'recovered', 'suunnittelupoyta', 'index.html'))
      ).digest('hex'),
      entrySha1: crypto.createHash('sha1').update(
        fs.readFileSync(entryPath)
      ).digest('hex')
    },
    qa01c4d: {tests: qa.tests, passed: qa.tests.filter(t=>t.pass).length},
    integrationChecks: {
      reactorViewerInjected: reactor.includes('window.AstralF2VReactor'),
      deskBridgePresent: editor.includes('window.AstralF2VDesk'),
      f2xSameOriginProtocol: editor.includes('ASTRAL_F2X_DESIGN_TRANSFER_V1') &&
        editor.includes('ev.source!==pending.win') && entry.includes('ev.source!==window.opener'),
      f2xDestination: editor.includes("new URL('/f2w/reaktori/',location.origin)") &&
        entry.includes("dest=new URL('/f2w/reaktori/',location.origin)"),
      reactorToDeskRoute: entry.includes("const DESK='/f2w/suunnittelupoyta/'"),
      deskFreeAimAssetPresent: fs.existsSync(path.join(output, 'suunnittelupoyta', 'astral-f2x-freeaim.js')),
      cpR2AssetsPresent: fs.existsSync(path.join(output, 'cp-r2', 'board-importer.mjs')) &&
        fs.existsSync(path.join(output, 'cp-r2', 'transfer-chalkboard.mjs')),
      offlineJsonFallback: offline.includes('window.ASTRAL_OFFLINE=true') &&
        editor.includes('ASTRAL_F2X_DESIGN_TRANSFER_V1')
    },
    notVerified: ['real browser round-trip between tabs','physical Android/WebGL interaction','GPU-specific behavior'],
    productionChanged: false
  };
  assert.ok(Object.values(report.integrationChecks).every(Boolean),
    'F2W integration contract check failed: ' + JSON.stringify(report.integrationChecks));
  fs.writeFileSync(path.join(output, 'f2w-port-report.json'), JSON.stringify(report, null, 2));
  console.log('F2W-PORT-01 PASS ' + JSON.stringify({
    qaTests: report.qa01c4d.passed,
    integrationChecks: report.integrationChecks,
    reactorBytes: Buffer.byteLength(reactor),
    editorBytes: Buffer.byteLength(editor),
    offlineBytes: Buffer.byteLength(offline)
  }));
} finally {
  fs.rmSync(work, {recursive:true, force:true});
}
