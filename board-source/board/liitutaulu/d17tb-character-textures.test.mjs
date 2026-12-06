import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const renderer=fs.readFileSync("board-source/board/liitutaulu/02cz-3d.js","utf8");
const converter=fs.readFileSync("board-source/board/liitutaulu/city-d06.js","utf8");
const panel=fs.readFileSync("board-source/board/liitutaulu/d17tb-character-textures.js","utf8");
const html=fs.readFileSync("board-source/board/liitutaulu/index.html","utf8");
const project=fs.readFileSync("board-source/board/liitutaulu/d16zk-project-library.js","utf8");
const snake=fs.readFileSync("board-source/board/liitutaulu/d17sa-snake-character.js","utf8");

const patterns=["none","fur","scales","stripes","spots","dots","checker","fabric","wood","stone","noise"];
for(const pattern of patterns){
 assert.ok(renderer.includes("'"+pattern+"'"),"renderer must support "+pattern+" surface pattern");
 assert.ok(panel.includes("['"+pattern+"'"),"texture workshop must offer "+pattern);
}
for(const model of ["astral-rabbit-01","astral-fox-01","astral-snake-01"]){
 assert.ok(renderer.includes(model),"renderer must allow texture on "+model);
}
assert.ok(renderer.includes("astralCharacterTexture"),"3D faces must carry character texture metadata");
assert.ok(renderer.includes("d17mTextureColor(face"),"WebGL vertex colors must render procedural surface detail");
assert.ok(renderer.includes("d17mTextureFaceColor(face"),"Canvas fallback must render procedural surface detail");
assert.ok(renderer.includes("patch.texture"),"per-part editor must accept texture changes");
assert.ok(renderer.includes("d17mLoadImage")&&renderer.includes("astral.character.texture.library.v1"),"renderer must load custom images from the local texture library");
assert.ok(renderer.includes("astralCharacterImage")&&renderer.includes("imageOpacity"),"custom image pixels must blend onto the actual 3D mesh surface");
assert.ok(renderer.includes("Array.isArray(t.layers)")&&renderer.includes("t.layers.length>3"),"renderer must composite up to three independent surface layers");
assert.ok(renderer.includes("texture-layers"),"editor must reject invalid or excessive texture layer stacks");
assert.ok(panel.includes("uploadImage")&&panel.includes("image/png,image/jpeg,image/webp"),"workshop must import common local image formats");
assert.ok(panel.includes("Kuvan peittävyys")&&panel.includes("Kuvan toisto"),"custom image mapping must expose opacity and repeat controls");
assert.ok(panel.includes("Lisää kerros")&&panel.includes("Poista kerros")&&panel.includes("Enintään kolme pintakerrosta"),"workshop must expose a bounded three-layer editor");
assert.ok(panel.includes("removeImage")&&panel.includes("Poista kuva kirjastosta"),"workshop must safely remove unused images from the local library");
assert.ok(project.includes("astral.character.texture.library.v1"),"project snapshots must preserve the shared image texture library");
assert.ok(project.includes("MAX_ITEMS=8")&&project.includes("MAX_INDEX_ITEMS=128"),"project library must enforce its advertised eight-project limit while still reading older indexes");
assert.ok(project.includes("save-readback")&&project.includes("index-readback"),"project save must verify its stored snapshot and index before reporting success");
assert.ok(project.includes("import-readback")&&project.includes("import-index-readback"),"project import must verify the imported snapshot and index");
assert.ok((project.match(/if\(previousIndex===null\)localStorage\.removeItem\(INDEX\);else localStorage\.setItem\(INDEX,previousIndex\);/g)||[]).length===2,"failed project save or import must restore the prior index atomically");
assert.ok(project.includes("restore-readback:"),"project restore must read every restored key back before accepting the restore");
assert.ok(project.includes("RECOVERY")&&project.includes("Pre-open recovery is written BEFORE"),"restore must preserve a recovery snapshot before replacing the current work");
assert.ok(renderer.includes("texture:p.texture"),"geometry export must preserve texture settings");
assert.ok(converter.includes("texture:s.texture"),"3D geometry conversion must preserve texture settings");
assert.ok(panel.includes("Apply to same material")&&panel.includes("Käytä saman materiaalin osiin"),"workshop must apply a pattern across matching-material parts");
assert.ok(panel.includes("saveSelected"),"texture changes must be saved through the character's own library bridge");
assert.ok(panel.includes("result?.ok!==true"),"the workshop must not report success when the character bridge did not confirm a save");
assert.ok(panel.includes("save-readback-count")&&panel.includes("save-readback-part"),"the workshop must read the character library back and verify each saved part");
assert.ok(panel.includes("save-readback-geometry")&&panel.includes("copy.jointName!==part.jointName")&&panel.includes("JSON.stringify(copy.points)!==JSON.stringify(part.points)"),"joint hierarchy and real XYZ geometry must survive save and readback");
assert.ok(panel.includes("astral.character.library.rabbit.v1")&&panel.includes("astral.character.library.fox.v1")&&panel.includes("astral.character.library.snake.v1"),"readback verification must target three independent character libraries");
assert.ok(panel.includes("JSON.stringify(copy.texture??null)")&&panel.includes("copy.material!==part.material"),"texture and material layers must survive the save round-trip unchanged");
assert.ok(panel.includes("b.actorGeometry?.(e.id)")&&panel.includes("save(modelKind(e.geometry),e.id,expected)"),"the saved geometry must be verified against the selected character instance");
assert.ok(snake.includes("const previous=localStorage.getItem(KEY)")&&snake.includes("localStorage.getItem(KEY)!==raw"),"snake save must read its own character library back before confirming");
assert.ok(snake.includes("snake-save-readback")&&snake.includes("if(previous===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,previous)"),"failed snake save verification must roll back only the snake library");
assert.ok(snake.includes("return{bytes:raw.length,parts:g.length}"),"snake library write must return a verified save result");
assert.ok(html.includes("d17tb-character-textures.js"),"Liitutaulu must load the texture workshop");
assert.ok(panel.includes("#astral-d16z-model-quick"),"texture workshop must attach directly to the new Liitutaulu character controls");
assert.ok(panel.includes("position:relative;z-index:26;max-width:100%"),"new UI texture toggle must be inline rather than floating over the 3D canvas");

