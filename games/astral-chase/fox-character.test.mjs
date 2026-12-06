import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import {buildFoxCharacter,toLiitutauluFoxStrokes,FOX_CHARACTER_ID,FOX_CHARACTER_SCHEMA,FOX_LIBRARY_KEY} from "./fox-character.mjs";
import {buildFoxRig} from "./fox-rig.mjs";
const character=buildFoxCharacter({tick:4,pose:"walk"});
assert.equal(character.schema,FOX_CHARACTER_SCHEMA);
assert.equal(character.id,FOX_CHARACTER_ID);
assert.equal(character.name,"Astralin kettu");
assert.equal(character.metadata.editable,true);
assert.equal(character.metadata.rigType,"parented-quadruped-skeleton");
assert.ok(character.rig.length>=45&&character.rig.length<=100,"fox rig must have a detailed but manageable number of joints");
assert.equal(character.metadata.jointCount,character.rig.length);
const names=new Set(character.rig.map(b=>b.name));
assert.equal(names.size,character.rig.length,"joint names must be unique");
for(const bone of character.rig){if(bone.parent)assert.ok(names.has(bone.parent),"every joint parent must exist: "+bone.name)}
for(const required of ["pelvis","spine_lower","spine_mid","chest","chest_ruff","neck","head","muzzle_upper","muzzle_lower","nose","mouth_left","mouth_right","ear_left","ear_right","tail_base","tail_mid","tail_tip","tail_tuft_left","tail_tuft_right","front_paw_left","front_paw_right","hind_paw_left","hind_paw_right"])assert.ok(names.has(required),"missing fox anatomy: "+required);
const idleRig=buildFoxCharacter({tick:4,pose:"idle"}).rig;
const walkRig=buildFoxCharacter({tick:4,pose:"walk"}).rig;
const runRig=buildFoxCharacter({tick:2,pose:"run"}).rig;
const walkAmplitudeRig=buildFoxCharacter({tick:2,pose:"walk"}).rig;
const bone=(rig,name)=>rig.find(item=>item.name===name);
assert.notEqual(bone(walkRig,"upper_front_leg_left").transform.rotation[0],bone(walkRig,"upper_front_leg_right").transform.rotation[0],"left and right front legs must alternate in the trot");
assert.ok(bone(walkRig,"upper_front_leg_left").transform.rotation[0]*bone(walkRig,"thigh_right").transform.rotation[0]>0,"diagonal front/hind legs must swing in the same phase");
assert.equal(bone(idleRig,"upper_front_leg_left").transform.rotation[0],0,"idle front legs must rest");
assert.ok(Math.abs(bone(runRig,"upper_front_leg_left").transform.rotation[0])>Math.abs(bone(walkAmplitudeRig,"upper_front_leg_left").transform.rotation[0]),"run gait must have a larger swing amplitude than walking");
const trotRig=buildFoxCharacter({tick:2,pose:"trot"}).rig;
assert.ok(Math.abs(bone(trotRig,"upper_front_leg_left").transform.rotation[0])>Math.abs(bone(walkAmplitudeRig,"upper_front_leg_left").transform.rotation[0]),"trot must be more energetic than walking");
assert.ok(Math.abs(bone(runRig,"upper_front_leg_left").transform.rotation[0])>Math.abs(bone(trotRig,"upper_front_leg_left").transform.rotation[0]),"running must be more energetic than trotting");
const transitionStart=buildFoxCharacter({tick:2,motionFrom:"idle",motionTo:"run",motionBlend:0}).rig;
const transitionHalf=buildFoxCharacter({tick:2,motionFrom:"idle",motionTo:"run",motionBlend:.5}).rig;
const transitionEnd=buildFoxCharacter({tick:2,motionFrom:"idle",motionTo:"run",motionBlend:1}).rig;
assert.equal(bone(transitionStart,"upper_front_leg_left").transform.rotation[0],bone(idleRig,"upper_front_leg_left").transform.rotation[0],"motion blend zero must preserve idle");
assert.ok(Math.abs(bone(transitionHalf,"upper_front_leg_left").transform.rotation[0])>0&&Math.abs(bone(transitionHalf,"upper_front_leg_left").transform.rotation[0])<Math.abs(bone(transitionEnd,"upper_front_leg_left").transform.rotation[0]),"half blend must smoothly increase the gait");
assert.equal(bone(transitionEnd,"upper_front_leg_left").transform.rotation[0],bone(runRig,"upper_front_leg_left").transform.rotation[0],"motion blend one must reach the requested run");
const stopTransition=buildFoxCharacter({tick:2,motionFrom:"run",motionTo:"idle",motionBlend:.5}).rig;
assert.ok(Math.abs(bone(stopTransition,"upper_front_leg_left").transform.rotation[0])<Math.abs(bone(runRig,"upper_front_leg_left").transform.rotation[0]),"run-to-idle blend must settle the legs");
const smoothHalf=buildFoxCharacter({tick:2,motionFrom:"idle",motionTo:"run",motionBlend:.5}).rig;
assert.ok(Math.abs(bone(smoothHalf,"upper_front_leg_left").transform.rotation[0])>0,"smoothed acceleration must begin moving before full speed");
const turnLeft=buildFoxCharacter({turnDirection:-1}).rig;
const turnRight=buildFoxCharacter({turnDirection:1}).rig;
assert.ok(bone(turnLeft,"root").transform.rotation[1]<0&&bone(turnRight,"root").transform.rotation[1]>0,"fox must turn left and right around the vertical axis");
assert.ok(bone(turnLeft,"spine_mid").transform.rotation[2]>bone(idleRig,"spine_mid").transform.rotation[2],"body must lean gently into a left turn");
assert.ok(bone(turnLeft,"tail_base").transform.rotation[2]<bone(idleRig,"tail_base").transform.rotation[2],"tail must counterbalance a left turn");
const clampedTurn=buildFoxCharacter({turnDirection:8}).rig;
assert.ok(bone(clampedTurn,"root").transform.rotation[1]<=.42,"turn input must be clamped");
const catchAnticipation=buildFoxRig({catchPhase:0});
const catchAirborne=buildFoxRig({catchPhase:.44});
const catchLanding=buildFoxRig({catchPhase:.78});
const catchSettled=buildFoxRig({catchPhase:1});
assert.ok(bone(catchAnticipation,"root").transform.position[1]<bone(idleRig,"root").transform.position[1],"catch animation must begin with a small crouch");
assert.ok(bone(catchAirborne,"root").transform.position[1]>.45,"fox must rise visibly during the catch jump");
assert.ok(bone(catchAirborne,"root").transform.position[2]<0,"catch jump must include a short forward lunge");
assert.ok(bone(catchAirborne,"front_elbow_left").transform.rotation[0]>bone(idleRig,"front_elbow_left").transform.rotation[0],"front legs must tuck during the jump");
assert.ok(bone(catchLanding,"root").transform.position[1]<bone(catchAirborne,"root").transform.position[1],"fox must descend into the landing");
assert.ok(Math.abs(bone(catchSettled,"root").transform.position[1])<.001,"catch animation must finish at the normal standing height");
assert.notEqual(bone(catchAirborne,"tail_base").transform.rotation[0],bone(idleRig,"tail_base").transform.rotation[0],"tail must lift to balance the jump");
assert.notEqual(bone(walkRig,"tail_base").transform.rotation[2],bone(idleRig,"tail_base").transform.rotation[2],"tail must react to gait");
assert.notEqual(bone(walkRig,"head").transform.rotation[0],bone(idleRig,"head").transform.rotation[0],"head must respond subtly to gait");

