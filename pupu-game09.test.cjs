const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const source=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.js','utf8');
function load(){const body={build(){return{surfaceParts:Array.from({length:34},(_,i)=>({name:'part-'+i,color:'#e9e4d7',pupuMaterial:'fur',pupuSkinBone:'bone-'+i,pupuTextureFrame:{center:[i/10,.5,0],radii:[.2,.3,.4],basis:[[1,0,0],[0,1,0],[0,0,1]]}}))};}};const c={window:{AstralPupuBody03:body},document:{getElementById(){return null;},readyState:'complete'},console};vm.createContext(c);vm.runInContext(source,c,{filename:'pupupeli/game.js'});return c.window.AstralPupuGame09;}
test('PUPU-09 exposes a standalone game API without opening the editor',()=>{const a=load();assert.equal(a.version,'PUPU-09');assert.equal(a.validate().ok,true);assert.equal(a.validate().editorLoaded,false);});
test('PUPU-09 uses shared volumetric rabbit anatomy and preserves bone/material tags',()=>{const w=load().buildWorld();assert.equal(w.source,'shared-pupu-body03');assert.equal(w.parts.length,34);assert.equal(w.parts[0].bone,'bone-0');assert.equal(w.parts[0].material,'fur');assert.deepEqual(Array.from(w.parts[0].center),[0,.5,0]);});
test('PUPU-09 has its own collect-three-carrots objective and touch controls',()=>{const w=load().buildWorld();assert.equal(w.objective.target,3);assert.equal(w.carrots.length,3);assert.ok(w.controls.includes('touch'));assert.ok(w.controls.includes('W'));});
test('PUPU-09 does not import the Liitutaulu editor or use editor persistence',()=>{assert.doesNotMatch(source,/AstralBoard3D|AstralAnimationBridge|localStorage|indexedDB|document\.write|fetch\(/);assert.match(source,/AstralPupuBody03/);assert.match(source,/pupu-world/);});
test('PUPU-10 launches as a full-screen world with only translucent game controls',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="pupu-world"/);assert.doesNotMatch(html,/<header|<footer|id="welcome"|id="start-game"/);assert.match(html,/data-control="jump"/);assert.match(css,/#game,\.stage\{position:fixed;inset:0/);assert.match(css,/opacity:\.78/);assert.match(source,/updateCameraUI\(\);start\(\);/);});

test('PUPU-11 provides multi-level terrain and terrain-aware carrot placement',()=>{assert.match(source,/const terrainHeight=/);assert.match(source,/const terrainMesh=/);assert.match(source,/terrainHeight\(st\.x,st\.z\)/);assert.match(source,/terrainHeight\(c\.x,c\.z\)/);assert.match(source,/draw\(terrainMesh/);});
test('PUPU-11 maps forward to negative Z and keeps the selected direction until toggled off',()=>{assert.match(source,/arrowup:\{x:0,z:-1\}/);assert.match(source,/arrowdown:\{x:0,z:1\}/);assert.match(source,/moveInput:\{x:0,z:0\}/);assert.match(source,/normalizeInput\(dx,dy\)/);assert.match(source,/if\(directionFor\(k\)\)st\.keys\.add\(k\)/);});
test('PUPU-11 touch direction controls select a persistent direction rather than requiring a hold',()=>{assert.match(source,/joystick\?\.addEventListener\('pointerdown'/);assert.match(source,/releaseStick/);});

test('PUPU-13 aligns the rabbit face with all four selected travel directions',()=>{const a=load();const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} != ${y}`);near(a.directionYaw(0,-1),Math.PI);near(a.directionYaw(0,1),0);near(a.directionYaw(1,0),Math.PI/2);near(a.directionYaw(-1,0),-Math.PI/2);assert.match(source,/st\.yaw=smoothAngle\(st\.yaw,targetYaw/);});
test('PUPU-12 starts with an independent elevated overview camera rather than following the rabbit',()=>{assert.match(source,/cameraMode:'follow'/);assert.match(source,/cameraTarget:\{x:0,z:0\}/);assert.match(source,/V\(st\.cameraBlend\.eye,st\.cameraBlend\.center\)/);assert.doesNotMatch(source,/V\(\[st\.x\+Math\.sin/);});
test('PUPU-12 offers free camera, recenter and touch orbit-pan-zoom controls',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');assert.match(html,/data-camera-mode="free"/);assert.match(html,/data-camera-mode="follow"/);assert.match(html,/data-camera-mode="eyes"/);assert.match(html,/id="center-rabbit"/);assert.match(source,/cameraMode==='free'/);assert.match(source,/cameraTarget=\{x:st\.x,z:st\.z\}/);assert.match(source,/st\.cameraYaw=gesture\.yaw/);assert.match(source,/st\.cameraDistance=Math\.max\(7/);assert.match(source,/st\.cameraTarget=\{x:gesture\.target\.x/);});

test('PUPU-15 maps a continuous slider to smoothly increasing, accelerating speed',()=>{const a=load();assert.equal(a.speedValue(0),.35);assert.ok(a.speedValue(25)>a.speedValue(0));assert.ok(a.speedValue(50)>a.speedValue(25));assert.ok(a.speedValue(100)>a.speedValue(50));assert.ok((a.speedValue(100)-a.speedValue(50))>(a.speedValue(50)-a.speedValue(0)));assert.match(source,/speedValue\(st\.speedControl\)/);});
test('PUPU-15 keeps the translucent vertical speed slider vertical',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="speed-slider"/);assert.match(html,/type="range"/);assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:/);assert.match(css,/flex-direction:column/);assert.match(css,/slider-vertical/);});

test('PUPU-16 keeps the rabbit at its original visible scale and uses the selected speed on both axes',()=>{assert.match(source,/rabbitScale:1/);assert.match(source,/S\(st\.rabbitScale,st\.rabbitScale,st\.rabbitScale\)/);assert.match(source,/st\.z\+st\.velocityZ\*dt/);assert.doesNotMatch(source,/speedValue\(st\.speedMode\)/);});
test('PUPU-16 places the vertical speed slider at the right edge above the jump control',()=>{const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:calc\(var\(--safe-bottom\) \+ 90px\)/);assert.doesNotMatch(css,/\.speed-controls\{position:absolute;left:/);});

test('PUPU-17 adds a temporary continuous rabbit-size slider with a neutral 100 percent default',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(html,/id="size-slider" type="range" min="50" max="150" step="1" value="100"/);assert.match(html,/aria-label="Pupun koko"/);assert.match(css,/\.size-controls\{position:absolute;right:64px;bottom:/);assert.match(css,/\.size-controls input\{appearance:slider-vertical/);assert.match(source,/rabbitScale:1/);assert.match(source,/S\(st\.rabbitScale,st\.rabbitScale,st\.rabbitScale\)/);assert.match(source,/st\.rabbitScale=Number\(sizeSlider\.value\)\/100/);});
test('PUPU-17 resets temporary rabbit size to 100 percent when restarting the game',()=>{assert.match(source,/st\.rabbitScale=1;updateSizeUI\(\);st\.keys\.clear\(\)/);assert.doesNotMatch(source,/localStorage|indexedDB/);});

test('PUPU-18 normalizes analog input for continuous 360-degree movement',()=>{const a=load();for(const deg of [0,17,45,63,90,128,180,274,315]){const r=deg*Math.PI/180,v=a.normalizeInput(Math.cos(r),Math.sin(r));assert.ok(Math.abs(Math.hypot(v.x,v.z)-1)<1e-10);}assert.deepEqual(JSON.parse(JSON.stringify(a.normalizeInput(0,0))),{x:0,z:0});});
test('PUPU-18 camera-relative input and smooth turning support intermediate angles',()=>{const a=load(),v=a.cameraRelativeDirection(0,-1,0);assert.ok(Math.abs(v.x)<1e-10);assert.ok(Math.abs(v.z+1)<1e-10);const q=a.smoothAngle(3.1,-3.1,.5);assert.ok(Math.abs(Math.abs(q)-Math.PI)<.1);assert.match(source,/move-stick/);assert.match(source,/controlMode==='swipe'/);assert.match(source,/st\.velocityX/);});
test('PUPU-18 places the temporary size slider beside speed on the right edge',()=>{const css=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.css','utf8');assert.match(css,/\.size-controls\{position:absolute;right:64px;bottom:/);assert.match(css,/\.speed-controls\{position:absolute;right:14px;bottom:/);});

test('PUPU-19 includes inline critical styles and all three camera modes',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');assert.match(html,/<style id="pupu-critical-style">/);assert.match(html,/data-camera-mode="free"/);assert.match(html,/data-camera-mode="follow"/);assert.match(html,/data-camera-mode="eyes"/);assert.match(source,/st\.cameraBlend/);assert.match(source,/cameraMode==='eyes'/);assert.match(source,/cameraMode==='follow'/);});

test('PUPU-20 maps left and right joystick movement to the intended screen directions',()=>{const a=load();assert.ok(a.joystickDirection(-1,0).x>0);assert.ok(a.joystickDirection(1,0).x<0);assert.equal(a.joystickDirection(0,-1).z,-1);assert.equal(a.joystickDirection(0,1).z,1);assert.match(source,/direction=joystickDirection\(dx,dy\)/);});
test('PUPU-21 keeps the free camera zoom range at 7–70, including underground',()=>{
 assert.match(source,/cameraMode==='free'\)st\.cameraDistance=Math\.max\(7,Math\.min\(70/);
 assert.match(source,/dist=follow\?\(undergroundActive\?5\.2:8\):st\.cameraDistance/);
 assert.match(source,/st\.cameraDistance=Math\.max\(7,Math\.min\(70/);
});
test('PUPU-22 uses a clearance-aware cave boundary for the chamber and tunnel',()=>{
 const a=load();
 assert.equal(a.pointInsideBurrow(.05,.18),true,'chamber center is traversable');
 assert.equal(a.pointInsideBurrow(-3.065,3.0),true,'tunnel centerline is traversable');
 assert.equal(a.pointInsideBurrow(-2.664,3.446),false,'rabbit clearance keeps its body away from tunnel wall');
});
test('PUPU-22 swept collision prevents diagonal high-speed tunnelling through cave walls',()=>{
 const a=load(),start={x:-3.065,z:3.0},result=a.resolveBurrowMotion(start,{x:8.9,z:-8});
 assert.equal(a.pointInsideBurrow(result.x,result.z),true,'resolved position remains inside the cave');
 assert.ok(result.blockedX||result.blockedZ,'wall contact is reported');
 assert.ok(Math.hypot(result.x-start.x,result.z-start.z)<Math.hypot(8.9,-8),'movement is stopped at the wall');
 assert.throws(()=>a.resolveBurrowMotion(start,{x:1000,z:-1000}),/burrow-motion-too-large/);
});
test('PUPU-22 collision permits tangential sliding instead of freezing all movement',()=>{
 const a=load(),start={x:-3.3428742677,z:3.5859273772},result=a.resolveBurrowMotion(start,{x:1.0704403155,z:-.1554269311});
 assert.equal(a.pointInsideBurrow(result.x,result.z),true);
 assert.ok(result.blockedX||result.blockedZ,'outward component meets the wall');
 assert.ok(Math.hypot(result.x-start.x,result.z-start.z)>.1,'legal tangential movement is preserved');
});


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
test('Underground scene is loaded and replaces the surface terrain while rabbit is below ground',()=>{assert.match(fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8'),/pupu-underground23\.js/);assert.match(source,/AstralPupuUnderground23/);assert.match(source,/if\(!undergroundActive\)draw\(terrainMesh/);assert.match(source,/for\(const c of cave\.crystals\)/);});

test('PUPU-LOAD-01 reports each failed module and blocks startup when any module is missing',()=>{
 const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8');
 const names=['pupu-skeleton01.js','pupu-rig02.js','pupu-body03.js','pupu-animation01.js','pupu-animation22.js','pupu-underground23.js','pupu-material04.js','pupu-skin05.js','pupu-skin06.js','pupu-texture07.js'];
 for(const name of names){assert.match(html,new RegExp(name.replaceAll('.','\\.')+'.*onerror='));assert.match(source,new RegExp(name.replaceAll('.','\\.')));}
 assert.match(html,/astralPupuModuleError/);
 assert.match(source,/const missing=required\.filter/);
 assert.match(source,/Pupun lataus jäi kesken/);
});
