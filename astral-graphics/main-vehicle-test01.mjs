import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { batchLibraryFaces, karttapohjaMaterialSpec } from "../games/senatintori-karttapohja-adapter01.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";

const canvas=document.querySelector("#renderCanvas");
const status=document.querySelector("#status");
const vehicleStatus=document.querySelector("#vehicleStatus");
const errorBox=document.querySelector("#error");
const core=await createAstralGraphicsCore({
  canvas,babylon:Babylon,preferWebGPU:true,
  onError(error,meta){errorBox.textContent="3D-virhe ("+meta.phase+"): "+(error?.message||error);},
  onFrame({backend,fps}){document.querySelector("#engineInfo").textContent=backend.toUpperCase()+" · "+Math.round(fps)+" FPS";}
});
const scene=core.createScene({id:"vehicle-test01"});
const view=createSenaatintoriGraphicsScene(Babylon,core.engine,canvas,scene);
scene.activeCamera=view.camera;
view.camera.target=new Babylon.Vector3(-3,5,-2);
view.camera.radius=66;
view.camera.lowerRadiusLimit=18;
view.camera.upperRadiusLimit=135;
scene.clearColor=new Babylon.Color4(.70,.74,.77,1);
const world=createSenatintori({variant:"day"});
const batched=batchLibraryFaces(world);
let batchIndex=0;
for(const bucket of batched.buckets){
  const mesh=new Babylon.Mesh("senatintori-batch-"+batchIndex++,scene);
  const data=new Babylon.VertexData();
  data.positions=Array.from(bucket.positions);
  data.normals=Array.from(bucket.normals);
  data.uvs=Array.from(bucket.uvs);
  data.indices=Array.from(bucket.indices);
  data.applyToMesh(mesh,true);
  const spec=karttapohjaMaterialSpec(bucket);
  const material=new Babylon.StandardMaterial("senatintori-material-"+bucket.colorHex+"-"+bucket.chunk,scene);
  material.diffuseColor=new Babylon.Color3(...spec.diffuseColor);
  material.specularColor=new Babylon.Color3(...spec.specularColor);
  material.specularPower=spec.specularPower;
  material.alpha=spec.alpha;
  material.backFaceCulling=spec.backFaceCulling;
  mesh.material=material;
  mesh.isPickable=false;
}
const vehicle=createVehicle8x8Test01(Babylon,scene);
const info=world.describe();
document.querySelector("#mapInfo").textContent=info.counts.parts.toLocaleString("fi-FI")+" karttaosaa · "+info.counts.triangles.toLocaleString("fi-FI")+" kolmiota";
document.querySelector("#supportInfo").textContent="Tukijalat: 2 edessä + 4 takana = 6";
function updateStatus(message="Valmis"){
  const s=vehicle.state;
  status.textContent=message;
  vehicleStatus.textContent=(s.connected?"Moduulit kytketty":"Moduulit erotettu")+" · "+(s.supports?"Tukijalat maassa":"Tukijalat ylhäällä")+" · Saksilavan lattia noin "+(1.9+s.lift).toFixed(1)+" m · Kauha "+s.loaded.toFixed(1)+" m³ · Lavalla "+s.cargoCount+" kuormaa";
}
const actions={
  forward:()=>vehicle.drive(0,1.1),
  reverse:()=>vehicle.drive(0,-1.1),
  rearForward:()=>vehicle.driveRear(0,1.1),
  rearReverse:()=>vehicle.driveRear(0,-1.1),
  rearLeft:()=>vehicle.turnRear(-.12),
  rearRight:()=>vehicle.turnRear(.12),
  left:()=>vehicle.turn(-.12),
  right:()=>vehicle.turn(.12),
  supports:()=>vehicle.setSupports(!vehicle.state.supports),
  liftUp:()=>vehicle.lift(.8),
  liftDown:()=>vehicle.lift(-.8),
  deckLeft:()=>vehicle.rotatePlatform(-Math.PI/12),
  deckRight:()=>vehicle.rotatePlatform(Math.PI/12),
  cabLeft:()=>vehicle.rotateCab(-Math.PI/12),
  cabRight:()=>vehicle.rotateCab(Math.PI/12),
  loaderUp:()=>vehicle.moveLoader(-.1),
  loaderDown:()=>vehicle.moveLoader(.1),
  bucketTilt:()=>vehicle.tiltLoaderBucket(.15),
  digLeft:()=>vehicle.rotateDigger(-.14),
  digRight:()=>vehicle.rotateDigger(.14),
  digUp:()=>vehicle.moveDiggerBoom(.1),
  digDown:()=>vehicle.moveDiggerBoom(-.1),
  boomExtend:()=>vehicle.extendDiggerBoom(.1),
  boomRetract:()=>vehicle.extendDiggerBoom(-.1),
  armOut:()=>vehicle.moveDiggerArm(.1),
  armIn:()=>vehicle.moveDiggerArm(-.1),
  armExtend:()=>vehicle.extendDiggerArm(.1),
  armRetract:()=>vehicle.extendDiggerArm(-.1),
  scoop:()=>vehicle.scoopEarth(),
  dig:()=>vehicle.excavateEarth(),
  dump:()=>vehicle.dumpToPlatform(),
  stone:()=>vehicle.loadStone(),
  disconnect:()=>vehicle.toggleDisconnect(),
  reset:()=>vehicle.resetMaterials()
};
document.querySelectorAll("[data-action]").forEach(button=>{
  button.addEventListener("click",()=>{
    const result=actions[button.dataset.action]?.();
    let message=button.dataset.label||button.textContent.trim();
    if(button.dataset.action==="supports")message=result===null?"Tukijalat: nostoa tai kuormaa ei voi vielä purkaa":result?"Kaikki 6 tukijalkaa laskettu":"Kaikki 6 tukijalkaa nostettu";
    else if(button.dataset.action==="disconnect")message=result===null?"Turvalukitus estää moduulien irrotuksen":"Moduulit "+(result?"kytketty":"erotettu");
    else if(result===false)message+=" · turvaraja estää tai materiaalia ei ole";
    updateStatus(message);
  });
});
const keys={w:"forward",s:"reverse",a:"left",d:"right",f:"supports",r:"liftUp",t:"liftDown",q:"cabLeft",e:"cabRight"};
window.addEventListener("keydown",event=>{
  if(event.repeat||/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName||""))return;
  const action=keys[event.key.toLowerCase()];
  if(action){event.preventDefault();actions[action]();updateStatus("Näppäinohjaus: "+action);}
});
document.querySelector("#resetCamera").addEventListener("click",()=>{
  view.camera.target=new Babylon.Vector3(-3,5,-2);view.camera.alpha=-Math.PI/2.8;view.camera.beta=Math.PI/3.15;view.camera.radius=66;
});
attachAstralBrowserLifecycle(core);
core.start();
updateStatus("Ajoneuvo ja Senaatintorin kartta ladattu. Ei pelaajahahmoja tässä testissä.");
window.addEventListener("pagehide",()=>{core.dispose();},{once:true});
