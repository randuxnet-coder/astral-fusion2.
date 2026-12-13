import test from 'node:test';
import assert from 'node:assert/strict';
import { createSenatintoriPupupeliAdapter } from './senatintori-pupupeli-adapter.mjs';

test('D15C native wizard residence geometry is available to Astral Seikka', async()=>{
  globalThis.window={AstralSeikkaMode:true};
  globalThis.document={documentElement:{lang:'fi'}};
  globalThis.localStorage={getItem:()=>null,setItem:()=>true};
  await import('../../board-source/board/liitutaulu/wizard-residence-d15c.js');
  const api=globalThis.window.AstralWizardResidenceD15C;
  assert.equal(typeof api?.gamePolygonsAt,'function');
  const faces=api.gamePolygonsAt([12.35,0,.28]);
  assert.ok(faces.length>100);
  assert.ok(faces.every(face=>face.v.length===3&&face.v.flat().every(Number.isFinite)));
  assert.ok(faces.some(face=>face.kind==='wizard:roof-slope'));
  assert.ok(faces.some(face=>face.kind==='wizard:tower-spire'));
});

test('Astral Seikka map objects build the house, pickup beam, flight and roof landing', async()=>{
  globalThis.window.AstralSeikkaMode=true;
  globalThis.window.AstralUfoD17A={makeParts:()=>({id:'fixture-ufo-d17a',list:[{points:[[-1,0,-1],[1,.1,-1],[1,0,1],[-1,0,1],[-1,0,-1]],color:'#78c9f7',width:.004}]})};
  const {createAstralSeikkaMapObjects}=await import('./astral-seikka-map-objects.mjs');
  const map=createSenatintoriPupupeliAdapter(data=>data);
  const houseGround=map.heightAt(12.35,.28);
  assert.notEqual(houseGround,null,'the selected house location must be on real Senaatintori ground');
  const objects=createAstralSeikkaMapObjects(data=>data,(x,z)=>map.heightAt(x,z));
  assert.ok(objects.houseMeshes.length>1);
  assert.ok(objects.ufoMeshes.length>0,'the original D17A {id,list} geometry must be converted into native WebGL meshes');
  assert.ok(objects.status().houseFaces>100);
  assert.ok(objects.ufoScale>1,'the normalized D17A geometry must be scaled to the park footprint');
  assert.ok(objects.ufoFootprint.width<=12*.82+1e-6);
  assert.ok(objects.ufoFootprint.depth<=12*.82+1e-6);
  assert.ok(objects.ufoHome.y>objects.ufoGround+7.3,'UFO altitude must be relative to the elevated park surface');
  assert.equal(objects.heightAt(objects.housePosition.x,objects.housePosition.z),objects.roofHeight);
  assert.equal(objects.blockedAt(11.6,.1),true);
  assert.equal(objects.blockedAt(objects.housePosition.x,objects.housePosition.z),false);
  const player={x:0,z:0,y:0};
  assert.equal(objects.startPickup(player),true);
  assert.equal(objects.startPickup(player),false);
  let landed=false;
  for(let i=0;i<140;i++) if(objects.step(.05,player)==='landed') landed=true;
  assert.equal(landed,true);
  assert.equal(objects.transporting,false);
  assert.ok(Math.abs(player.x-objects.housePosition.x)<1e-6);
  assert.ok(Math.abs(player.z-objects.housePosition.z)<1e-6);
  assert.equal(player.y,0,'the character should stand on the roof surface, not be offset above it');
});
