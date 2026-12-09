import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as rabbit from '../../games/astral-chase/rabbit-character.mjs';
import * as bridge from '../../games/astral-chase/shared-character-bridge.mjs';
import * as pupuRuntime from '../../games/astral-chase/pupu-shared-mesh-runtime.mjs';

const source=fs.readFileSync('dist/astral-chase/game.js','utf8');

test('ASTRAL-CHASE-RUNTIME-01 gives free camera priority over swipe controls',()=>{
 const down=source.slice(source.indexOf("canvas.addEventListener('pointerdown'"),source.indexOf("canvas.addEventListener('pointermove'"));
 const move=source.slice(source.indexOf("canvas.addEventListener('pointermove'"),source.indexOf("const endPointer"));
 assert.match(down,/if\(st\.cameraMode==='free'\)\{[\s\S]*?return;\}if\(st\.controlMode==='swipe'\)/);
 assert.match(move,/if\(st\.cameraMode==='free'&&gesture&&!gesture\.swipe\)[\s\S]*?return;\}if\(gesture\?\.swipe\)/);
});

test('ASTRAL-CHASE-RUNTIME-02 uses the authored articulated rabbit for the default game model',()=>{
 assert.match(source,/else if\(characterDefaults\.rabbit\?\.length>=30\)\{[\s\S]*?buildPupuBodyFromLibraryParts\(characterDefaults\.rabbit\)/);
 assert.match(source,/runtime:astral-rabbit-character-default/);
 assert.match(source,/character==='rabbit'&&characterDefaults\.rabbit\?\.length>=30\?characterDefaults\.rabbit/);
});


test('ASTRAL-CHASE-RUNTIME-03 ignores only the stale auto-generated PUPU-01-07 mesh cache',()=>{
 assert.match(source,/if\(saved\.ok&&saved\.packet\?\.source\?\.checksum!==['"]runtime:PUPU-01-07['"]\)/);
 assert.match(source,/if\(!saved\.ok\|\|saved\.packet\?\.source\?\.checksum===['"]runtime:PUPU-01-07['"]\)return false/);
 assert.match(source,/sourceChecksum='runtime:astral-rabbit-character-default'/);
 assert.match(source,/sourceChecksum='runtime:liitutaulu-rabbit-library'/);
});

test('ASTRAL-CHASE-RUNTIME-04 builds a full-scale native rabbit body with stable XYZ proportions and rig identity',()=>{
 const strokes=rabbit.toLiitutauluStrokes();
 const packet={schema:'astral.character.library.rabbit.v1',strokes};
 const converted=bridge.toGameCharacterParts(packet,'rabbit');
 assert.equal(converted.ok,true,converted.errors?.join(','));
 assert.ok(converted.parts.length>=30&&converted.parts.length<=60);
 assert.ok(new Set(converted.parts.map(part=>part.jointName)).size>=30);
 assert.ok(converted.parts.every(part=>part.sourceStroke?.jointName&&part.sourceStroke?.sourceId?.startsWith('astral-rabbit-01:')));
 const body=pupuRuntime.buildPupuBodyFromLibraryParts(converted.parts);
 assert.ok(body.surfaceParts.length>=30);
 assert.ok(body.surfaceParts.filter(part=>part.pupuMaterial==='fur').length>=10);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const part of converted.parts){
  for(let axis=0;axis<3;axis++){
   const extent=Math.hypot(...part.basis.map((vector,index)=>vector[axis]*part.radii[index]));
   lo[axis]=Math.min(lo[axis],part.center[axis]-extent);
   hi[axis]=Math.max(hi[axis],part.center[axis]+extent);
  }
 }
 const spans=hi.map((value,axis)=>value-lo[axis]);
 assert.ok(spans[1]>1.45&&spans[1]<1.70,'rabbit height must stay close to 1.55 game units: '+spans[1]);
 assert.ok(spans[0]>.50&&spans[2]>.50,'rabbit must retain meaningful width and depth: '+spans.join(','));
});
