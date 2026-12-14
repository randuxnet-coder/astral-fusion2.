const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const source=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.js','utf8');
function load(bridge=null,storage=null){const body={build(){return{surfaceParts:Array.from({length:34},(_,i)=>({name:'part-'+i,color:'#e9e4d7',pupuMaterial:'fur',pupuSkinBone:'bone-'+i,pupuTextureFrame:{center:[i/10,.5,0],radii:[.2,.3,.4],basis:[[1,0,0],[0,1,0],[0,0,1]]}}))};}};const c={window:{AstralPupuBody03:body,AstralSharedCharacterBridge:bridge},localStorage:storage,document:{getElementById(){return null;},readyState:'complete'},console};vm.createContext(c);vm.runInContext(source,c,{filename:'pupupeli/game.js'});return c.window.AstralPupuGame09;}
test('PUPU-10 reads the shared character contract without importing the Liitutaulu editor runtime or external fetches',()=>{assert.doesNotMatch(source,/AstralBoard3D|AstralAnimationBridge|indexedDB|document\.write/);assert.match(source,/fetch\('\/games\/astral-chase\/dragon-default-packet\.gz\.b64'/);assert.doesNotMatch(source,/fetch\((?!'\/games\/astral-chase\/dragon-default-packet\.gz\.b64')/);assert.match(source,/AstralSharedCharacterBridge/);assert.match(source,/readCharacterPacket/);assert.match(source,/AstralPupuBody03/);assert.match(source,/pupu-world/);});
test('PUPU-10 uses shared volumetric rabbit anatomy and preserves bone/material tags',()=>{const w=load().buildWorld();assert.equal(w.source,'shared-pupu-body03');assert.equal(w.parts.length,34);assert.equal(w.parts[0].bone,'bone-0');assert.equal(w.parts[0].material,'fur');assert.deepEqual(Array.from(w.parts[0].center),[0,.5,0]);});
test('PUPU-10 has its own collect-three-carrots objective and touch controls',()=>{const w=load().buildWorld();assert.equal(w.objective.target,3);assert.equal(w.carrots.length,3);assert.ok(w.controls.includes('touch'));assert.ok(w.controls.includes('W'));});
test('PUPU-10 delegates rabbit fox and snake loading to the shared character bridge',()=>{const calls=[],storage={};const bridge={readCharacterPacket(_storage,character){calls.push(character);return{ok:true,packet:{schema:'astral.character.library.'+character+'.v1',strokes:[{jointName:'head',sourceId:'astral-'+character+'-01:head'}]}};},toGameCharacterParts(packet,character){return{ok:true,parts:Array.from({length:character==='rabbit'?34:1},(_,i)=>({sourceCharacterId:character+':'+i,center:[0,0,0],radii:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]]}))};},characterLibraryStatus(){return{rabbit:{saved:true},fox:{saved:true},snake:{saved:true}};}};const a=load(bridge,storage);for(const character of ['rabbit','fox','snake'])assert.equal(a.loadSharedCharacter(character).ok,true);assert.deepEqual(calls,['rabbit','fox','snake']);assert.equal(a.characterLibraryStatus().snake.saved,true);assert.equal(a.buildWorld().source,'shared-character-library');});
test('PUPU-10 launches as a full-screen world with only translucent game controls',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="pupu-world"/);assert.doesNotMatch(html,/<header|<footer|id="welcome"|id="start-game"/);assert.match(html,/data-control="jump"/);assert.match(css,/#game,\.stage\{position:fixed;inset:0/);assert.match(css,/opacity:\.78/);assert.match(source,/updateCameraUI\(\);start\(\);/);});

test('PUPU-11 provides multi-level terrain and terrain-aware carrot placement',()=>{assert.match(source,/const terrainHeight=/);assert.match(source,/const terrainMesh=/);assert.match(source,/terrainHeight\(st\.x,st\.z\)/);assert.match(source,/terrainHeight\(c\.x,c\.z\)/);assert.match(source,/draw\(terrainMesh/);});
test('PUPU-11 maps forward to negative Z and keeps the selected direction until toggled off',()=>{assert.match(source,/arrowup:\{x:0,z:-1\}/);assert.match(source,/arrowdown:\{x:0,z:1\}/);assert.match(source,/moveInput:\{x:0,z:0\}/);assert.match(source,/normalizeInput\(dx,dy\)/);assert.match(source,/if\(directionFor\(k\)\)st\.keys\.add\(k\)/);});
test('PUPU-11 touch direction controls select a persistent direction rather than requiring a hold',()=>{assert.match(source,/joystick\?\.addEventListener\('pointerdown'/);assert.match(source,/releaseStick/);});

test('PUPU-13 aligns the rabbit face with all four selected travel directions',()=>{const a=load();const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} != ${y}`);near(a.directionYaw(0,-1),Math.PI);near(a.directionYaw(0,1),0);near(a.directionYaw(1,0),Math.PI/2);near(a.directionYaw(-1,0),-Math.PI/2);assert.match(source,/st\.yaw=smoothAngle\(st\.yaw,targetYaw/);});
test('PUPU-12 starts with an independent elevated overview camera rather than following the rabbit',()=>{assert.match(source,/cameraMode:'follow'/);assert.match(source,/cameraTarget:\{x:0,z:0\}/);assert.match(source,/V\(st\.cameraBlend\.eye,st\.cameraBlend\.center\)/);assert.doesNotMatch(source,/V\(\[st\.x\+Math\.sin/);});
test('PUPU-12 offers free camera, recenter and touch orbit-pan-zoom controls',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');assert.match(html,/data-camera-mode="free"/);assert.match(html,/data-camera-mode="follow"/);assert.match(html,/data-camera-mode="eyes"/);assert.match(html,/id="center-rabbit"/);assert.match(source,/cameraMode==='free'/);assert.match(source,/cameraTarget=\{x:st\.x,z:st\.z\}/);assert.match(source,/st\.cameraYaw=gesture\.yaw/);assert.match(source,/st\.cameraDistance=Math\.max\(7/);assert.match(source,/st\.cameraTarget=\{x:gesture\.target\.x/);});

test('PUPU-15 maps a continuous slider to smoothly increasing, accelerating speed',()=>{const a=load();assert.equal(a.speedValue(0),.35);assert.ok(a.speedValue(25)>a.speedValue(0));assert.ok(a.speedValue(50)>a.speedValue(25));assert.ok(a.speedValue(100)>a.speedValue(50));assert.ok((a.speedValue(100)-a.speedValue(50))>(a.speedValue(50)-a.speedValue(0)));assert.match(source,/speedValue\(st\.speedControl\)/);});
test('PUPU-15 keeps the translucent vertical speed slider vertical',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="speed-slider"/);assert.match(html,/type="range"/);assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:/);assert.match(css,/flex-direction:column/);assert.match(css,/slider-vertical/);});

test('PUPU-16 keeps the rabbit at its original visible scale and uses the selected speed on both axes',()=>{assert.match(source,/rabbitScale:1/);assert.match(source,/S\(playerScale,playerScale,playerScale\)/);assert.match(source,/st\.z\+st\.velocityZ\*dt/);assert.doesNotMatch(source,/speedValue\(st\.speedMode\)/);});
test('PUPU-16 places the vertical speed slider at the right edge above the jump control',()=>{const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:calc\(var\(--safe-bottom\) \+ 90px\)/);assert.doesNotMatch(css,/\.speed-controls\{position:absolute;left:/);});

test('PUPU-17 adds a temporary continuous character-size slider with a neutral 100 percent default',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="size-slider" type="range" min="50" max="150" step="1" value="100"/);assert.match(html,/aria-label="Hahmon koko"/);assert.match(css,/\.size-controls\{position:absolute;right:64px;bottom:/);assert.match(css,/\.size-controls input\{appearance:slider-vertical/);assert.match(source,/rabbitScale:1/);assert.match(source,/S\(playerScale,playerScale,playerScale\)/);assert.match(source,/st\.rabbitScale=Number\(sizeSlider\.value\)\/100/);});
test('PUPU-17 resets temporary character size to 100 percent when restarting the game without writing to shared character storage',()=>{assert.match(source,/st\.rabbitScale=1;updateSizeUI\(\);st\.keys\.clear\(\)/);assert.doesNotMatch(source,/localStorage\.setItem|indexedDB/);});

test('PUPU-18 normalizes analog input for continuous 360-degree movement',()=>{const a=load();for(const deg of [0,17,45,63,90,128,180,274,315]){const r=deg*Math.PI/180,v=a.normalizeInput(Math.cos(r),Math.sin(r));assert.ok(Math.abs(Math.hypot(v.x,v.z)-1)<1e-10);}assert.deepEqual(JSON.parse(JSON.stringify(a.normalizeInput(0,0))),{x:0,z:0});});
test('PUPU-18 camera-relative input and smooth turning support intermediate angles',()=>{const a=load(),v=a.cameraRelativeDirection(0,-1,0);assert.ok(Math.abs(v.x)<1e-10);assert.ok(Math.abs(v.z+1)<1e-10);const q=a.smoothAngle(3.1,-3.1,.5);assert.ok(Math.abs(Math.abs(q)-Math.PI)<.1);assert.match(source,/move-stick/);assert.match(source,/controlMode==='swipe'/);assert.match(source,/st\.velocityX/);});
test('PUPU-28 enables a dedicated dragon flight mode with a stable takeoff and landing state',()=>{const a=load(),caps=a.characterCapabilities('dragon');assert.equal(caps.flight,true);assert.equal(caps.jump,false);const state={y:0,vy:0,flying:true};for(let i=0;i<60;i++)a.stepDragonFlight(state,1/60);assert.ok(state.y>2.7&&state.y<=2.8);state.flying=false;state.vy=-1.2;for(let i=0;i<120;i++)a.stepDragonFlight(state,1/60);assert.equal(state.y,0);assert.equal(state.vy,0);assert.match(source,/caps\.flight\?\(st\.flying\?'Laskeudu':'Lähde lentoon'\)/);});
test('PUPU-28 places dragon eye camera ahead of the head rather than inside the body or wing span',()=>{const a=load(),pose=a.dragonEyeCamera({x:0,y:0,z:0,yaw:0,ground:0});assert.ok(pose.eye[2]>1);assert.ok(pose.center[2]>pose.eye[2]+5);assert.ok(pose.center[1]<pose.eye[1]);const turned=a.dragonEyeCamera({x:2,y:0,z:3,yaw:Math.PI/2,ground:1});assert.ok(turned.eye[0]>3);assert.ok(turned.center[0]>turned.eye[0]+5);assert.match(source,/selectedCharacter==='dragon'\)\{const pose=dragonEyeCamera/);});
test('PUPU-18 places the temporary size slider beside speed on the right edge',()=>{const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(css,/\.size-controls\{position:absolute;right:64px;bottom:/);assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:/);});

test('PUPU-19 includes inline critical styles and all three camera modes',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');assert.match(html,/<style id="pupu-critical-style">/);assert.match(html,/data-camera-mode="free"/);assert.match(html,/data-camera-mode="follow"/);assert.match(html,/data-camera-mode="eyes"/);assert.match(source,/st\.cameraBlend/);assert.match(source,/cameraMode==='eyes'/);assert.match(source,/cameraMode==='follow'/);});

test('PUPU-20 maps left and right joystick movement to the intended screen directions',()=>{const a=load();assert.ok(a.joystickDirection(-1,0).x>0);assert.ok(a.joystickDirection(1,0).x<0);assert.equal(a.joystickDirection(0,-1).z,-1);assert.equal(a.joystickDirection(0,1).z,1);assert.match(source,/direction=joystickDirection\(dx,dy\)/);});

const animationSource=fs.readFileSync(__dirname+'/board-source/board/liitutaulu/pupu-animation01.js','utf8');
function loadAnimation(){const c={window:{}};vm.createContext(c);vm.runInContext(animationSource,c,{filename:'pupu-animation01.js'});return c.window.AstralPupuAnimation01;}
test('PUPU-ANIM-01 exposes a deterministic sampler without editor dependencies',()=>{const a=loadAnimation();assert.equal(a.version,'PUPU-ANIM-01');assert.equal(typeof a.sample,'function');});
test('PUPU-ANIM-01 synchronises gait intensity and cadence continuously with speed',()=>{const a=loadAnimation(),slow=a.sample({time:1,speed:.2,maxSpeed:5.5}),fast=a.sample({time:1,speed:4.8,maxSpeed:5.5});assert.ok(fast.ratio>slow.ratio);assert.ok(fast.gait>slow.gait);assert.ok(fast.phase>slow.phase);assert.ok(slow.moving>=0&&fast.moving<=1);});
test('PUPU-ANIM-01 coordinates alternating limbs and keeps pose values finite',()=>{const p=loadAnimation().sample({time:.7,speed:3.2,maxSpeed:5.5}),a=p.angles;assert.notEqual(a['hip-L'],a['hip-R']);assert.notEqual(a['shoulder-L'],a['shoulder-R']);assert.ok(Object.values(a).every(Number.isFinite));});
test('PUPU-ANIM-01 adds a distinct airborne pose and coordinated landing compression',()=>{const a=loadAnimation(),ground=a.sample({time:.4,speed:1}),air=a.sample({time:.4,speed:1,airborne:true,verticalVelocity:3}),land=a.sample({time:.4,speed:1,verticalVelocity:-4,landing:true});assert.notEqual(air.angles['hip-L'],ground.angles['hip-L']);assert.ok(land.angles['spine-pitch']>ground.angles['spine-pitch']);});
test('PUPU-ANIM-01 coordinates turn lean and braking response',()=>{const a=loadAnimation(),straight=a.sample({time:1,speed:2}),turn=a.sample({time:1,speed:2,turnRate:2}),brake=a.sample({time:1,speed:2,braking:1});assert.notEqual(turn.angles['body-lean'],straight.angles['body-lean']);assert.ok(brake.angles.neck>straight.angles.neck);});
test('PUPU game loads and consumes the animation sampler in its render loop',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8'),game=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.js','utf8');assert.match(html,/pupu-animation01\.js/);assert.match(source,/AstralPupuAnimation01/);assert.match(source,/animatedFrame\(p,A\)/);assert.match(source,/jointSpecs\.get\(id\)/);});

const burrowSource=fs.readFileSync(__dirname+'/board-source/board/liitutaulu/pupu-animation22.js','utf8');
function loadBurrow(){const c={window:{}};vm.createContext(c);vm.runInContext(burrowSource,c,{filename:'pupu-animation22.js'});return c.window.AstralPupuAnimation22;}
test('PUPU-ANIM-22 provides articulated crouch, entry, underground crawl and emergence poses',()=>{const a=loadBurrow();assert.equal(a.version,'PUPU-ANIM-22');for(const phase of ['approach','enter','underground','emerge','recover']){const p=a.sample({phase,progress:.5,time:1});assert.ok(Object.values(p.angles).every(Number.isFinite));}assert.ok(a.sample({phase:'underground'}).rootDrop<0);});
test('PUPU-ANIM-22 is limited to fixed existing entrances and does not edit terrain',()=>{assert.match(source,/BURROWS=Object\.freeze/);assert.match(source,/st\.burrow/);assert.match(source,/burrow-west/);assert.match(source,/burrow-east/);assert.doesNotMatch(burrowSource,/terrainHeight|Excavation|createTunnel|digTerrain/);});
test('PUPU game loads and consumes PUPU-ANIM-22 through the shared joint pose renderer',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');assert.match(html,/pupu-animation22\.js/);assert.match(source,/AstralPupuAnimation22/);assert.match(source,/burrowPose\?\.angles/);assert.match(source,/animatedFrame\(p,A\)/);});

const undergroundSource=fs.readFileSync(__dirname+'/board-source/board/liitutaulu/pupu-underground23.js','utf8');
function loadUnderground(){const c={window:{}};vm.createContext(c);vm.runInContext(undergroundSource,c,{filename:'pupu-underground23.js'});return c.window.AstralPupuUnderground23;}
test('PUPU-UNDERGROUND-23 defines one bounded cave chamber and one connecting tunnel',()=>{const u=loadUnderground();assert.equal(u.version,'PUPU-UNDERGROUND-23');assert.equal(u.tunnel.length,7);assert.ok(u.chamber.radiusX<3&&u.chamber.radiusZ<3);assert.ok(u.sample(2.5).visible);assert.equal(u.sample(0).visible,false);});
test('Underground scene is loaded and replaces the surface terrain while rabbit is below ground',()=>{assert.match(fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8'),/pupu-underground23\.js/);assert.match(source,/AstralPupuUnderground23/);assert.match(source,/draw\(terrainMesh,mul\(vp,I\(\)\),I\(\),\[\.25,\.43,\.34\],null,cutaway\)/);assert.match(source,/for\(const c of cave\.crystals\)/);});

test('PUPU-LOAD-01 reports each failed module and blocks startup when any module is missing',()=>{
 const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');
 const names=['pupu-skeleton01.js','pupu-rig02.js','pupu-body03.js','pupu-animation01.js','pupu-animation22.js','pupu-underground23.js','pupu-material04.js','pupu-skin05.js','pupu-skin06.js','pupu-texture07.js'];
 for(const name of names){assert.match(html,new RegExp(name.replaceAll('.','\\.')+'.*onerror='));assert.match(source,new RegExp(name.replaceAll('.','\\.')));}
 assert.match(html,/astralPupuModuleError/);
 assert.match(source,/const missing=required\.filter/);
 assert.match(source,/Pupun lataus jäi kesken/);
});


test('PUPU-21 character selector switches rabbit fox and snake without resetting game state',()=>{
 const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');
 for(const id of ['rabbit','fox','snake'])assert.match(html,new RegExp('data-character="'+id+'"'));
 assert.match(source,/let selectedCharacter=wizardBuilt\.ok&&actorParts\.wizard\.length\?'wizard':dragonCharacter\?\.ok&&dragonRenderParts\.length>0\?'dragon':'fox'/);assert.match(source,/actorWorld\.selected=selectedCharacter/);
 assert.match(source,/selectedCharacter=character;[\s\S]{0,120}updateCharacterHud\(\);[\s\S]{0,100}parts=character==='dragon'\?\[\]:next\.map/);
 assert.match(source,/characterLibraryStatus/);
 assert.match(source,/Pelin eteneminen säilyi/);
 assert.doesNotMatch(source,/st\.collected=0.*setCharacter/);
});
test('PUPU-22 starts with the native wizard when available and keeps the authored fox fallback',async()=>{const fox=await import('./games/astral-chase/fox-character.mjs');const strokes=fox.toLiitutauluFoxStrokes();assert.ok(strokes.length>=40);assert.ok(strokes.every(s=>s.points.length>=36&&s.sourceId.startsWith('astral-fox-01:')&&s.jointName));assert.match(source,/characterDefaults\.fox\?\.length>=40/);assert.match(source,/let selectedCharacter=wizardBuilt\.ok&&actorParts\.wizard\.length\?'wizard':dragonCharacter\?\.ok&&dragonRenderParts\.length>0\?'dragon':'fox'/);assert.match(source,/parts=selectedCharacter==='wizard'\?actorParts\.wizard\.map[\s\S]{0,180}:selectedCharacter==='dragon'\?\[\]:actorParts\.fox\.map/);});
test('PUPU-23 scales the authored fox rig to a full character instead of a tiny orange clump',async()=>{const fox=await import('./games/astral-chase/fox-character.mjs');const strokes=fox.toLiitutauluFoxStrokes();const parts=load().strokesToGameParts(strokes);assert.ok(parts.length>=40);const extent=(p,axis)=>Math.sqrt(p.basis.reduce((sum,v,i)=>sum+(v[axis]*p.radii[i])**2,0));const low=Math.min(...parts.map(p=>p.center[1]-extent(p,1))),high=Math.max(...parts.map(p=>p.center[1]+extent(p,1)));assert.ok(high-low>=1.5&&high-low<=1.6,`fox height ${high-low}`);const left=Math.min(...parts.map(p=>p.center[0]-extent(p,0))),right=Math.max(...parts.map(p=>p.center[0]+extent(p,0)));assert.ok(right-left>.5);assert.ok(parts.every(p=>p.sourceStroke&&p.basis.length===3));assert.ok(new Set(parts.map(p=>p.color)).size>=4);});
test('PUPU-21 fox and snake fallback geometry retains stable source and rig hierarchy metadata',()=>{
 const a=load(),p=a.strokesToGameParts([{name:'Pää',sourceId:'astral-fox-01:head',jointName:'head',parentJoint:'neck',material:'fox-fur',color:'#d96b24',points:[[-1,0,0],[1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]}])[0];
 assert.equal(p.sourceId,'astral-fox-01:head');assert.equal(p.jointName,'head');assert.equal(p.parentJoint,'neck');assert.equal(p.bone,'head');assert.equal(p.material,'fox-fur');assert.ok(p.radii.every(Number.isFinite));
});
test('PUPU-21 cave exit requires reaching an opening and cannot loop at the entrance',()=>{
 assert.match(source,/const leaveBurrow=\(\)=>\{if\(!\['rabbit','snake'\]\.includes\(selectedCharacter\)\|\|!st\.underground\|\|st\.burrow\)return false/);
 assert.match(source,/burrows\.find\(b=>Math\.hypot\(b\.x-st\.x,b\.z-st\.z\)<\.58\)/);
 assert.match(source,/if\(st\.underground&&caps\.burrows\)leaveBurrow\(\)/g);
 assert.match(source,/burrowCooldown<=0/);
 assert.match(source,/heading>\.05/);
 assert.match(source,/if\(st\.underground&&travel>\.12&&burrows\.some\(b=>Math\.hypot\(b\.x-st\.x,b\.z-st\.z\)<\.58\)\)\{leaveBurrow\(\);\}/);
 assert.match(source,/st\.burrowCooldown=1\.0/);
});

test('PUPU-24 gives fox the same movement, jump and camera controls while reserving cave and carrot tasks for rabbit',()=>{
 const a=load(),fox=a.characterCapabilities('fox'),rabbit=a.characterCapabilities('rabbit'),snake=a.characterCapabilities('snake');
 assert.deepEqual(JSON.parse(JSON.stringify(fox)),{movement:true,jump:true,camera:true,burrows:false,carrots:false});
 assert.deepEqual(JSON.parse(JSON.stringify(rabbit)),{movement:true,jump:true,camera:true,burrows:true,carrots:true});
 assert.deepEqual(JSON.parse(JSON.stringify(snake)),{movement:true,jump:false,camera:true,burrows:false,carrots:false});
 const dragon=a.characterCapabilities('dragon');assert.deepEqual(JSON.parse(JSON.stringify(dragon)),{movement:true,jump:false,flight:true,camera:true,burrows:false,carrots:false});
 assert.match(source,/characterCapabilities\(selectedCharacter\)\.burrows/);
 assert.match(source,/characterCapabilities\(selectedCharacter\)\.carrots/);
 assert.match(source,/characterCapabilities\(selectedCharacter\)\.burrows/);
 assert.match(source,/cameraMode==='free'/);
 assert.match(source,/data-control="jump"/);
 assert.match(source,/speedValue\(st\.speedControl\)/);
 assert.match(source,/st\.rabbitScale/);
});
test('PUPU-24 fox cannot be transported through rabbit burrow entrances or collect carrots',()=>{
 assert.match(source,/if\(characterCapabilities\(selectedCharacter\)\.burrows&&!st\.underground/);
 assert.match(source,/if\(characterCapabilities\(selectedCharacter\)\.carrots\)for\(const c of carrots\)/);
 assert.match(source,/if\(st\.underground&&caps\.burrows\)leaveBurrow\(\)/);
});

test('PUPU-24 hides rabbit-only carrot progress while fox or snake is selected and gives clear character guidance',()=>{
 assert.match(source,/counterEl\.hidden=selectedCharacter!=='rabbit'/);
 assert.match(source,/Kettu ohjattavana: liiku, käänny ja hyppää/);
 assert.match(source,/Porkkanat kuuluvat pupulle/);
 assert.match(source,/Käärme ohjattavana: liiku kaikilla kuljettavilla pinnoilla/);
});

test('PUPU-25 rejects collapsed or incomplete saved fox packets and keeps the full Liitutaulu rig',()=>{
 const a=load(),valid=Array.from({length:42},(_,i)=>({center:[Math.sin(i)*.7,(i%7)*.12,Math.cos(i)*.8],radii:[.1,.12,.14],basis:[[1,0,0],[0,1,0],[0,0,1]],color:['#d96b24','#f5e4c8','#302723'][i%3]}));
 assert.equal(a.isUsableFoxParts(valid),true);
 assert.equal(a.isUsableFoxParts(valid.slice(0,1)),false);
 assert.equal(a.isUsableFoxParts(valid.map(p=>({...p,center:[0,.2,0]}))),false);
 assert.equal(a.isUsableFoxParts(valid.map(p=>({...p,color:'#d96b24'}))),false);
});

test('PUPU-26 game renderer reads up to three D17TB procedural texture layers from shared Liitutaulu strokes',()=>{
 const src=source;
 assert.match(src,/sourceStroke\?\.texture\?\.layers/);
 assert.match(src,/texturePattern=\{fur:1,scales:2,stripes:3/);
 assert.match(src,/layers\.slice\(0,3\)/);
 assert.match(src,/textureUniforms\(p\|\|\{\}\)/);
 assert.match(src,/draw\(ball,mul\(vp,m\),m,hex\(p\.color\),p\)/);assert.match(src,/resolveImageTexture/);assert.match(src,/astral\.character\.texture\.library\.v1/);assert.match(src,/draw\(ball,mul\(vp,model\),model,q\.color,p\)/);assert.match(src,/characterDefaults\.rabbit/);
});

test('PUPU-21 keeps surface and cave characters on their own render layers',()=>{assert.match(source,/actorLayer===activeLayer/);assert.match(source,/actor\.zone==='cave'\?'cave':'surface'/);assert.match(source,/layer==='cave'\?\-\(undergroundWorld\?\.depth\|\|1\.38\):\.22/);});
test('PUPU-21 cuts the terrain around the selected underground character, not around the free camera',()=>{assert.match(source,/varying vec3 worldPos/);assert.match(source,/worldPos=\(model\*vec4\(p,1\.0\)\)\.xyz/);assert.match(source,/smoothstep\(cutawayRadius-cutawaySoftness,cutawayRadius\+cutawaySoftness,d\)/);assert.match(source,/center:\[st\.x,st\.z\]/);assert.match(source,/radius:3\.7,softness:\.72/);assert.match(source,/draw\(terrainMesh,mul\(vp,I\(\)\),I\(\),\[\.25,\.43,\.34\],null,cutaway\)/);});

test('PUPU-27 disables jumping for snake while retaining shared movement, camera, speed and size controls',()=>{const snake=load().characterCapabilities('snake');assert.deepEqual(JSON.parse(JSON.stringify(snake)),{movement:true,jump:false,camera:true,burrows:false,carrots:false});assert.match(source,/else if\(caps\.jump\)\{if\(st\.underground&&caps\.burrows\)/);assert.match(source,/jumpButton\.disabled=!enabled/);assert.match(source,/jumpButton\.setAttribute\('aria-disabled'/);assert.match(source,/speedValue\(st\.speedControl\)/);assert.match(source,/st\.rabbitScale=Number\(sizeSlider\.value\)\/100/);assert.match(source,/S\(playerScale,playerScale,playerScale\)/);});

test('PUPU-27 lets snake leave the cave through an opening without a jump impulse',()=>{assert.match(source,/!\['rabbit','snake'\]\.includes\(selectedCharacter\)/);assert.match(source,/st\.vy=selectedCharacter==='rabbit'\?2\.8:0/);assert.match(source,/Käärme nousi pinnalle aukon kautta/);});

test('PUPU-31 jump control names the selected character and shows a loading state while the 3D view starts',()=>{
 assert.match(source,/jumpButton\.title=caps\.flight\?\(st\.flying\?'Laskeudu':'Lähde lentoon'\):enabled\?'Hyppää':selectedCharacter==='dragon'\?'Lohikäärme ei voi hypätä':selectedCharacter==='wizard'\?'Taikuri pysyy maan pinnalla':'Käärme ei voi hypätä'/);
 assert.match(source,/jumpButton\.setAttribute\('aria-label',jumpButton\.title\)/);
 assert.doesNotMatch(source,/'Hyppää':'Käärme ei voi hypätä'/);
 assert.match(source,/document\.getElementById\('astral-loading'\)\?\.remove\(\)/);
 const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');
 assert.match(html,/id="astral-loading"/);
 assert.match(html,/Ladataan Astral Chasen 3D-näkymää/);
 const publish=fs.readFileSync(__dirname+'/experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs','utf8');
 assert.ok(publish.includes('.replace(\'aria-label="Pupun pelimaailma"\',\'aria-label="Astral Chasen pelimaailma"\')'));
 assert.ok(publish.includes("!publicHtml.includes('Pupun pelimaailma')"));
 assert.ok(publish.includes('id="astral-loading"'));
});

test('PUPU-32 frames each character with its own follow distance and keeps long characters whole',()=>{
 const a=load(),r=a.cameraFollowFrame('rabbit',false,1),f=a.cameraFollowFrame('fox',false,1),sn=a.cameraFollowFrame('snake',false,1),d=a.cameraFollowFrame('dragon',false,1);
 assert.ok(r.distance>8&&r.distance<12);
 assert.ok(sn.distance>r.distance&&sn.distance>=12);
 assert.ok(d.distance>f.distance&&d.distance>=14);
 assert.ok(a.cameraMinDistance('snake',1)>a.cameraMinDistance('rabbit',1));
 assert.ok(a.cameraMinDistance('dragon',1)>a.cameraMinDistance('fox',1));
 assert.ok(a.cameraMinDistance('rabbit',1.5)>a.cameraMinDistance('rabbit',1));
 assert.match(source,/const frame=cameraFollowFrame\(selectedCharacter,st\.flying,st\.rabbitScale\)/);
 assert.match(source,/frame\.height\+st\.y/);
 assert.match(source,/dist=follow\?\(undergroundActive\?5\.2:frame\.distance\):st\.cameraDistance/);
 assert.match(source,/cameraMinDistance\(selectedCharacter,st\.rabbitScale\),Math\.min\(70,st\.cameraDistance/);
});
test('PUPU-32 follows the dragon up in flight instead of leaving it above the frame',()=>{
 const a=load(),ground=a.cameraFollowFrame('dragon',false,1),flying=a.cameraFollowFrame('dragon',true,1);
 assert.ok(flying.distance>ground.distance);
 assert.ok(flying.pitch<=ground.pitch);
 assert.match(source,/pitch:flying\?Math\.min\(f\.pitch,\.5\):f\.pitch/);
 assert.match(source,/cameraTarget=\{x:st\.x,z:st\.z\}/);
});
test('PUPU-32 eases the camera on character switch instead of snapping it',()=>{
 const setCharacter=source.slice(source.indexOf('const setCharacter='),source.indexOf('const animationSampler='));
 assert.doesNotMatch(setCharacter,/st\.cameraBlend=null/);
 assert.match(source,/st\.cameraBlend\.eye\[i\]\+=\(eye\[i\]-st\.cameraBlend\.eye\[i\]\)\*blend/);
 const publish=fs.readFileSync(__dirname+'/experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs','utf8');
 assert.ok(publish.includes('cameraMinDistance(selectedCharacter,st.rabbitScale)'));
});

test('PUPU-28 preserves the snake as a full segmented 3D model without inherited scale collapse',async()=>{
 const snake=await import('./games/astral-chase/snake-character.mjs'),strokes=snake.toLiitutauluSnakeStrokes(),parts=load().strokesToGameParts(strokes,1.55,2);
 assert.ok(strokes.length>=14, 'snake rig must contain body, head and facial geometry');
 assert.ok(parts.length>=14, 'snake conversion must preserve the articulated parts');
 const extent=(p,axis)=>Math.sqrt(p.basis.reduce((sum,v,i)=>sum+(v[axis]*p.radii[i])**2,0));
 const low=Math.min(...parts.map(p=>p.center[2]-extent(p,2))),high=Math.max(...parts.map(p=>p.center[2]+extent(p,2)));
 assert.ok(high-low>=1.45&&high-low<=1.75, 'snake body length must be normalized on its longitudinal axis');
 assert.ok(new Set(parts.map(p=>p.color)).size>=3, 'snake must retain head, scale and detail colors');
 assert.ok(parts.every(p=>p.sourceStroke&&p.sourceId?.startsWith('astral-snake-01:')&&p.jointName&&p.basis.length===3));
});

test('PUPU-29 rejects a stale one-ball snake save and accepts the full generated rig',async()=>{
 const game=load(),snake=await import('./games/astral-chase/snake-character.mjs');
 const full=game.strokesToGameParts(snake.toLiitutauluSnakeStrokes(),1.55,2);
 const stale=[{center:[0,0,0],radii:[.5,.5,.5],basis:[[1,0,0],[0,1,0],[0,0,1]],color:'#398c58',sourceId:'astral-snake-01:root',jointName:'root'}];
 assert.equal(game.isUsableSnakeParts(stale),false,'single green sphere must not be accepted as the snake');
 assert.equal(game.isUsableSnakeParts(full),true,'generated articulated snake must pass validation');
});

test('PUPU-30 skips local viewport updates when the original reactor renderer owns WebGL',()=>{assert.match(source,/if\(gl\)gl\.viewport\(0,0,canvas\.width,canvas\.height\)/);});


test('PUPU-31 exposes the Liitutaulu-native wizard as a playable Senaatintori character',async()=>{
 const adapter=await import('./games/astral-chase/liitutaulu-wizard-adapter.mjs');
 let made=0,animated=0;
 const oval=(name)=>({name,points:Array.from({length:36},(_,i)=>[Math.cos(i/36*Math.PI*2)*.2,.5+Math.sin(i/36*Math.PI*2)*.2,0]),color:'#8855aa'});
 const line=(name)=>({name,points:[[0,.5,0],[.2,.2,0]],color:'#332244'});
 const attachment={magician:()=>[oval('Taikurin pää'),oval('Taikurin vartalo'),line('Oikea olkavarsi'),line('Oikea kyynärvarsi'),line('Oikea kämmen'),line('Vasen olkavarsi'),line('Vasen kyynärvarsi'),line('Vasen kämmen'),line('Oikea jalka'),line('Vasen jalka')],hat:()=>[line('Hatun lieri')]};
 const model={makeParts(parts){made++;return [...parts,...Array.from({length:10},(_,i)=>oval('D16ZB detail '+i))];},animate(parts,entry,seconds){animated++;assert.ok(['idle','walk'].includes(entry.clip));assert.ok(Number.isFinite(seconds));}};
 const game={strokesToGameParts(parts){return parts.filter(p=>p.points.length>=6).map(p=>({name:p.name,center:[0,.8,0],radii:[.1,.1,.1],basis:[[1,0,0],[0,1,0],[0,0,1]],color:p.color}));}};
 const idle=adapter.buildWizardLiitutauluParts({attachment,model,game});
 const walk=adapter.buildWizardLiitutauluParts({attachment,model,game,seconds:1.2,velocity:.8});
 assert.equal(idle.ok,true);assert.equal(walk.ok,true);
 assert.ok(idle.parts.length>=10);assert.ok(idle.nativeParts>=10);
 assert.equal(idle.source,'Liitutaulu D08a + D16ZB');
 assert.equal(idle.animation,'idle');assert.equal(walk.animation,'walk');
 assert.equal(made,2);assert.equal(animated,2);
 assert.match(source,/wizardButton\.dataset\.character='wizard'/);
 assert.match(source,/setCharacter\('wizard'\)/);
 assert.match(source,/wizard:{distance:11/);
 assert.match(source,/selectedCharacter==='wizard'&&wizardAdapter/);
});

test('PUPU-33 keeps the wizard grounded and prevents wizard flight/jump capabilities',()=>{
 const a=load();assert.equal(a.characterCapabilities('wizard').jump,false);assert.equal(a.characterCapabilities('wizard').flight,undefined);assert.equal(a.characterCapabilities('dragon').flight,true);
});
test('PUPU-33 resolves wall collisions with substeps, body radius and wall sliding',()=>{
 const a=load(),wall=(x,z)=>x>=1&&x<=1.5&&z>=-1&&z<=1;
 const blocked=a.resolveSurfaceMovement({x:0,z:0,dx:2,dz:0,radius:.3,blockedAt:wall,maxSubstep:.1});
 assert.ok(blocked.x<.71,'wizard body must stop before the wall face');assert.equal(blocked.z,0);assert.equal(blocked.blockedX,true);
 const slide=a.resolveSurfaceMovement({x:0,z:0,dx:2,dz:1.5,radius:.2,blockedAt:wall,maxSubstep:.1});
 assert.ok(slide.x<.81,'wall collision must not pass through');assert.ok(slide.z>.5,'blocked movement should slide along the wall when the side is clear');
});
test('PUPU-33 exposes a single-finger direction window independent of camera controls',()=>{
 const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8'),css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');
 assert.match(html,/id="astral-direction-window"/);assert.match(html,/data-direction="stop"/);assert.match(source,/chooseDirection=key=>/);assert.match(source,/st\.autoDirection=vector\?/);assert.match(css,/\.direction-window/);
 assert.ok(css.includes('.touch-controls .move-stick,.move-mode-toggle{display:none!important}'));assert.match(html,/astral-direction-window-handle/);assert.match(html,/astral-direction-window-resize/);assert.match(source,/directionHandle\?\.addEventListener\('pointerdown'/);
});

test('PUPU-33 labels the wizard jump control as unavailable on the ground',()=>{assert.match(source,/Taikuri pysyy maan pinnalla/);});