const eating=buildFoxRig({eatPhase:.5});
const eatingHead=bone(eating,"head"),eatingJaw=bone(eating,"muzzle_lower"),normalHead=bone(idleRig,"head"),normalJaw=bone(idleRig,"muzzle_lower");
assert.ok(eatingHead.transform.rotation[0]>normalHead.transform.rotation[0],"fox must dip its head while eating the snake");
assert.ok(eatingJaw.transform.rotation[0]>normalJaw.transform.rotation[0],"fox must visibly open and chew its jaw");
const eatingCrouch=buildFoxRig({eatPhase:.12});
assert.ok(bone(eatingCrouch,"root").transform.position[1]<bone(idleRig,"root").transform.position[1],"fox must crouch into the eating animation");
const neutralFace=buildFoxCharacter({expression:"neutral"}).rig;
const alertFace=buildFoxCharacter({expression:"alert"}).rig;
const curiousFace=buildFoxCharacter({expression:"curious"}).rig;
const happyFace=buildFoxCharacter({expression:"happy"}).rig;
const cautiousFace=buildFoxCharacter({expression:"cautious"}).rig;
assert.notEqual(bone(alertFace,"ear_left").transform.rotation[2],bone(neutralFace,"ear_left").transform.rotation[2],"alert expression must raise the ears");
assert.notEqual(bone(curiousFace,"ear_left").transform.rotation[2],bone(curiousFace,"ear_right").transform.rotation[2],"curious expression must tilt ears independently");
assert.ok(Math.abs(bone(happyFace,"muzzle_lower").transform.rotation[0])>0,"happy expression must articulate the lower jaw");
assert.notEqual(bone(cautiousFace,"tail_base").transform.rotation[0],bone(neutralFace,"tail_base").transform.rotation[0],"cautious expression must lower the tail");
const foxNoticesSnake=buildFoxRig({tick:24,pose:"idle",expression:"cautious",soundDirection:1,facingYaw:.4});
assert.equal(bone(foxNoticesSnake,"root").transform.rotation[1],.4,"cautious fox must face the nearby snake");
assert.ok(bone(foxNoticesSnake,"tail_base").transform.rotation[0]<bone(neutralFace,"tail_base").transform.rotation[0],"fox must lower its tail when a snake is nearby");
assert.ok(bone(foxNoticesSnake,"ear_right").transform.rotation[1]>bone(neutralFace,"ear_right").transform.rotation[1],"fox must turn its ear toward the nearby snake");
const soundLeft=buildFoxCharacter({soundDirection:-1}).rig;
const soundRight=buildFoxCharacter({soundDirection:1}).rig;
assert.ok(bone(soundLeft,"ear_left").transform.rotation[1]<bone(neutralFace,"ear_left").transform.rotation[1],"left-side sound must turn the left ear slightly toward the source");
assert.equal(bone(soundLeft,"ear_right").transform.rotation[1],bone(neutralFace,"ear_right").transform.rotation[1],"left-side sound must not move the far ear");
assert.ok(bone(soundRight,"ear_right").transform.rotation[1]>bone(neutralFace,"ear_right").transform.rotation[1],"right-side sound must turn the right ear slightly toward the source");
assert.equal(bone(soundRight,"ear_left").transform.rotation[1],bone(neutralFace,"ear_left").transform.rotation[1],"right-side sound must not move the far ear");
const leftEarFlick=buildFoxCharacter({tick:3}).rig;
const rightEarFlick=buildFoxCharacter({tick:243}).rig;
const calmEars=buildFoxCharacter({tick:30}).rig;
assert.ok(bone(leftEarFlick,"ear_left").transform.rotation[2]>bone(calmEars,"ear_left").transform.rotation[2],"brief left ear flick must be subtle and time-limited");
assert.equal(bone(leftEarFlick,"ear_right").transform.rotation[2],bone(calmEars,"ear_right").transform.rotation[2],"left ear flick must not disturb the right ear");
assert.ok(bone(rightEarFlick,"ear_right").transform.rotation[2]>bone(calmEars,"ear_right").transform.rotation[2],"ear flick must alternate to the right ear");
const clampedSound=buildFoxCharacter({soundDirection:9}).rig;
assert.ok(bone(clampedSound,"ear_right").transform.rotation[1]<=.16,"sound direction must be clamped to a small safe ear turn");
const looking=buildFoxCharacter({gaze:[.2,-.15]}).rig;
assert.equal(bone(looking,"eye_left").transform.rotation[1],.2,"gaze must reach the eyes");
assert.equal(bone(looking,"eye_right").transform.rotation[0],-.15,"vertical gaze must reach both eyes");
const clampedGaze=buildFoxCharacter({gaze:[9,-9]}).rig;
assert.equal(bone(clampedGaze,"eye_left").transform.rotation[1],.35,"horizontal gaze must be clamped");
assert.equal(bone(clampedGaze,"eye_right").transform.rotation[0],-.25,"vertical gaze must be clamped");
const openEyes=buildFoxCharacter({tick:0}).rig;
const closedEyes=buildFoxCharacter({tick:3.5}).rig;
const forcedBlink=buildFoxCharacter({tick:40,blink:1}).rig;
const forcedOpen=buildFoxCharacter({tick:40,blink:0}).rig;
assert.ok(bone(closedEyes,"eye_left").transform.scale[1]<bone(openEyes,"eye_left").transform.scale[1],"automatic blink must close the eye geometry");
assert.equal(bone(closedEyes,"eye_left").transform.scale[1],bone(closedEyes,"eye_right").transform.scale[1],"both eyes must blink synchronously");
assert.ok(bone(closedEyes,"eye_glint_left").transform.scale[1]<bone(openEyes,"eye_glint_left").transform.scale[1],"eye highlights must follow the blink");
assert.ok(bone(forcedBlink,"eye_left").transform.scale[1]<bone(forcedOpen,"eye_left").transform.scale[1],"authored blink override must control eye closure");
assert.ok(bone(forcedBlink,"eye_left").transform.scale[1]>=.045*.06,"blink must never collapse eye geometry to zero");

