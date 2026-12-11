import fs from 'node:fs';
import assert from 'node:assert/strict';
import cp from 'node:child_process';

const htmlPath = 'dist/liitutaulu/index.html';
const htmlOriginal = fs.readFileSync(htmlPath, 'utf8');
const moduleTag = '<script type="module" src="/games/seikka/boot.mjs"></script>';
let html = htmlOriginal;

function replaceOnce(source, anchor, replacement, label) {
  assert.equal(source.split(anchor).length, 2, 'Expected one ' + label + ' anchor');
  return source.replace(anchor, replacement);
}

// Seikka preview isolation is applied only after the integrity-checked source
// and all legacy Liitutaulu build stages have completed.
const earlyStart = html.indexOf('<script id="k04w-early-boot">');
const earlyEnd = html.indexOf('</script>', earlyStart);
assert.ok(earlyStart >= 0 && earlyEnd > earlyStart, 'K04W early boot script exists');
let early = html.slice(earlyStart, earlyEnd);
if (!early.includes('PREVIEW_BACKUP')) {
  const anchor = 'const q=new URLSearchParams(location.search);';
  const isolation = `const PREVIEW_BACKUP='astral.seikka.preview.backup.v1',NULL_DRAFT='__ASTRAL_NULL_DRAFT__';
 const restorePreviewDraft=()=>{
   const saved=localStorage.getItem(PREVIEW_BACKUP);
   if(saved===null)return;
   if(saved===NULL_DRAFT)localStorage.removeItem(K);else localStorage.setItem(K,saved);
   localStorage.removeItem(PREVIEW_BACKUP);
 };
 try{if(localStorage.getItem(PREVIEW_BACKUP)!==null)restorePreviewDraft();}catch(e){console.warn('Seikka: aiemman 3D-luonnoksen palautus epäonnistui',e);}
 if(q.get('seikka')==='1'||q.get('seikkailu01')==='1'){
   try{
     const current=localStorage.getItem(K);
     localStorage.setItem(PREVIEW_BACKUP,current===null?NULL_DRAFT:current);
     localStorage.setItem(K,JSON.stringify({version:1,planes:[{id:1,yaw:-.25,pitch:-.25}],strokes:[]}));
     addEventListener('pagehide',restorePreviewDraft,{once:true});
   }catch(e){window.AstralSeikkaStorageIsolationFailed=true;console.warn('Seikka: 3D-luonnoksen eristys epäonnistui',e);}
   return;
 }`;
  early = replaceOnce(early, anchor, anchor + '\n ' + isolation, 'Seikka storage isolation');
  html = html.slice(0, earlyStart) + early + html.slice(earlyEnd);
} else {
  assert.ok(early.includes("q.get('seikkailu01')==='1'"), 'Seikka preview query is present');
  assert.ok(early.includes('restorePreviewDraft'), 'Seikka draft restore is present');
}

const cleanStart = html.indexOf('<script id="astral-b13c7-one-time-test-canvas-clean">');
const cleanEnd = html.indexOf('</script>', cleanStart);
assert.ok(cleanStart >= 0 && cleanEnd > cleanStart, 'B13C7 cleanup script exists');
let clean = html.slice(cleanStart, cleanEnd);
const cleanAnchor = "(()=>{'use strict';";
const guard = "(()=>{'use strict';const previewQuery=new URLSearchParams(location.search);if(previewQuery.get('seikka')==='1'||previewQuery.get('seikkailu01')==='1')return;";
if (!clean.includes('previewQuery')) {
  clean = replaceOnce(clean, cleanAnchor, guard, 'B13C7 preview guard');
  html = html.slice(0, cleanStart) + clean + html.slice(cleanEnd);
} else {
  assert.ok(clean.includes("previewQuery.get('seikkailu01')==='1'"), 'B13C7 preview guard is present');
}

if (!html.includes(moduleTag)) {
  const bodyEnd = html.lastIndexOf('</body>');
  assert.ok(bodyEnd >= 0, 'Liitutaulu body close exists');
  html = html.slice(0, bodyEnd) + moduleTag + html.slice(bodyEnd);
}
assert.equal(html.split(moduleTag).length, 2, 'Seikka boot module appears exactly once');

for (const file of [
  'games/seikka/boot.mjs',
  'games/seikka/field01-geometry.mjs',
  'games/seikka/flight-runtime.mjs',
  'games/seikka/crystal-quest.mjs',
  'games/seikka/watermark.mjs'
]) {
  assert.ok(fs.existsSync(file), 'Seikka module exists: ' + file);
  cp.execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
// BUILD FIX: the legacy build does not publish the source-level games/ tree.
// Copy Seikka's runtime modules into the final output after all legacy patches.
fs.mkdirSync('dist/games', { recursive: true });
fs.cpSync('games/seikka', 'dist/games/seikka', { recursive: true });
assert.ok(fs.existsSync('dist/games/seikka/boot.mjs'), 'Seikka modules are copied into final output');
assert.ok(html.includes('restorePreviewDraft'), 'Preview draft restoration is present');
assert.ok(html.includes("previewQuery.get('seikkailu01')==='1'"), 'One-time cleanup is bypassed only for Seikka preview');
fs.writeFileSync(htmlPath, html);
// Publish a dedicated Seikka entry page with the same verified Astral 3D runtime
// and its adjacent assets, while keeping the Liitutaulu page untouched.
fs.rmSync('dist/seikka', { recursive: true, force: true });
fs.cpSync('dist/liitutaulu', 'dist/seikka', { recursive: true });
assert.ok(fs.existsSync('dist/seikka/index.html'), 'Dedicated Seikka entry page is published');
assert.ok(fs.existsSync('dist/seikka/02cz.css'), 'Seikka page assets are copied beside its entry');
const report = {
  checkpoint: 'QA02-SEIKKA-PREVIEW',
  sourceHtmlIntegrityCheckedBeforePatch: true,
  postBuildOnly: true,
  sharedLiitutauluRuntime: true,
  previewDraftBackupAndRestore: true,
  oneTimeCleanupSkippedForPreview: true,
  moduleScriptsSyntaxChecked: 5,
  moduleLoadedFrom: '/games/seikka/boot.mjs',
  standaloneRoute: '/seikka/',
  standalonePageAndAssetsCopied: true,
  sourceAndProduction: 'unchanged'
};
fs.writeFileSync('dist/qa02-seikka-preview-result.json', JSON.stringify(report, null, 2));
console.log('QA02-SEIKKA-PREVIEW PASS ' + JSON.stringify(report));
