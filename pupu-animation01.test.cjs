const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/board-source/board/liitutaulu/pupu-animation01.js','utf8');
function load(){const c={window:{}};vm.createContext(c);vm.runInContext(source,c,{filename:'pupu-animation01.js'});return c.window.AstralPupuAnimation01;}
test('PUPU-ANIM-01 exposes a deterministic sampler without editor dependencies',()=>{const a=load();assert.equal(a.version,'PUPU-ANIM-01');assert.equal(typeof a.sample,'function');});
test('PUPU-ANIM-01 synchronises gait intensity and cadence continuously with speed',()=>{const a=load(),slow=a.sample({time:1,speed:.2,maxSpeed:5.5}),fast=a.sample({time:1,speed:4.8,maxSpeed:5.5});assert.ok(fast.ratio>slow.ratio);assert.ok(fast.gait>slow.gait);assert.ok(fast.phase>slow.phase);assert.ok(slow.moving>=0&&fast.moving<=1);});
test('PUPU-ANIM-01 coordinates alternating limbs and keeps pose values finite',()=>{const p=load().sample({time:.7,speed:3.2,maxSpeed:5.5}),a=p.angles;assert.notEqual(a['hip-L'],a['hip-R']);assert.notEqual(a['shoulder-L'],a['shoulder-R']);assert.ok(Object.values(a).every(Number.isFinite));});
test('PUPU-ANIM-01 adds a distinct airborne pose and coordinated landing compression',()=>{const a=load(),ground=a.sample({time:.4,speed:1}),air=a.sample({time:.4,speed:1,airborne:true,verticalVelocity:3}),land=a.sample({time:.4,speed:1,verticalVelocity:-4,landing:true});assert.notEqual(air.angles['hip-L'],ground.angles['hip-L']);assert.ok(land.angles['spine-pitch']>ground.angles['spine-pitch']);});
test('PUPU-ANIM-01 coordinates turn lean and braking response',()=>{const a=load(),straight=a.sample({time:1,speed:2}),turn=a.sample({time:1,speed:2,turnRate:2}),brake=a.sample({time:1,speed:2,braking:1});assert.notEqual(turn.angles['body-lean'],straight.angles['body-lean']);assert.ok(brake.angles.neck>straight.angles.neck);});
test('PUPU game loads and consumes the animation sampler in its render loop',()=>{const html=fs.readFileSync(__dirname+'/board-source/board/pupupeli/index.html','utf8'),game=fs.readFileSync(__dirname+'/board-source/board/pupupeli/game.js','utf8');assert.match(html,/pupu-animation01\.js/);assert.match(game,/AstralPupuAnimation01/);assert.match(game,/animatedFrame\(p,A\)/);assert.match(game,/jointSpecs\.get\(id\)/);});
