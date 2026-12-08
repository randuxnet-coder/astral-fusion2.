// PUPU-INTEGRATION01 — narrow build integration; this script never deploys.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const source='board-source/board/',out='dist/';
const modules=['liitutaulu/pupu-skeleton01.js','liitutaulu/pupu-rig02.js','liitutaulu/pupu-body03.js','liitutaulu/pupu-animation01.js','liitutaulu/pupu-animation22.js','liitutaulu/pupu-underground23.js','liitutaulu/pupu-material04.js','liitutaulu/pupu-skin05.js','liitutaulu/pupu-skin06.js','liitutaulu/pupu-texture07.js','liitutaulu/d16zr-rabbit-character.js','liitutaulu/d16zs-fox-character.js','liitutaulu/d17sa-snake-character.js','liitutaulu/d17tb-character-textures.js','liitutaulu/d17tc-character-handoff.js','liitutaulu/dragon-joints.js','liitutaulu/dragon-character-export.js'];
const game=['pupupeli/index.html','pupupeli/game.css','pupupeli/game.js'];
const shared=['games/astral-chase/dragon-animation-runtime.mjs','games/astral-chase/shared-character-bridge.mjs','games/astral-chase/rabbit-character.mjs','games/astral-chase/rabbit-rig.mjs','games/astral-chase/fox-character.mjs','games/astral-chase/fox-rig.mjs','games/astral-chase/snake-character.mjs','games/astral-chase/snake-rig.mjs','games/astral-chase/cave-encounter.mjs','games/astral-chase/actor-simulation.mjs','games/astral-chase/dragon-character-package.mjs','games/astral-chase/dragon-mesh-renderer.mjs','games/astral-chase/dragon-renderer-bridge.mjs','games/astral-chase/shared-character-contract.mjs','games/astral-chase/shared-object-catalog.mjs','games/astral-chase/shared-object-registry.mjs','games/astral-chase/pupu-shared-mesh-candidate.mjs','games/astral-chase/pupu-shared-mesh-runtime.mjs','games/astral-chase/fox-gallery-audit.mjs','games/astral-chase/fox-gallery-mesh.mjs','games/astral-chase/fox-shared-character-adapter.mjs','games/astral-chase/fox-procedural-animation.mjs','games/astral-chase/shared-character-animation-runtime.mjs','games/astral-chase/shared-character-animation-bridge.mjs','games/astral-chase/pupu-shared-animation-adapter.mjs','games/astral-chase/pupupeli-reactor-coordinate-map.mjs','games/astral-chase/snake-shared-animation-adapter.mjs'];
const staticAssets=['games/astral-chase/dragon-default-packet.gz.b64'];
for(const rel of [...modules,...game]){const from=path.join(source,rel),to=path.join(out,rel.startsWith('pupupeli/')?'astral-chase/'+rel.slice('pupupeli/'.length):rel);assert.ok(fs.existsSync(from),'Missing PUPU source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
for(const rel of shared){const from=rel,to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing shared character source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
for(const rel of staticAssets){const from=rel,to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing static character asset: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);assert.ok(fs.statSync(to).size>1000,'Static character asset is empty: '+rel);}

// Public-facing name and URL are Astral Chase; legacy folder names remain internal only.
const publicHtmlPath=path.join(out,'astral-chase/index.html');
let publicHtml=fs.readFileSync(publicHtmlPath,'utf8').replace('<title>Astral · Pupupeli</title>','<title>Astral · Astral Chase</title>').replace('aria-label="Pupupeli"','aria-label="Astral Chase"').replace('Kolmiulotteinen pupupelin maailma','Astral Chasen 3D-maailma');
fs.writeFileSync(publicHtmlPath,publicHtml);
const publicGamePath=path.join(out,'astral-chase/game.js');
fs.writeFileSync(publicGamePath,fs.readFileSync(publicGamePath,'utf8')); // Keep internal identifiers intact; UI labels are already branded in the HTML.
assert.ok(!publicHtml.includes('Pupupeli'),'Legacy Pupupeli name leaked into public game HTML');
assert.ok(!publicHtml.includes('Pupupeli'),'Legacy Pupupeli name leaked into public game HTML');
assert.ok(publicHtml.includes('Astral Chase'),'Public game title is not Astral Chase');

for(const rel of [...modules,'pupupeli/game.js',...shared]){const target=rel==='pupupeli/game.js'?path.join(out,'astral-chase/game.js'):path.join(out,rel);assert.ok(fs.statSync(target).size>100,'Empty runtime asset: '+rel);execFileSync(process.execPath,['--check',target],{stdio:'pipe'});}
const animationTests=['pupu-animation01.test.cjs','pupu-game09.test.cjs','games/astral-chase/shared-character-animation-bridge.test.mjs','games/astral-chase/pupu-shared-animation-adapter.test.mjs','games/astral-chase/pupupeli-reactor-coordinate-map.test.mjs','games/astral-chase/snake-shared-animation-adapter.test.mjs','pupu-game09.test.cjs','games/astral-chase/dragon-renderer-bridge.test.mjs','games/astral-chase/dragon-animation-runtime.test.mjs','games/astral-chase/pupupeli-dragon-default.test.mjs','games/astral-chase/fox-shared-character-adapter.test.mjs'];
execFileSync(process.execPath,['--test',...animationTests],{stdio:'inherit'});
const reactorOverlayRoot='reactor-source/overlays/astral-shared-renderer/';
const reactorManifest=JSON.parse(fs.readFileSync(path.join(reactorOverlayRoot,'manifest.json'),'utf8'));
const reactorParts=reactorManifest.chunks.map(chunk=>{
 const data=fs.readFileSync(path.join(reactorOverlayRoot,chunk.file));
 const rawHash=crypto.createHash('sha1').update(data).digest('hex');
 assert.equal(rawHash,chunk.sha,'Reactor source chunk SHA mismatch: '+chunk.file);
 assert.equal(data.length,chunk.size,'Reactor source chunk size mismatch: '+chunk.file);
 return data;
});
const reactorSource=Buffer.concat(reactorParts);
assert.equal(reactorSource.length,reactorManifest.reactorBytes,'Reactor source byte count mismatch');
assert.equal(crypto.createHash('sha1').update(reactorSource).digest('hex'),reactorManifest.reactorSha,'Reactor source SHA mismatch');
let reactorHtml=reactorSource.toString('utf8');
// Astral Chase needs the original WebGL context, not the Reaktor chamber scene or controls.
// In embedded mode, hide every Reaktor DOM control (including controls injected later)
// while keeping the original canvas visible; the shared renderer draws only game characters.
const renderOnlyAnchor='gl.uniform3fv(locations.eye,new Float32Array(c.eye));const cycleOpening=';
const renderOnlyPatch='gl.uniform3fv(locations.eye,new Float32Array(c.eye));if(astralEmbeddedMode){document.body.classList.add(\'astral-game-embed\');if(!document.getElementById(\'astral-game-embed-style\')){const style=document.createElement(\'style\');style.id=\'astral-game-embed-style\';style.textContent=\'body.astral-game-embed *{visibility:hidden!important;pointer-events:none!important}body.astral-game-embed #reactor-3d-canvas-v0130{visibility:visible!important;pointer-events:auto!important}\';document.head.appendChild(style);}if(!window.__astralGameEmbedObserver){const hideGameChrome=()=>{for(const element of document.body.querySelectorAll("*")){if(element.id==="reactor-3d-canvas-v0130"||element.tagName==="SCRIPT"||element.tagName==="STYLE")continue;if(element.style.getPropertyValue("visibility")!=="hidden"||element.style.getPropertyPriority("visibility")!=="important")element.style.setProperty("visibility","hidden","important");if(element.style.getPropertyValue("pointer-events")!=="none"||element.style.getPropertyPriority("pointer-events")!=="important")element.style.setProperty("pointer-events","none","important");}const gameCanvas=document.getElementById("reactor-3d-canvas-v0130");if(gameCanvas){gameCanvas.style.setProperty("visibility","visible","important");gameCanvas.style.setProperty("pointer-events","auto","important");}};hideGameChrome();const observer=new MutationObserver(hideGameChrome);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["style","class"]});window.__astralGameEmbedObserver=observer;}gl.clearColor(0.008,0.025,0.055,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enableVertexAttribArray(locations.pos);gl.enableVertexAttribArray(locations.normal);gl.uniform3fv(locations.plantPivot,new Float32Array([0,0,0]));gl.uniform3fv(locations.cp241SpinAxis,new Float32Array([0,1,0]));drawSharedAnimationFrames();return;}const cycleOpening=';
assert.equal(reactorHtml.split(renderOnlyAnchor).length,2,'Embedded render-only insertion point must occur exactly once');
reactorHtml=reactorHtml.replace(renderOnlyAnchor,renderOnlyPatch);
assert.ok(reactorHtml.includes("document.body.classList.add('astral-game-embed')"),'Embedded game-only DOM isolation missing');
assert.ok(reactorHtml.includes('body.astral-game-embed *{visibility:hidden!important;pointer-events:none!important}'),'Reactor controls are not hidden in embedded game mode');
assert.ok(reactorHtml.includes('body.astral-game-embed #reactor-3d-canvas-v0130{visibility:visible!important;pointer-events:auto!important}'),'Shared WebGL canvas is not retained in embedded game mode');
assert.ok(reactorHtml.includes("if(astralEmbeddedMode){document.body.classList.add('astral-game-embed');"),'Embedded render-only branch missing');
const reactorScript=reactorHtml.match(/<script id="reactor-webgl-3d-v0131">([\s\S]*?)<\/script>/);
assert.ok(reactorScript,'Original reactor renderer script missing');
const reactorCheck='dist/qa-reactor-renderer-check.js';
fs.writeFileSync(reactorCheck,reactorScript[1]);
execFileSync(process.execPath,['--check',reactorCheck],{stdio:'pipe'});
fs.unlinkSync(reactorCheck);
for(const marker of ['AstralSharedAnimationSceneV1','drawSharedAnimationFrames();f2wDraw();','setPose:pose=>',"get('astralEmbedded')==='PUPUPELI'"])assert.ok(reactorHtml.includes(marker),'Reactor integration marker missing: '+marker);
assert.ok(reactorHtml.includes("if(astralEmbeddedMode){document.body.classList.add('astral-game-embed');"),'Reactor embedded render-only mode missing');
assert.ok(reactorHtml.includes('gl.clearColor(0.008,0.025,0.055,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enableVertexAttribArray(locations.pos);gl.enableVertexAttribArray(locations.normal);gl.uniform3fv(locations.plantPivot,new Float32Array([0,0,0]));gl.uniform3fv(locations.cp241SpinAxis,new Float32Array([0,1,0]));drawSharedAnimationFrames();return;'),'Embedded game-only render path missing');
// Publish the exact renderer source that was just integrity-checked above.
// Without this copy, /reaktori/ would remain the older build page and the game
// would create a second WebGL context instead of connecting to the shared one.
const reactorOutput=path.join(out,'reaktori/index.html');
assert.ok(fs.existsSync(reactorOutput),'Built reactor page missing before shared-renderer overlay');
fs.writeFileSync(reactorOutput,reactorHtml);
const publishedReactorHtml=fs.readFileSync(reactorOutput,'utf8');
for(const marker of ['AstralSharedAnimationSceneV1','drawSharedAnimationFrames();f2wDraw();','setPose:pose=>',"get('astralEmbedded')==='PUPUPELI'"])assert.ok(publishedReactorHtml.includes(marker),'Published reactor integration marker missing: '+marker);

// The direct-edit handoff requires all editable character adapters.
const boardHtml=fs.readFileSync(path.join(out,'liitutaulu/index.html'),'utf8');
for(const rel of ['d16zr-rabbit-character.js','d16zs-fox-character.js','d17sa-snake-character.js','d17tb-character-textures.js','d17tc-character-handoff.js','dragon-joints.js','dragon-character-export.js'])assert.ok(boardHtml.includes('./'+rel),'Liitutaulu HTML does not load '+rel);
const board3dPath=path.join(out,'liitutaulu/02cz-3d.js');
let board3d=fs.readFileSync(board3dPath,'utf8');
const actorGeometryFn="  function actorGeometry(id){\n    const entity=resolve(id);if(!entity)return [];\n    return entity.indices.slice(0,100).map(index=>{\n      const source=strokes[index];\n      return {...source,\n        points:Array.isArray(source.points)?source.points.map(point=>point.slice()):[],\n        edges:Array.isArray(source.edges)?source.edges.map(edge=>edge.slice()):[],\n        skin:source.skin&&typeof source.skin==='object'?{...source.skin,faces:Array.isArray(source.skin.faces)?source.skin.faces.map(face=>face.slice()):source.skin.faces}:source.skin\n      };\n    });\n  }\n";
const selectAnchor='  function selectActor(id){';
assert.equal(board3d.split(selectAnchor).length,2,'Liitutaulu actor geometry insertion point must occur exactly once');
assert.ok(!board3d.includes('function actorGeometry(id){'),'Unexpected duplicate actorGeometry implementation');
board3d=board3d.replace(selectAnchor,actorGeometryFn+selectAnchor);
const apiAnchor='actorParts,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter';
assert.equal(board3d.split(apiAnchor).length,2,'Liitutaulu animation bridge API insertion point must occur exactly once');
board3d=board3d.replace(apiAnchor,'actorParts,actorGeometry,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter');
const characterInsertAnchor="    const items=window.AstralCity.geometry(parts,label);";
const characterInsertMetadata="\n    for(let i=0;i<Math.min(parts.length,items.length);i++){\n      const source=parts[i],target=items[i];if(!source||!target)continue;\n      for(const key of ['sourceId','sourceCharacterId','libraryModel','jointName','parentJoint','material','editable'])\n        if(source[key]!==undefined)target[key]=source[key];\n    }";
const characterInsertAt=board3d.indexOf(characterInsertAnchor);
assert.ok(characterInsertAt>=0,'Character insertion metadata anchor is missing');
board3d=board3d.slice(0,characterInsertAt)+board3d.slice(characterInsertAt).replace(characterInsertAnchor,characterInsertAnchor+characterInsertMetadata);
const dragonInsertStart=board3d.indexOf('  function insertDragonParts(parts){');
assert.ok(dragonInsertStart>=0,'Dragon packet insertion function missing');
const dragonInsertCharacter=board3d.indexOf('  function insertCharacter(parts,label){',dragonInsertStart);
assert.ok(dragonInsertCharacter>dragonInsertStart,'Dragon packet insertion export point missing');
board3d=board3d.slice(0,dragonInsertCharacter)+'  window.AstralInsertDragonPartsD04=insertDragonParts;\n'+board3d.slice(dragonInsertCharacter);
assert.equal(board3d.split('insertParts:insertDragonParts').length,2,'Dragon insertion callback anchor must occur exactly once');
board3d=board3d.replace('insertParts:insertDragonParts','insertParts:window.AstralInsertDragonPartsD04');
assert.ok(board3d.includes('window.AstralInsertDragonPartsD04=insertDragonParts;'),'Dragon packet insertion callback is not exported');
assert.ok(board3d.includes('function actorGeometry(id){'),'Editable actor geometry API missing');
assert.ok(board3d.includes('actorParts,actorGeometry,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter'),'Editable actor geometry API is not exported');
fs.writeFileSync(board3dPath,board3d);
execFileSync(process.execPath,['--check',board3dPath],{stdio:'pipe'});

for(const rel of ['dragon-joints.js','dragon-character-export.js','d17tc-character-handoff.js','d16zr-rabbit-character.js'])assert.ok(boardHtml.includes('./'+rel),'Liitutaulu HTML does not load '+rel);
const previewHtml=fs.readFileSync(path.join(source,'pupupeli/pupu-candidate-preview.html'),'utf8');
const previewModule=previewHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(previewModule,'Pupu candidate preview module missing');
execFileSync(process.execPath,['--check','--input-type=module'],{input:previewModule[1],stdio:'pipe'});
assert.ok(previewHtml.includes('/games/astral-chase/pupu-shared-mesh-candidate.mjs'));
const gameHtml=fs.readFileSync(path.join(out,'astral-chase/index.html'),'utf8');
const gameJs=fs.readFileSync(path.join(out,'astral-chase/game.js'),'utf8');
assert.ok(gameHtml.includes('data-character="dragon"'),'Pupupeli dragon selector missing');
assert.ok(gameJs.includes('/games/astral-chase/dragon-default-packet.gz.b64'),'Built-in native dragon default packet loader missing');
assert.ok(fs.existsSync(path.join(out,'games/astral-chase/dragon-default-packet.gz.b64')),'Built-in native dragon packet missing from preview output');
assert.ok(gameJs.includes('uploadPupuRuntimeMeshes')&&gameJs.includes('updatePupuRuntimeMeshes'),'Pupupeli live shared Pupu mesh runtime missing');
assert.ok(gameJs.includes('/games/astral-chase/shared-character-animation-bridge.mjs'),'Pupupeli shared animation bridge missing');
assert.ok(gameJs.includes('/games/astral-chase/pupu-shared-animation-adapter.mjs'),'Pupu shared animation adapter missing');
assert.ok(gameJs.includes('/games/astral-chase/pupupeli-reactor-coordinate-map.mjs'),'Pupupeli reactor coordinate map missing');
assert.ok(gameJs.includes('/games/astral-chase/snake-shared-animation-adapter.mjs')&&gameJs.includes("characterId:'astral-snake'"),'Snake shared animation runtime integration missing');
assert.ok(gameJs.includes('reactorRendererConnected=await waitForOriginalRenderer()')&&gameJs.includes('const gl=reactorRendererConnected?null:canvas.getContext(\'webgl\''),'Pupupeli must wait for the original renderer before creating a fallback WebGL context');
assert.ok(!gameJs.includes('WEBGL_lose_context'),'Pupupeli must not create and later discard a parallel WebGL context');
assert.ok(gameHtml.includes('data-astral-reactor-renderer')&&gameHtml.includes('/reaktori/?astralEmbedded=PUPUPELI'),'Original reactor renderer iframe host missing');
for(const rel of ['dragon-character-package.mjs','dragon-mesh-renderer.mjs','dragon-renderer-bridge.mjs','dragon-animation-runtime.mjs','pupu-shared-mesh-candidate.mjs','pupu-shared-mesh-runtime.mjs','shared-character-contract.mjs'])assert.ok(gameJs.includes('/games/astral-chase/'+rel),'Pupupeli does not load '+rel);
const home='dist/index.html',qaOnly=process.env.ASTRAL_QA_BUILD==='1';let homeCard=false;
if(qaOnly){
 assert.ok(fs.existsSync(home),'QA landing page missing');
}else{
 let html=fs.readFileSync(home,'utf8');const marker='<!-- ASTRAL-CHASE-INTEGRATION01 -->';
 const card='<a class="card" href="/astral-chase/"><span class="card-icon" aria-hidden="true">🐉</span><h3>Astral Chase</h3><p class="desc">Ohjaa Astralin 3D-hahmoja yhteisessä pelimaailmassa.</p><span class="cta">Avaa Astral Chase</span></a>';
 if(!html.includes(marker)){const start=html.indexOf('<nav class="choices"'),end=html.indexOf('</nav>',start);assert.ok(start>=0&&end>start,'Home choices navigation missing');html=html.slice(0,end)+marker+'\n '+card+'\n '+html.slice(end);}
 html=html.replace('<h3>Tarot ja pupu</h3><p class="desc">Tutustu Astralin erilliseen Tarot-kokonaisuuteen.</p>','<h3>Tarot</h3><p class="desc">Tutustu Astralin Tarot-kokonaisuuteen.</p>');
 fs.writeFileSync(home,html);assert.equal(html.split(marker).length,2);assert.ok(html.includes('href="/astral-chase/"'));homeCard=true;
}
assert.ok(fs.existsSync('dist/astral-chase/index.html'));
console.log('ASTRAL-CHASE-INTEGRATION01 PASS '+JSON.stringify({modules:modules.length,gameFiles:game.length,sharedCharacterFiles:shared.length,staticCharacterAssets:staticAssets.length,dragonRuntimeFiles:5,pupuCandidatePreview:true,dragonSyntaxChecks:true,homeCard,qaOnly,deployment:false}));