const strokes=toLiitutauluFoxStrokes(character);
assert.equal(strokes.length,character.rig.filter(b=>b.shape!=="none").length);
assert.ok(strokes.length>=44);
assert.equal(new Set(strokes.map(s=>s.sourceId)).size,strokes.length);
for(const stroke of strokes){
 assert.equal(stroke.libraryModel,FOX_CHARACTER_ID);
 assert.ok(stroke.sourceId.startsWith("astral-fox-01:"));
 assert.equal(stroke.shape,"sphere");
 assert.equal(stroke.editable,true);
 assert.ok(stroke.points.length>=36&&stroke.edges.length>=36);
 assert.ok(stroke.points.every(p=>p.length===3&&p.every(Number.isFinite)));
 assert.ok(stroke.edges.every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b<stroke.points.length));
 assert.ok(character.materials.some(m=>m.id===stroke.material),"every fox material must be declared");
}
assert.ok(character.materials.some(m=>m.id==="fox-fur"&&m.texture==="procedural-fur"));
assert.ok(character.materials.some(m=>m.id==="fox-cream"&&m.texture==="procedural-fur"));
assert.ok(strokes.some(s=>s.jointName==="tail_tip"&&s.material==="fox-white"),"tail tip must have a separate white material");
assert.ok(strokes.some(s=>s.jointName==="tail_tuft_left"&&s.material==="fox-white")&&strokes.some(s=>s.jointName==="tail_tuft_right"&&s.material==="fox-white"),"tail tip must have a fuller two-sided silhouette");
assert.ok(strokes.some(s=>s.jointName==="chest_ruff"&&s.material==="fox-cream"),"fox must have a separate cream chest ruff");
assert.ok(strokes.filter(s=>s.jointName.startsWith("front_paw_")||s.jointName.startsWith("hind_paw_")).every(s=>s.material==="fox-dark"),"all four paws must use the dark paw material");
assert.ok(strokes.filter(s=>s.jointName.startsWith("eye_")&&!s.jointName.startsWith("eye_glint")).every(s=>s.material==="fox-black"),"eyes must use the dedicated black material");
assert.ok(strokes.some(s=>s.jointName==="ear_inner_left"&&s.material==="fox-pink"),"inner ears must have a separate pink material");
const again=toLiitutauluFoxStrokes(buildFoxCharacter({tick:4,pose:"walk"}));
assert.deepEqual(again,strokes,"fox geometry export must be deterministic");
const placed=toLiitutauluFoxStrokes(character,{scale:.5,origin:[1,2,3]});
assert.notDeepEqual(placed[0].points[0],strokes[0].points[0],"fox library placement options must apply");
assert.equal(FOX_LIBRARY_KEY,"astral.character.library.fox.v1");

