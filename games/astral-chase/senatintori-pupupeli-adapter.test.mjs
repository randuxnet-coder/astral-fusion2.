import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSenatintoriPupupeliAdapter } from './senatintori-pupupeli-adapter.mjs';

test('Senaatintori is the playable Pupupeli world with real map geometry',()=>{
  const adapter=createSenatintoriPupupeliAdapter(data=>data);
  const info=adapter.describe();
  assert.equal(info.schema,'astral.world.senatintori.v1');
  assert.ok(info.counts.triangles>70000);
  assert.ok(adapter.meshes.length>0);
  for(const item of adapter.meshes){
    assert.ok(item.mesh.v instanceof Float32Array);
    assert.ok(item.mesh.i instanceof Uint16Array);
    assert.ok(item.mesh.i.length>0);
    let maxIndex=0; for(const index of item.mesh.i) if(index>maxIndex) maxIndex=index; assert.ok(maxIndex<60000);
  }
  assert.deepEqual(adapter.origin,{x:20,z:-74});
  assert.equal(adapter.start.x,0);
  assert.equal(adapter.start.z,0);
  assert.ok(adapter.heightAt(adapter.start.x,adapter.start.z)>0.5,'the Astral start must now sit on the raised Cathedral-side park');
});

test('three carrots are placed on walkable map surfaces',()=>{
  const adapter=createSenatintoriPupupeliAdapter(data=>data);
  assert.equal(adapter.carrots.length,3);
  for(const carrot of adapter.carrots){
    assert.notEqual(adapter.heightAt(carrot.x,carrot.z),null);
    assert.equal(adapter.world.obstacleAt(carrot.x+adapter.origin.x,carrot.z+adapter.origin.z),null);
  }
});

test('map boundary and building collisions block movement',()=>{
  const adapter=createSenatintoriPupupeliAdapter(data=>data);
  assert.equal(adapter.stepBlocked(0,0,500,500),true);
  assert.equal(adapter.stepBlocked(0,0,-16,-72),true);
});

test('existing game loop uses the map adapter and is no longer limited to the old arena',()=>{
  const game=readFileSync(new URL('../../board-source/board/pupupeli/game.js',import.meta.url),'utf8');
  assert.match(game,/senatintori-pupupeli-adapter\.mjs/);
  assert.match(game,/senatintoriGameWorld\.stepBlocked\(ox,oz,nx,nz\)/);
  assert.match(game,/for\(const terrain of senatintoriGameWorld\.meshes\)/);
  assert.match(game,/T\(-senatintoriGameWorld\.origin\.x,0,-senatintoriGameWorld\.origin\.z\)/);
  assert.match(game,/draw\(terrain\.mesh,mul\(vp,mapTransform\),mapTransform/);
  assert.doesNotMatch(game,/Math\.max\(st\.underground\?-5\.25:-10/);
});

test('cathedral-side park is a real 3D terrain square joined to the map ground',()=>{
  const adapter=createSenatintoriPupupeliAdapter(data=>data);
  const park=adapter.parkTerrain;
  assert.ok(park,'park terrain must be created on valid, unobstructed map ground');
  assert.equal(park.id,'cathedral-east-park-square');
  assert.deepEqual(park.bounds,{min:[14,-80],max:[26,-68]});
  assert.equal(park.vertexCount,169);
  assert.equal(park.triangleCount,288);
  assert.ok(park.maxHeight-park.minHeight>0.5,'terrain must have real height variation');
  assert.ok(adapter.meshes.some(item=>item.mesh===park.mesh.mesh),'terrain mesh must be included in the live map render list');
  const edge=adapter.heightAt(-6,-6);
  const center=adapter.heightAt(0,0);
  assert.notEqual(edge,null);
  assert.ok(center>edge+0.5,'center of terrain should rise above its joined perimeter');
  const outside=adapter.heightAt(7,0);
  assert.notEqual(outside,null,'the adjoining map ground must remain walkable');
  assert.ok(center>outside+0.5,'the park relief must be distinct from the surrounding flat map ground');
  assert.equal(adapter.stepBlocked(0,0,0.5,0),false,'gentle terrain movement must remain traversable in Astral-local coordinates');
});

test('the first controllable character starts as the Liitutaulu rabbit on the Senaatintori park origin',()=>{
  const game=readFileSync(new URL('../../board-source/board/pupupeli/game.js',import.meta.url),'utf8');
  assert.match(game,/actorWorld\.rabbit\.x=0;actorWorld\.rabbit\.z=0/);
  assert.match(game,/actorWorld\.selected='rabbit'/);
  assert.match(game,/let selectedCharacter='rabbit';let parts=actorParts\.rabbit\.map/);
  assert.match(game,/ensureSharedPupuMesh\(\)/);
  assert.match(game,/sharedPupuRuntime\.uploadPupuRuntimeMeshes/);
  assert.match(game,/sharedPupuMeshApi\.buildAnimationPoseChannels/);
  const adapter=createSenatintoriPupupeliAdapter(data=>data);
  assert.ok(adapter.heightAt(0,0)>0.5,'the initial rabbit position must be on the raised park terrain');
  assert.equal(adapter.stepBlocked(0,0,0.5,0),false,'the first movement step must be traversable');
});
