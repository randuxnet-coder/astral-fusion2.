import test from "node:test";
import assert from "node:assert/strict";
import * as Babylon from "@babylonjs/core";
import { createVehicle8x8Test01 } from "./vehicle-8x8-test01.mjs";

function makeVehicle(){
  const engine=new Babylon.NullEngine({renderWidth:320,renderHeight:240});
  const scene=new Babylon.Scene(engine);
  const vehicle=createVehicle8x8Test01(Babylon,scene,{includeWorksiteProps:false});
  return {engine,scene,vehicle};
}

test("scissor stages share real end pivots and stay attached to the upper carriage",()=>{
  const {engine,scene,vehicle}=makeVehicle();
  try{
    const turn=scene.getTransformNodeByName("rotating-platform-turntable");
    const top=scene.getTransformNodeByName("scissor-lift-top-frame");
    const tip=scene.getTransformNodeByName("scissor-platform-tipping-hinge");
    const deck=scene.getTransformNodeByName("scissor-platform");
    assert.equal(top.parent,turn);
    assert.equal(tip.parent,top);
    assert.equal(deck.parent,tip);

    for(let i=0;i<8;i++){
      const leftA=scene.getMeshByName("scissor-stage-"+i+"-a-left");
      const leftB=scene.getMeshByName("scissor-stage-"+i+"-b-left");
      const rightA=scene.getMeshByName("scissor-stage-"+i+"-a-right");
      const rightB=scene.getMeshByName("scissor-stage-"+i+"-b-right");
      for(const member of [leftA,leftB,rightA,rightB]){
        assert.ok(member,"every scissor arm exists");
        assert.equal(member.parent,turn);
      }
      assert.ok(Math.abs(leftA.position.x-leftB.position.x)<1e-9);
      assert.ok(Math.abs(leftA.position.y-leftB.position.y)<1e-9);
      assert.ok(leftA.rotation.z*leftB.rotation.z<0,"crossed arms rotate in opposite directions");
      assert.ok(Math.abs(rightA.position.y-rightB.position.y)<1e-9);
    }
    assert.equal(scene.getMeshByName("scissor-end-pin-0-left").parent,turn);
    assert.equal(scene.getMeshByName("scissor-end-pin-8-right").parent,top);
    assert.equal(scene.getMeshByName("scissor-stage-3-cross-pin-left").parent,turn);

    const initialTopY=top.position.y;
    const initialAngle=scene.getMeshByName("scissor-stage-0-a-left").rotation.z;
    vehicle.lift(3);
    assert.ok(top.position.y>initialTopY,"upper carriage rises with the scissor stack");
    assert.notEqual(scene.getMeshByName("scissor-stage-0-a-left").rotation.z,initialAngle);
  }finally{
    vehicle.dispose();
    scene.dispose();
    engine.dispose();
  }
});

test("scissor deck tips around its own hinge while the lift carriage remains attached",()=>{
  const {engine,scene,vehicle}=makeVehicle();
  try{
    const top=scene.getTransformNodeByName("scissor-lift-top-frame");
    const tip=scene.getTransformNodeByName("scissor-platform-tipping-hinge");
    const sleeve=scene.getMeshByName("scissor-tip-hydraulic-sleeve-left");
    const rod=scene.getMeshByName("scissor-tip-hydraulic-rod-left");
    const topY=top.position.y;
    const initialSleeveLength=sleeve.scaling.y;
    const initialRodLength=rod.scaling.y;

    vehicle.tiltPlatform(.35);
    assert.ok(Math.abs(tip.rotation.x-.35)<1e-9);
    assert.equal(top.rotation.x,0,"the scissor carriage does not rotate with the deck");
    assert.equal(tip.parent,top,"deck hinge remains attached to upper carriage");
    assert.notEqual(sleeve.scaling.y,initialSleeveLength,"hydraulic sleeve geometry follows the hinge stroke");
    assert.notEqual(rod.scaling.y,initialRodLength,"hydraulic rod geometry follows the hinge stroke");
    assert.equal(top.position.y,topY,"tipping does not detach or move the scissor carriage");
  }finally{
    vehicle.dispose();
    scene.dispose();
    engine.dispose();
  }
});