const cityContext={window:{},crypto};
vm.runInNewContext(fs.readFileSync("board-source/board/liitutaulu/city-d06.js","utf8"),cityContext);
const native=cityContext.window.AstralCity.geometry(strokes,character.name);
assert.equal(native.length,strokes.length,"Liitutaulu conversion must preserve every fox part");
for(let i=0;i<native.length;i++){
 assert.equal(native[i].sourceCharacterId,strokes[i].sourceId);
 assert.equal(native[i].jointName,strokes[i].jointName);
 assert.equal(native[i].material,strokes[i].material);
 assert.equal(native[i].libraryModel,FOX_CHARACTER_ID);
}
const saved=new Map([[FOX_LIBRARY_KEY,JSON.stringify({schema:FOX_LIBRARY_KEY,id:FOX_CHARACTER_ID,strokes:native})]]);
const libraryContext={window:{},document:{readyState:"loading",addEventListener(){}},
 localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key)},
 console,URL,Blob,setTimeout(){}};
vm.runInNewContext(fs.readFileSync("board-source/board/liitutaulu/d16zk-project-library.js","utf8"),libraryContext);
const projectLibrary=libraryContext.window.AstralProjectLibraryD16ZK;
assert.ok(projectLibrary.keys().includes(FOX_LIBRARY_KEY),"project snapshots must include the independent fox library");
assert.equal(JSON.parse(projectLibrary.snapshot()[FOX_LIBRARY_KEY]).id,FOX_CHARACTER_ID,"fox must survive project snapshot/export");


