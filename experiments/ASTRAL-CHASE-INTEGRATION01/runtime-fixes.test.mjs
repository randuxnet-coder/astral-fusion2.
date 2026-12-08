import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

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