test("loader and excavator moving members form continuous parented joint chains",()=>{
  const {engine,scene,vehicle}=makeVehicle();
  try{
    const parentOf=(name)=>scene.getTransformNodeByName(name)?.parent;
    assert.equal(parentOf("front-telescopic-boom-outer"),scene.getTransformNodeByName("front-telescopic-boom-pivot"));
    assert.equal(parentOf("front-loader-bucket-pivot"),scene.getTransformNodeByName("front-boom-section-fifth"));
    assert.equal(parentOf("front-loader-bucket-tool"),scene.getTransformNodeByName("front-loader-bucket-pivot"));
    assert.equal(parentOf("excavator-main-boom-extension"),scene.getTransformNodeByName("excavator-boom-pivot"));
    assert.equal(parentOf("excavator-dipper-pivot"),scene.getTransformNodeByName("excavator-main-boom-extension"));
    assert.equal(parentOf("excavator-dipper-extension"),scene.getTransformNodeByName("excavator-dipper-pivot"));
    assert.equal(parentOf("excavator-rototilt-base"),scene.getTransformNodeByName("excavator-dipper-extension"));
    const boomPivot=scene.getTransformNodeByName("excavator-boom-pivot");
    const mainBoom=scene.getMeshByName("excavator-main-boom");
    const dipper=scene.getTransformNodeByName("excavator-dipper-pivot");
    const dipperLink=scene.getMeshByName("excavator-dipper");
    const rototiltBase=scene.getTransformNodeByName("excavator-rototilt-base");
    const bucketPivot=scene.getTransformNodeByName("excavator-bucket-pivot");
    const bucketTool=scene.getTransformNodeByName("rear-excavator-bucket-tool");
    assert.equal(bucketTool.parent,bucketPivot,"the bucket remains attached to its own hinge");
    assert.ok(Math.abs(bucketPivot.rotation.x)<1e-9,"bucket starts upright; the rototilt mounting already provides the required orientation");
    // The link centre/angle must place both physical ends on their hinge datums.
    const boomExtension=scene.getTransformNodeByName("excavator-main-boom-extension");
    const boomDy=boomExtension.position.y;
    const boomDz=boomExtension.position.z;
    assert.ok(Math.abs(mainBoom.position.y-boomDy/2)<1e-9);
    assert.ok(Math.abs(mainBoom.position.z-boomDz/2)<1e-9);
    assert.ok(Math.abs(mainBoom.rotation.x-Math.atan2(boomDz,boomDy))<1e-9);
    assert.ok(Math.abs(mainBoom.rotation.z)<1e-9,"main boom swings in the YZ plane");
    const dipperExtension=scene.getTransformNodeByName("excavator-dipper-extension");
    const dipperDy=dipperExtension.position.y;
    const dipperDz=dipperExtension.position.z;
    assert.ok(Math.abs(dipperLink.position.y-dipperDy/2)<1e-9);
    assert.ok(Math.abs(dipperLink.position.z-dipperDz/2)<1e-9);
    const expectedDipperAngle=Math.atan2(dipperDz,dipperDy)+vehicle.state.diggerArm;
    const expectedDipperAxis=new Babylon.Vector3(0,Math.cos(expectedDipperAngle),Math.sin(expectedDipperAngle));
    dipperLink.computeWorldMatrix(true);
    dipperExtension.computeWorldMatrix(true);
    const actualLinkAxis=dipperLink.getDirection(new Babylon.Vector3(0,1,0));
    const actualExtensionAxis=dipperExtension.getDirection(new Babylon.Vector3(0,1,0));
    assert.ok(Babylon.Vector3.Dot(actualLinkAxis,expectedDipperAxis)>1-1e-9,"dipper link remains aligned in the excavator YZ plane through nested boom frames");
    assert.ok(Babylon.Vector3.Dot(actualExtensionAxis,expectedDipperAxis)>1-1e-9,"dipper extension and rototilt share the dipper axis");
    assert.ok(Math.abs(dipperLink.rotation.z)<1e-9,"dipper swings in the YZ plane");
    assert.equal(parentOf("excavator-rototilt-rotor"),rototiltBase);
    const rototiltRotor=scene.getTransformNodeByName("excavator-rototilt-rotor");
    assert.ok(Math.abs(rototiltBase.rotation.x)<1e-9&&Math.abs(rototiltBase.rotation.y)<1e-9&&Math.abs(rototiltBase.rotation.z-Math.PI)<1e-9,"rototilt base compensates for the revised dipper frame: top/bottom inverted, forward axis preserved");
    assert.ok(Math.abs(rototiltRotor.rotation.y-Math.PI)<1e-9,"the 180-degree working-direction offset belongs to the rotary head, not the complete device");
    const totalDipperPitch=vehicle.state.diggerArm+Math.atan2(dipperDz,dipperDy);
    // Rototilt controls are intentionally interlocked until the rear stabilizers are deployed.
    vehicle.setRearSupports(true);
    vehicle.rotateDiggerRototilt(.25);
    assert.ok(Math.abs(rototiltRotor.rotation.y-(Math.PI+.25))<1e-9,"rotary control preserves the baseline half-turn offset");
    vehicle.tiltDiggerRototilt(.2);
    assert.ok(Math.abs(scene.getTransformNodeByName("excavator-rototilt-tilt-pivot").rotation.z-.2)<1e-9,"tilt control remains on the independent yoke hinge");
    rototiltBase.computeWorldMatrix(true);
    const rototiltUp=rototiltBase.getDirection(new Babylon.Vector3(0,1,0));
    const rototiltForward=rototiltBase.getDirection(new Babylon.Vector3(0,0,1));
    const expectedRototiltUp=new Babylon.Vector3(0,-Math.cos(totalDipperPitch),-Math.sin(totalDipperPitch));
    const expectedRototiltForward=new Babylon.Vector3(0,-Math.sin(totalDipperPitch),Math.cos(totalDipperPitch));
    assert.ok(Babylon.Vector3.Dot(rototiltUp,expectedRototiltUp)>1-1e-9,"rototilt top/bottom axis is inverted relative to the dipper frame");
    assert.ok(Babylon.Vector3.Dot(rototiltForward,expectedRototiltForward)>1-1e-9,"rototilt forward working direction is preserved while the assembly is flipped");
    vehicle.moveDiggerBucket(.2);
    assert.ok(Math.abs(bucketPivot.rotation.x-.2)<1e-9,"bucket curl rotates only the bucket around its own hinge");
    const dozer=scene.getTransformNodeByName("rear-dozer-blade-assembly");
    assert.equal(vehicle.setDozerHeight(-1),.25,"dozer blade has additional downward travel below the former limit");
    assert.equal(dozer.position.y,.25);
    assert.equal(vehicle.extendDiggerBoom(.5),.5);
    assert.equal(vehicle.extendDiggerArm(.5),.5);
    assert.ok(scene.getTransformNodeByName("excavator-dipper-pivot").position.y>0,"main boom extension moves the dipper hinge");
    assert.ok(scene.getTransformNodeByName("excavator-rototilt-base").position.y>0,"dipper extension moves the rototilt hinge");
    assert.equal(parentOf("excavator-rototilt-tilt-pivot"),scene.getTransformNodeByName("excavator-rototilt-rotor"));
    assert.equal(parentOf("excavator-bucket-pivot"),scene.getTransformNodeByName("excavator-rototilt-tilt-pivot"));
    assert.equal(scene.getMeshByName("front-loader-boom-pivot-pin").parent,scene.getTransformNodeByName("front-cab-and-boom-turntable"));
    assert.equal(scene.getMeshByName("front-loader-bucket-hinge-pin").parent,scene.getTransformNodeByName("front-loader-bucket-pivot"));
    assert.equal(scene.getMeshByName("excavator-boom-hinge-pin").parent,scene.getTransformNodeByName("rear-rotating-excavator"));
    assert.equal(scene.getMeshByName("excavator-bucket-hinge-pin").parent,scene.getTransformNodeByName("excavator-rototilt-tilt-pivot"));
  }finally{
    vehicle.dispose();
    scene.dispose();
    engine.dispose();
  }
});