const sceneRenderer=fs.readFileSync("games/astral-chase/scene3d.mjs","utf8");
assert.ok(sceneRenderer.includes('import {buildFoxRig} from "./fox-rig.mjs"'),"3D game renderer must use the articulated fox rig");
assert.ok(sceneRenderer.includes('state.status==="caught"')&&sceneRenderer.includes("catchPhase"),"fox catch event must drive the catch animation phase");
assert.ok(sceneRenderer.includes("foxCatchStart===null?-1"),"fox catch anticipation must remain inactive outside the catch event");
assert.ok(sceneRenderer.includes("buildGameRabbitRig({...state,catchPhase},edited)"),"rabbit reaction must share the exact catch-event clock with the fox jump");
assert.ok(sceneRenderer.includes("requestAnimationFrame"),"catch animation must continue rendering until its landing is complete");
assert.ok(sceneRenderer.includes('bone.color==="black"')||sceneRenderer.includes("black:[.07,.08,.09,1]"),"fox eyes must render with a dark eye color");
assert.ok(sceneRenderer.includes("uniform float uPattern;")&&sceneRenderer.includes("uniform float uPatternIntensity;"),"game renderer must expose procedural surface texture controls in its WebGL shader");
assert.ok(sceneRenderer.includes("const texturePatterns={none:0,fur:1,scales:2,stripes:3,spots:4,dots:5,checker:6,fabric:7,wood:8,stone:9,noise:10}"),"game renderer must support the shared eleven procedural surface patterns");
assert.ok(sceneRenderer.includes('astral.character.library.fox.v1')&&sceneRenderer.includes("readFoxTextureSpecs()"),"game renderer must read the fox-only saved texture settings");
assert.ok(sceneRenderer.includes("foxTextureSpecs.get(bone.name)||null"),"each animated fox joint must receive its own saved surface texture");
assert.ok(sceneRenderer.includes("const layers=(Array.isArray(spec.layers)?spec.layers:[spec]).slice(0,3)"),"game renderer must accept up to three texture layers exported by the Liitutaulu texture workshop");
assert.ok(sceneRenderer.includes("foxTextureCacheRaw")&&sceneRenderer.includes("if(cacheKey===foxTextureCacheRaw)return foxTextureCache"),"fox texture settings and imported images must be cached instead of reparsing local storage for every joint and frame");
assert.ok(sceneRenderer.includes("gl.uniform1f(patternIntensityLoc")&&sceneRenderer.includes("gl.uniform1f(patternRotationLoc"),"game renderer must apply texture intensity and rotation to 3D surfaces");
assert.ok(sceneRenderer.includes('astral.character.texture.library.v1')&&sceneRenderer.includes("foxImageLibrary"),"game renderer must resolve imported images from the shared texture image library");
assert.ok(sceneRenderer.includes("imageData:typeof layer.imageId")&&sceneRenderer.includes("foxImageLibrary.get(layer.imageId)"),"fox texture layers must resolve their own image references without copying or mixing character libraries");
assert.ok(sceneRenderer.includes("function foxImageTexture(spec)")&&sceneRenderer.includes("Promise.all(layers.map"),"game renderer must asynchronously compose imported image textures for the fox");
assert.ok(sceneRenderer.includes("ctx.globalAlpha=layer.imageOpacity")&&sceneRenderer.includes("layer.imageScale"),"each imported image layer must preserve its own scale and opacity");
assert.ok(sceneRenderer.includes("uImageTexture")&&sceneRenderer.includes("uUseImage")&&sceneRenderer.includes("gl.activeTexture(gl.TEXTURE1)"),"WebGL must sample the composed imported image texture on a separate texture unit");
assert.ok(sceneRenderer.includes("uPattern2")&&sceneRenderer.includes("uPattern3")&&sceneRenderer.includes("patternIntensity2Loc")&&sceneRenderer.includes("patternIntensity3Loc"),"the game shader must combine up to three independent procedural surface layers");
assert.ok(sceneRenderer.includes("const cacheKey=raw+")&&sceneRenderer.includes("+imageRaw"),"adding or changing an imported image must invalidate the fox texture cache");