/* Runtime project round-trip: restore saved character libraries and preserve a pre-open recovery copy. */
const store=new Map();
const baseState={
 "astral.3d.draft.02cl.v1":{version:1,items:[]},
 "astral.animation.scene.d05a.v1":{version:1,entries:[]},
 "astral.d16l.character.v1":{version:1},
 "astral.liitutaulu.local-draft.v1":{version:1},
 "astral.liitutaulu.luonnos2d.v1":[],
 "astral.liitutaulu.xyz-objects.v1":{version:1}
};
for(const [key,value] of Object.entries(baseState))store.set(key,JSON.stringify(value));
const rabbitSaved={schema:"astral.character.library.rabbit.v1",strokes:[{sourceId:"astral-rabbit-01:head",jointName:"head",parentJoint:null,material:"rabbit-fur",points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],texture:{pattern:"fur",layers:[{pattern:"fur"}]}}]};
const foxSaved={schema:"astral.character.library.fox.v1",strokes:[{sourceId:"astral-fox-01:head",jointName:"head",parentJoint:null,material:"fox-fur",points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],texture:{pattern:"spots"}}]};
const snakeSaved={schema:"astral.character.library.snake.v1",strokes:[{sourceId:"astral-snake-01:head",jointName:"head",parentJoint:null,material:"snake-head",points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],texture:{pattern:"scales"}}]};
store.set("astral.character.library.rabbit.v1",JSON.stringify(rabbitSaved));
store.set("astral.character.library.fox.v1",JSON.stringify(foxSaved));
store.set("astral.character.library.snake.v1",JSON.stringify(snakeSaved));
store.set("astral.character.texture.library.v1",JSON.stringify({version:1,items:[{id:"fur-image"}]}));
const fakeWindow={};
const fakeDocument={documentElement:{lang:"fi"},readyState:"loading",addEventListener(){}};
const runtime={window:fakeWindow,document:fakeDocument,localStorage:{
 getItem:key=>store.has(key)?store.get(key):null,
 setItem:(key,value)=>store.set(key,String(value)),
 removeItem:key=>store.delete(key)
},URL,Blob,setTimeout,console};
vm.runInNewContext(project,runtime);
const lib=fakeWindow.AstralProjectLibraryD16ZK;
assert.ok(lib,"project library runtime API must install");
const savedProject=lib.save("Hahmojen palautustesti");
assert.equal(savedProject.ok,true,"runtime project save must succeed");
const liveRabbit={schema:"astral.character.library.rabbit.v1",strokes:[{sourceId:"astral-rabbit-01:changed",jointName:"head",material:"rabbit-dark"}]};
store.set("astral.character.library.rabbit.v1",JSON.stringify(liveRabbit));
store.set("astral.character.library.fox.v1",JSON.stringify({schema:"astral.character.library.fox.v1",strokes:[]}));
store.set("astral.character.library.snake.v1",JSON.stringify({schema:"astral.character.library.snake.v1",strokes:[]}));
store.set("astral.character.texture.library.v1",JSON.stringify({version:1,items:[]}));
assert.equal(lib.open(savedProject.id).reason,"approval-required","opening must require explicit approval");
const opened=lib.open(savedProject.id,true);
assert.equal(opened.ok,true,"approved project open must restore saved state");
assert.deepEqual(JSON.parse(store.get("astral.character.library.rabbit.v1")),rabbitSaved,"rabbit library must restore its geometry, joints, materials and texture metadata");
assert.deepEqual(JSON.parse(store.get("astral.character.library.fox.v1")),foxSaved,"fox library must restore independently");
assert.deepEqual(JSON.parse(store.get("astral.character.library.snake.v1")),snakeSaved,"snake library must restore independently");
assert.deepEqual(JSON.parse(store.get("astral.character.texture.library.v1")),{version:1,items:[{id:"fur-image"}]},"shared image texture library must restore");
assert.ok(store.has("astral.project.library.d16zk.previous"),"project opening must preserve a pre-open recovery snapshot");
assert.equal(lib.recover().reason,"approval-required","recovery must require explicit approval");
assert.equal(lib.recover(true).ok,true,"approved recovery must succeed");
assert.deepEqual(JSON.parse(store.get("astral.character.library.rabbit.v1")),liveRabbit,"recovery must restore the exact pre-open character library");