test("rear boom swings through a slot in the body instead of through solid metal",()=>{
  const {engine,scene,vehicle}=makeVehicle();
  try{
    vehicle.setRearSupports(true);
    const digBoom=scene.getTransformNodeByName("excavator-boom-pivot");
    const boomTip=scene.getTransformNodeByName("excavator-main-boom-extension");
    // The boom bar is 0.3 m thick, so its centreline must stay at least
    // 0.15 m plus a small margin clear of every rear body part. Collect
    // the body by name prefix, so the check also bites on the old solid
    // counterweight and turntable instead of only on the new slotted ones.
    const clearance=.17;
    const body=scene.meshes.filter((m)=>/^(excavator-counterweight|excavator-turntable|rear-chassis|rear-deck)/.test(m.name));
    assert.ok(body.length>=5,"rear body parts found: "+body.length);
    assert.ok(body.some((m)=>m.name.startsWith("excavator-counterweight")),"counterweight present");
    assert.ok(body.some((m)=>m.name.startsWith("excavator-turntable")),"turntable present");
    // Slab test: does the segment hit the box expanded by the clearance?
    const hitsBox=(p0,p1,min,max)=>{
      let t0=0,t1=1;
      for(const axis of ["x","y","z"]){
        const d=p1[axis]-p0[axis];
        if(Math.abs(d)<1e-12){
          if(p0[axis]<min[axis]||p0[axis]>max[axis]) return false;
        }else{
          let a=(min[axis]-p0[axis])/d,b=(max[axis]-p0[axis])/d;
          if(a>b){const t=a;a=b;b=t;}
          t0=Math.max(t0,a);t1=Math.min(t1,b);
          if(t0>t1) return false;
        }
      }
      return true;
    };
    for(let target=-1.35;target<=1.05+1e-9;target+=.15){
      vehicle.moveDiggerBoom(target-vehicle.state.diggerBoom);
      assert.ok(Math.abs(vehicle.state.diggerBoom-target)<1e-9,"boom reaches "+target);
      // No scene.render() here: the test scene has no camera. Forcing the
      // world matrices marks each bounding info dirty, and getBoundingInfo
      // recomputes the world box from the fresh matrix.
      digBoom.computeWorldMatrix(true);
      const m=digBoom.getWorldMatrix();
      const p0=Babylon.Vector3.TransformCoordinates(new Babylon.Vector3(0,0,0),m);
      const p1=Babylon.Vector3.TransformCoordinates(boomTip.position.clone(),m);
      for(const mesh of body){
        mesh.computeWorldMatrix(true);
        const box=mesh.getBoundingInfo().boundingBox;
        const min={x:box.minimumWorld.x-clearance,y:box.minimumWorld.y-clearance,z:box.minimumWorld.z-clearance};
        const max={x:box.maximumWorld.x+clearance,y:box.maximumWorld.y+clearance,z:box.maximumWorld.z+clearance};
        assert.ok(!hitsBox(p0,p1,min,max),
          "boom centreline stays clear of "+mesh.name+" at diggerBoom "+target.toFixed(2));
      }
    }
  }finally{
    vehicle.dispose();
    scene.dispose();
    engine.dispose();
  }
});