const foxBridge=fs.readFileSync("board-source/board/liitutaulu/d16zs-fox-character.js","utf8");

const sharedEditor=fs.readFileSync("board-source/board/liitutaulu/02cz-3d.js","utf8");
assert.ok(sharedEditor.includes("function characterSpawnOffset(items)"),"new characters must receive an automatic placement offset");
assert.ok(sharedEditor.includes("const occupied=[]")&&sharedEditor.includes("const collision=occupied.some"),"placement must test existing scene bounds and avoid overlaps");
assert.ok(sharedEditor.includes("const offset=characterSpawnOffset(items)")&&sharedEditor.includes("p[0]+offset[0]")&&sharedEditor.includes("p[2]+offset[2]"),"placement must translate all inserted geometry in the X/Z ground plane");
const spawnStart=sharedEditor.indexOf("  function characterSpawnOffset(items){");
const spawnEnd=sharedEditor.indexOf("\n  function insertCharacter(parts,label){",spawnStart);
assert.ok(spawnStart>=0&&spawnEnd>spawnStart,"placement helper must be available as a bounded unit");
const spawnSource=sharedEditor.slice(spawnStart,spawnEnd).trim();
const spawnOffsetFactory=new Function("entities","strokes","return ("+spawnSource+");");
const emptySpawn=spawnOffsetFactory(()=>[],[])([ {points:[[-1,0,-1],[1,1,1]]} ]);
assert.deepEqual(emptySpawn,[0,0,0],"first character should be centered when the scene has no occupied objects");
const occupiedScene=[{points:[[-1,0,-1],[1,1,1]]}];
const nextSpawn=spawnOffsetFactory(()=>[{indices:[0]}],occupiedScene)([{points:[[-1,0,-1],[1,1,1]]}]);
assert.ok(nextSpawn[0]!==0||nextSpawn[2]!==0,"next character must move away from an occupied center");
const movedBounds=[[-1+nextSpawn[0],-1+nextSpawn[2]],[1+nextSpawn[0],1+nextSpawn[2]]];
assert.ok(movedBounds[0][0]>1.275||movedBounds[0][1]<-1.275||movedBounds[1][0]>1.275||movedBounds[1][1]<-1.275,
 "translated character bounds must clear the existing character with the configured gap");

assert.ok(foxBridge.includes("astral.character.library.fox.v1"),"fox must use its own storage key");
assert.ok(foxBridge.includes("updateActorPart"),"fox editor must use the shared per-part editor");
assert.ok(foxBridge.includes("rotation:rotationInputs.map"),"fox editor must send all three local rotation axes");
assert.ok(foxBridge.includes("Rotation (degrees)"),"fox editor must expose an explicit rotation control");
assert.ok(foxBridge.includes("Tallenna kettu hahmokirjastoon"),"fox save action must be present in Finnish");
assert.ok(foxBridge.includes("🦊 Kettu · hahmokirjasto"),"fox panel must identify the fox, not the rabbit");