/* Runtime isolation: save edited rabbit, fox and snake in turn; each bridge may touch only its own library. */
const bridgeSpecs=[
 {name:"rabbit",file:"board-source/board/liitutaulu/d16zr-rabbit-character.js",api:"AstralRabbitCharacterD16ZR",key:"astral.character.library.rabbit.v1",prefix:"astral-rabbit-01:",parts:30,materials:["rabbit-fur","rabbit-cream","rabbit-pink","rabbit-dark","rabbit-white"],joints:["head","pelvis"]},
 {name:"fox",file:"board-source/board/liitutaulu/d16zs-fox-character.js",api:"AstralFoxCharacterD16ZS",key:"astral.character.library.fox.v1",prefix:"astral-fox-01:",parts:30,materials:["fox-fur","fox-cream","fox-pink","fox-dark","fox-white","fox-black"],joints:["head","pelvis"]},
 {name:"snake",file:"board-source/board/liitutaulu/d17sa-snake-character.js",api:"AstralSnakeCharacterD17SA",key:"astral.character.library.snake.v1",prefix:"astral-snake-01:",parts:12,materials:["snake-scales","snake-light","snake-head","snake-eye","snake-white","snake-tongue"],joints:["head","body_00"]}
];
const isolatedStore=new Map();
const isolatedOriginal=new Map();
for(const spec of bridgeSpecs){
 const geometry=Array.from({length:spec.parts},(_,i)=>({
  sourceId:spec.prefix+"part_"+i,sourceCharacterId:spec.prefix+"part_"+i,
  jointName:i===0?"head":i===1?spec.joints[1]:"segment_"+i,
  parentJoint:i===0?null:"head",material:spec.materials[i%spec.materials.length],
  points:Array.from({length:36},(_,j)=>[i,j,j/10]),
  edges:Array.from({length:36},(_,j)=>[j,(j+1)%36]),
  texture:{pattern:spec.name==="rabbit"?"fur":spec.name==="fox"?"spots":"scales",layers:[{pattern:"dots",scale:1.2}]}
 }));
 const selected={id:spec.name+"_actor",name:spec.name==="rabbit"?"Astralin pupu":spec.name==="fox"?"Astralin kettu":"Astralin käärme"};
 const fakeWindow={
  AstralBoard3D:{getStatus:()=>({active:true})},
  AstralAnimationBridge:{selection:()=>selected,actorGeometry:id=>id===selected.id?geometry:null},
  dispatchEvent:()=>{}
 };
 const fakeDocument={documentElement:{lang:"fi"},body:{id:"astral-3d-active"},readyState:"loading",addEventListener(){}};
 const runtime={window:fakeWindow,document:fakeDocument,localStorage:{
  getItem:key=>isolatedStore.has(key)?isolatedStore.get(key):null,
  setItem:(key,value)=>isolatedStore.set(key,String(value)),
  removeItem:key=>isolatedStore.delete(key)
 },CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail}},console,Date,JSON,Map,Set};
 vm.runInNewContext(fs.readFileSync(spec.file,"utf8"),runtime);
 const api=fakeWindow[spec.api];assert.ok(api,"bridge API must install for "+spec.name);
 const before=new Map([...isolatedStore.entries()]);
 const result=api.saveSelected();
 assert.equal(result.ok,true,spec.name+" saveSelected must confirm a valid edited character");
 const saved=JSON.parse(isolatedStore.get(spec.key));
 assert.equal(saved.schema,spec.key,spec.name+" must write only its own schema");
 assert.equal(saved.strokes.length,spec.parts,spec.name+" must preserve its own part count");
 assert.deepEqual(saved.strokes[0].points,geometry[0].points,spec.name+" must persist real XYZ geometry");
 assert.deepEqual(saved.strokes[0].texture,geometry[0].texture,spec.name+" must persist texture layers");
 for(const [key,value] of before)if(key!==spec.key)assert.equal(isolatedStore.get(key),value,spec.name+" save must not alter "+key);
 isolatedOriginal.set(spec.key,isolatedStore.get(spec.key));
}
/* Failed readback must preserve the previous character packet, not partially overwrite it. */
for(const spec of bridgeSpecs){
 const source=fs.readFileSync(spec.file,"utf8");
 assert.ok(source.includes("localStorage.getItem(KEY)!==raw"),spec.name+" must verify write readback");
 assert.ok(source.includes("character-save-readback")||source.includes("snake-save-readback"),spec.name+" must reject a failed readback");
 assert.ok(source.includes("if(previous===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,previous)"),spec.name+" must roll back only its own previous packet");
 assert.equal(isolatedStore.get(spec.key),isolatedOriginal.get(spec.key),spec.name+" library must remain intact after all other character saves");
}


