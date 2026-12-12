import assert from "node:assert/strict";
import test from "node:test";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";

class FakeVector3 {
  constructor(x,y,z){this.x=x;this.y=y;this.z=z;}
  addInPlace(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
  scale(k){return new FakeVector3(this.x*k,this.y*k,this.z*k);}
  add(v){return new FakeVector3(this.x+v.x,this.y+v.y,this.z+v.z);}
  copyFrom(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}
}
class FakeColor3 { constructor(r,g,b){this.r=r;this.g=g;this.b=b;} }
class FakeScene { constructor(engine){this.engine=engine;} dispose(){} }
FakeScene.FOGMODE_LINEAR=3;
class FakeCamera {
  constructor(name,position,scene){
    this.name=name;this.position=position;this.scene=scene;
    this.rotation={x:0,y:0,z:0};this.inputs={removeByType(){}};
  }
  setTarget(target){this.target=target;}
  getDirection(local){return local.x?new FakeVector3(1,0,0):local.y?new FakeVector3(0,1,0):new FakeVector3(0,0,1);}
  attachControl(canvas){this.canvas=canvas;}
  detachControl(){}
  getClassName(){return "UniversalCamera";}
}
class FakeLight {
  constructor(name,vector,scene){this.name=name;this.vector=vector;this.scene=scene;}
}
class FakeCanvas {
  constructor(){this.listeners=new Map();this.style={touchAction:"pan-y"};}
  addEventListener(name,fn){this.listeners.set(name,fn);}
  removeEventListener(name){this.listeners.delete(name);}
  setPointerCapture(){}
  fire(name,event){this.listeners.get(name)?.({...event,preventDefault(){this.prevented=true;}});}
}
function fakeBabylon(){
  return {
    Scene:FakeScene,UniversalCamera:FakeCamera,Vector3:FakeVector3,Color3:FakeColor3,
    HemisphericLight:FakeLight,DirectionalLight:FakeLight,
  };
}
function close(actual,expected,label){
  assert.ok(Math.abs(actual-expected)<0.005,`${label}: ${actual} !== ${expected}`);
}
function create(){
  const Babylon=fakeBabylon(),scene=new FakeScene({}),canvas=new FakeCanvas();
  const runtime=createSenaatintoriGraphicsScene(Babylon,{},canvas,scene);
  return {Babylon,scene,canvas,runtime};
}

test("the world uses a free UniversalCamera with no map collision or gravity",()=>{
  const {scene,runtime}=create();
  assert.equal(runtime.camera.getClassName(),"UniversalCamera");
  assert.equal(runtime.camera.checkCollisions,false);
  assert.equal(runtime.camera.applyGravity,false);
  assert.equal(scene.collisionsEnabled,true,"the scene collision system remains available to other systems");
  assert.equal(runtime.camera.lowerRadiusLimit,undefined);
  assert.equal(runtime.camera.upperRadiusLimit,undefined);
  assert.equal(runtime.camera.lowerBetaLimit,undefined);
  assert.equal(runtime.camera.upperBetaLimit,undefined);
  assert.equal(runtime.camera.maxZ,0,"the far clipping plane is infinite, not a distance/zoom cap");
  runtime.dispose();
});

test("the default camera is aimed at the park and reset restores its free-flight pose",()=>{
  const {runtime}=create();
  assert.equal(runtime.camera.target.x,0);
  assert.equal(runtime.camera.target.y,6);
  assert.equal(runtime.camera.target.z,10);
  const initial={x:runtime.camera.position.x,y:runtime.camera.position.y,z:runtime.camera.position.z};
  runtime.camera.position.x+=900;
  runtime.resetCamera();
  assert.deepEqual([runtime.camera.position.x,runtime.camera.position.y,runtime.camera.position.z],[initial.x,initial.y,initial.z]);
  assert.equal(runtime.camera.target.y,6);
  runtime.dispose();
});

test("the view target is always projected forward from the current camera position",()=>{
  const {runtime}=create();
  runtime.camera.position.copyFrom(new FakeVector3(4,5,6));
  const target=runtime.getViewTarget(100);
  assert.deepEqual(target,new FakeVector3(4,5,106));
  runtime.dispose();
});

test("pointer look, two-pointer translation and wheel travel are not clamped",()=>{
  const {canvas,runtime}=create();
  const camera=runtime.camera;
  assert.equal(canvas.style.touchAction,"none","mobile pointer gestures must not be intercepted by page scrolling");
  canvas.fire("pointerdown",{pointerId:1,pointerType:"mouse",button:0,clientX:10,clientY:10});
  canvas.fire("pointermove",{pointerId:1,pointerType:"mouse",button:0,clientX:30,clientY:20});
  assert.notEqual(camera.rotation.y,0);
  assert.notEqual(camera.rotation.x,0);
  canvas.fire("pointerup",{pointerId:1});
  const before=camera.position.z;
  canvas.fire("wheel",{deltaY:-100});
  assert.ok(camera.position.z>before,"wheel travel moves along the view direction");
  const x=camera.position.x;
  canvas.fire("pointerdown",{pointerId:2,pointerType:"touch",button:0,clientX:0,clientY:0});
  canvas.fire("pointerdown",{pointerId:3,pointerType:"touch",button:0,clientX:100,clientY:0});
  canvas.fire("pointermove",{pointerId:3,pointerType:"touch",button:0,clientX:300,clientY:0});
  assert.notEqual(camera.position.x,x,"pinch/centroid gesture translates the camera without a radius limit");
  runtime.dispose();
  assert.equal(canvas.listeners.size,0,"all custom pointer listeners are detached");
  assert.equal(canvas.style.touchAction,"pan-y","the canvas touch-action style is restored on dispose");
});

test("the scene uses daylight and linear distance fog",()=>{
  const created=[];
  class RecordingLight extends FakeLight { constructor(...args){super(...args);created.push(this);} }
  const Babylon={...fakeBabylon(),HemisphericLight:RecordingLight,DirectionalLight:RecordingLight};
  const scene=new FakeScene({}),canvas=new FakeCanvas();
  const runtime=createSenaatintoriGraphicsScene(Babylon,{},canvas,scene);
  const ambient=created.find(light=>light.name==="senatintori-day-ambient");
  assert.ok(ambient);
  close(ambient.intensity,0.82,"ambient intensity");
  close(ambient.diffuseColor.r,0.84,"ambient sky red");
  const sun=created.find(light=>light.name==="senatintori-sunlight");
  assert.ok(sun);
  assert.equal(sun.shadowEnabled,true);
  assert.equal(scene.fogMode,3);
  assert.equal(scene.fogStart,200);
  assert.equal(scene.fogEnd,480);
  close(scene.fogColor.r,0.706,"fog red");
  runtime.dispose();
});