assert.ok(foxBridge.includes("Neutraali")&&foxBridge.includes("Valpas")&&foxBridge.includes("Utelias")&&foxBridge.includes("Iloinen")&&foxBridge.includes("Varautunut"),"Liitutaulu must offer the five Finnish fox expression presets");
assert.ok(foxBridge.includes("addFox(poseSelect.value)"),"selected expression must create a separate new fox model");
assert.ok(foxBridge.includes("sourceStrokes(expressionPreset||'neutral',!!expressionPreset)"),"expression presets must build from the base rig instead of overwriting saved custom geometry");
assert.ok(foxBridge.includes("if(!expressionPreset)save(packet)"),"temporary expression models must not overwrite the saved fox library until explicitly saved");

assert.ok(sharedEditor.includes("astral-rabbit-01")&&sharedEditor.includes("astral-fox-01")&&sharedEditor.includes("astral-snake-01")&&sharedEditor.includes("part.libraryModel"),"shared editor must explicitly allow rabbit, fox and snake");
assert.ok(sharedEditor.includes("'fox-fur':'#d96b24'")&&sharedEditor.includes("'fox-black':'#17191d'"),"shared editor must accept the fox material palette");
assert.ok(sharedEditor.includes("rotation.length!==3")&&sharedEditor.includes("Math.abs(v)<=180"),"shared editor must validate XYZ rotation limits");
assert.ok(sharedEditor.includes("radians=rotation.map"),"shared editor must apply real 3D XYZ rotation to part geometry");

const rabbitBridge=fs.readFileSync("board-source/board/liitutaulu/d16zr-rabbit-character.js","utf8");
const snakeBridge=fs.readFileSync("board-source/board/liitutaulu/d17sa-snake-character.js","utf8");
const boardIndex=fs.readFileSync("board-source/board/liitutaulu/index.html","utf8");
const newUi=fs.readFileSync("board-source/board/liitutaulu/d16z-visible-characters.js","utf8");
assert.ok(newUi.includes("function addLibraryCharacter(kind)")&&newUi.includes("await bridge?.[item.method]?.()"),"new UI must await each character library insertion");
for(const [kind,id] of [["rabbit","astral-d16z-model-rabbit"],["fox","astral-d16z-model-fox"],["snake","astral-d16z-model-snake"]]){
 assert.ok(newUi.includes(id),kind+" must have a direct launcher in the new UI character row");
}
assert.ok(newUi.includes("AstralRabbitCharacterD16ZR")&&newUi.includes("AstralFoxCharacterD16ZS")&&newUi.includes("AstralSnakeCharacterD17SA"),"new UI must call the three independent character libraries");
assert.ok(newUi.includes("Start with a character"),"character launchers must live in the new character-first UI, not only the legacy model catalog");

assert.ok(sharedEditor.includes("activate:()=>activate()"),"3D board must expose its existing activation path to library launchers");
for(const [name,source] of [["rabbit",rabbitBridge],["fox",foxBridge],["snake",snakeBridge]]){
 assert.ok(source.includes("async function ensureActive()"),name+" launcher must be able to enter 3D mode");
 assert.ok(source.includes("await ensureActive()"),name+" library add action must activate the board before inserting the saved model");
 assert.ok(source.includes("function findExistingCharacter("),name+" launcher must locate existing models by geometry identity");
 const minimum=name==="snake"?"geometry.length>=12":"geometry.length>=30";
 assert.ok(source.includes("actorGeometry?.(entity.id)")&&source.includes("sourceCharacterId")&&source.includes(minimum)&&source.includes("geometry.every"),name+" duplicate detection must verify its own full character geometry, not only its display name");
 if(name==="snake")assert.ok(source.includes("geometry.length<=40"),"snake duplicate detection must respect its 12–40 part model range");
 assert.ok(source.includes("existing:true"),name+" launcher must select an existing character instead of duplicating it");
}
for(const script of ["d16zr-rabbit-character.js","d16zs-fox-character.js","d17sa-snake-character.js","d17tb-character-textures.js"]){
 assert.ok(boardIndex.includes(script),script+" must be loaded by the Liitutaulu page");
}
await import("./snake-character.test.mjs");
await import("../../board-source/board/liitutaulu/d17tb-character-textures.test.mjs");
console.log("Astral fox and snake character tests passed");