/* Runtime rollback: force the first post-write readback to mismatch, then require exact restoration. */
for(const spec of bridgeSpecs){
 const oldPacket={schema:spec.key,name:"previous-"+spec.name,version:7,strokes:[{sourceId:"previous:"+spec.name,points:[[9,8,7]],texture:{pattern:"previous"}}]};
 const oldRaw=JSON.stringify(oldPacket);
 const failedStore=new Map([[spec.key,oldRaw],["unrelated.library.v1","untouched"]]);
 let corruptNextRead=false,writeCount=0;
 const fakeWindow={
  AstralBoard3D:{getStatus:()=>({active:true})},
  AstralAnimationBridge:{selection:()=>({id:spec.name+"_rollback_actor",name:spec.name==="rabbit"?"Astralin pupu":spec.name==="fox"?"Astralin kettu":"Astralin käärme"}),actorGeometry:()=>rollbackGeometry},
  dispatchEvent:()=>{}
 };
 const rollbackGeometry=Array.from({length:spec.parts},(_,i)=>({
  sourceId:spec.prefix+"rollback_"+i,sourceCharacterId:spec.prefix+"rollback_"+i,
  jointName:i===0?"head":i===1?spec.joints[1]:"segment_"+i,parentJoint:i===0?null:"head",
  material:spec.materials[i%spec.materials.length],
  points:Array.from({length:36},(_,j)=>[i,j,j/10]),edges:Array.from({length:36},(_,j)=>[j,(j+1)%36]),
  texture:{pattern:spec.name==="rabbit"?"fur":spec.name==="fox"?"spots":"scales",layers:[{pattern:"dots"}]}
 }));
 const runtime={
  window:fakeWindow,document:{documentElement:{lang:"fi"},body:{id:"astral-3d-active"},readyState:"loading",addEventListener(){}},
  localStorage:{
   getItem:key=>{if(key===spec.key&&corruptNextRead){corruptNextRead=false;return "corrupt-readback"}return failedStore.has(key)?failedStore.get(key):null},
   setItem:(key,value)=>{writeCount++;failedStore.set(key,String(value));if(key===spec.key&&writeCount===1)corruptNextRead=true},
   removeItem:key=>failedStore.delete(key)
  },
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail}},console,Date,JSON,Map,Set
 };
 vm.runInNewContext(fs.readFileSync(spec.file,"utf8"),runtime);
 const api=fakeWindow[spec.api];assert.ok(api,spec.name+" rollback bridge must install");
 const result=api.saveSelected();
 assert.equal(result.ok,false,spec.name+" must reject a mismatched write readback");
 assert.equal(failedStore.get(spec.key),oldRaw,spec.name+" must restore the exact previous library packet");
 assert.equal(failedStore.get("unrelated.library.v1"),"untouched",spec.name+" rollback must not touch unrelated libraries");
 assert.ok(writeCount>=2,spec.name+" must attempt the new write and rollback write");
}


/* First-save rollback: if there was no previous packet, a failed readback must remove the new entry. */
for(const spec of bridgeSpecs){
 const failedStore=new Map([["unrelated.library.v1","untouched"]]);
 let corruptNextRead=false,writeCount=0,removed=false;
 const rollbackGeometry=Array.from({length:spec.parts},(_,i)=>({
  sourceId:spec.prefix+"first_save_"+i,sourceCharacterId:spec.prefix+"first_save_"+i,
  jointName:i===0?"head":i===1?spec.joints[1]:"segment_"+i,parentJoint:i===0?null:"head",
  material:spec.materials[i%spec.materials.length],
  points:Array.from({length:36},(_,j)=>[i,j,j/10]),edges:Array.from({length:36},(_,j)=>[j,(j+1)%36]),
  texture:{pattern:spec.name==="rabbit"?"fur":spec.name==="fox"?"spots":"scales",layers:[{pattern:"dots"}]}
 }));
 const selected={id:spec.name+"_first_save_actor",name:spec.name==="rabbit"?"Astralin pupu":spec.name==="fox"?"Astralin kettu":"Astralin käärme"};
 const fakeWindow={
  AstralBoard3D:{getStatus:()=>({active:true})},
  AstralAnimationBridge:{selection:()=>selected,actorGeometry:()=>rollbackGeometry},
  dispatchEvent:()=>{}
 };
 const runtime={
  window:fakeWindow,document:{documentElement:{lang:"fi"},body:{id:"astral-3d-active"},readyState:"loading",addEventListener(){}},
  localStorage:{
   getItem:key=>{if(key===spec.key&&corruptNextRead){corruptNextRead=false;return "corrupt-first-save-readback"}return failedStore.has(key)?failedStore.get(key):null},
   setItem:(key,value)=>{writeCount++;failedStore.set(key,String(value));if(key===spec.key&&writeCount===1)corruptNextRead=true},
   removeItem:key=>{removed=true;failedStore.delete(key)}
  },
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail}},console,Date,JSON,Map,Set
 };
 vm.runInNewContext(fs.readFileSync(spec.file,"utf8"),runtime);
 const api=fakeWindow[spec.api];assert.ok(api,spec.name+" first-save bridge must install");
 const result=api.saveSelected();
 assert.equal(result.ok,false,spec.name+" first save must reject mismatched readback");
 assert.equal(failedStore.has(spec.key),false,spec.name+" failed first save must leave no partial character packet");
 assert.equal(removed,true,spec.name+" failed first save must remove its newly written packet");
 assert.equal(failedStore.get("unrelated.library.v1"),"untouched",spec.name+" first-save rollback must not touch unrelated libraries");
 assert.ok(writeCount>=1,spec.name+" first-save test must exercise a write");
}

console.log("Astral character texture tests passed");
