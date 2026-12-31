import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { batchLibraryFaces, karttapohjaMaterialSpec } from "../games/senatintori-karttapohja-adapter01.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";
import { createTaikuriRoadster, stepRoadsterState } from "./TaikuriRoadster01.mjs";
import { createWizardRenderer } from "./taikuri-render01.mjs";
import { buildTaikuri30 } from "./taikuri-3-0-logic01.mjs";
import { cloneParts, sitPose } from "./taikuri-logic01.mjs";

const $ = (id) => document.getElementById(String(id).replace(/^#/, ""));
const canvas=$("#renderCanvas"), status=$("#status"), vehicleStatus=$("#vehicleStatus"), errorBox=$("#error");
status.textContent="Käynnistetään 3D-moottoria (WebGL2)…";
window.addEventListener("error",event=>{
  const message=event?.message||event?.error?.message||"Tuntematon selainvirhe";
  errorBox.textContent="Selainvirhe: "+message;
});
window.addEventListener("unhandledrejection",event=>{
  const reason=event?.reason;
  errorBox.textContent="Käynnistysvirhe: "+(reason?.message||String(reason||"Tuntematon virhe"));
});
try {
  status.textContent="Käynnistetään WebGL2-grafiikkaa…";
// Taikurin Raksa on ensisijaisesti mobiilityömaa. Ohitetaan WebGPU tässä
// näkymässä, jotta selain ei jää odottamaan keskeneräistä WebGPU-alustusta.
const core=await createAstralGraphicsCore({
  canvas,babylon:Babylon,preferWebGPU:false,
  onError(error,meta){errorBox.textContent="3D-virhe ("+meta.phase+"): "+(error?.message||error);},
  onFrame({backend,fps}){$("mapInfo").textContent=backend.toUpperCase()+" · "+Math.round(fps)+" FPS · työmaakartta";},
});
const scene=core.createScene({id:"taikurin-raksa01",clearColor:new Babylon.Color4(.70,.74,.77,1)});
scene.useRightHandedSystem=true;
const view=createSenaatintoriGraphicsScene(Babylon,core.engine,canvas,scene);
scene.activeCamera=view.camera;
view.camera.target=new Babylon.Vector3(-3,5,1);
view.camera.radius=76;view.camera.lowerRadiusLimit=8;view.camera.upperRadiusLimit=230;
scene.fogStart=260;scene.fogEnd=650;
status.textContent="Ladataan Senaatintorin rakennuksia…";
await new Promise(resolve=>requestAnimationFrame(resolve));
const world=createSenatintori({variant:"day"});

// Siirretään koko nosturi yhtenä kokonaisuutena torin luoteiskulmaan.
// Alkuperäinen maston sijainti (152, 69.5) -> työmaasijainti (-30, -25).
const craneDx=-182, craneDz=-94.5;
const isCrane=(id)=>String(id||"").replace(/^senatintori:/,"").startsWith("square:crane:");
status.textContent="Valmistellaan kartan osia…";
await new Promise(resolve=>requestAnimationFrame(resolve));
const objects=world.objects().map(o=>{
  if(!isCrane(o.sourceId))return o;
  return {...o,bounds:{min:[o.bounds.min[0]+craneDx,o.bounds.min[1],o.bounds.min[2]+craneDz],max:[o.bounds.max[0]+craneDx,o.bounds.max[1],o.bounds.max[2]+craneDz]}};
});
const partBounds=new Map(objects.map(o=>[o.sourceId,o]));
const faces=world.faces().map(f=>isCrane(f.sourceId)?{...f,v:f.v.map(p=>[p[0]+craneDx,p[1],p[2]+craneDz])}:f);
status.textContent="Muodostetaan kartan 3D-pintoja…";
await new Promise(resolve=>requestAnimationFrame(resolve));
const batched=batchLibraryFaces(faces,{partBounds});
status.textContent="Siirretään kartan pintoja näytönohjaimelle…";
await new Promise(resolve=>requestAnimationFrame(resolve));
let batchIndex=0;
for(const bucket of batched.buckets){
  const mesh=new Babylon.Mesh("raksa-map-"+batchIndex++,scene);
  const data=new Babylon.VertexData();
  data.positions=Array.from(bucket.positions);data.normals=Array.from(bucket.normals);
  data.uvs=Array.from(bucket.uvs);data.indices=Array.from(bucket.indices);data.applyToMesh(mesh,true);
  const spec=karttapohjaMaterialSpec(bucket), material=new Babylon.StandardMaterial("raksa-mat-"+bucket.colorHex+"-"+bucket.chunk,scene);
  material.diffuseColor=new Babylon.Color3(...spec.diffuseColor);
  material.specularColor=new Babylon.Color3(...spec.specularColor);material.specularPower=spec.specularPower;
  material.alpha=spec.alpha;material.backFaceCulling=spec.backFaceCulling;mesh.material=material;mesh.isPickable=false;
}

// Taikuri 3.0 torin keskelle. Hahmomalli tulee Astralin omista mallikirjastoista.
const model={A08a:window.AstralAttachmentD08a,D16ZB:window.AstralMagicianModelD16ZB,D16W:window.AstralMagicianHandsD16W,D16V:window.AstralMagicianD16V,City:window.AstralCity};
if(!model.A08a||!model.D16ZB||!model.D16W||!model.D16V||!model.City)throw new Error("Taikurin mallikirjasto ei latautunut.");
const parts=buildTaikuri30(model);
const materialCache=new Map();
const wizard=createWizardRenderer(Babylon,scene,model,(color)=>{
  const key=color||"#888888";if(!materialCache.has(key)){const m=new Babylon.StandardMaterial("wizard-mat-"+materialCache.size,scene);m.diffuseColor=Babylon.Color3.FromHexString(key);m.specularColor=new Babylon.Color3(.05,.05,.05);materialCache.set(key,m);}return materialCache.get(key);
},parts.wizard,{hatRing:true});
wizard.root.position.set(-4,0,0);wizard.root.rotation.y=Math.PI;wizard.sync(parts.wizard);

// 8×8-työkone ja avoin roadster. Molemmat ovat työmaalla, eivät pelin ajoneuvoja.
const vehicle=createVehicle8x8Test01(Babylon,scene);
const car=createTaikuriRoadster(Babylon,scene,{x:5,z:13,yaw:Math.PI});
const drive={entered:false,throttle:0,steer:0,brake:false,keys:new Set()};
let sittingParts=null;
function enterCar(){
  if(drive.entered)return;
  drive.entered=true;sittingParts=cloneParts(parts.wizard);sitPose(sittingParts);wizard.sync(sittingParts);
  wizard.root.parent=car.root;wizard.root.position.set(-.36,.38,-.1);wizard.root.rotation.y=0;
  status.textContent="Taikuri nousi auton kuljettajan paikalle.";
}
function exitCar(){
  if(!drive.entered)return;
  const p=car.exitPosition();wizard.root.parent=null;wizard.root.position.set(p.x,p.y,p.z);wizard.root.rotation.y=car.state.yaw;
  drive.entered=false;sittingParts=null;wizard.sync(parts.wizard);
  status.textContent="Taikuri poistui autosta.";
}
$("enterCar").addEventListener("click",enterCar);$("exitCar").addEventListener("click",exitCar);

function makeHomeMarker(){
  const root=new Babylon.TransformNode("taikurin-koti-marker",scene);root.position.set(-125,.1,95);
  const mat=new Babylon.StandardMaterial("home-marker-material",scene);mat.diffuseColor=new Babylon.Color3(.72,.52,.27);mat.emissiveColor=new Babylon.Color3(.12,.07,.02);
  const base=Babylon.MeshBuilder.CreateBox("home-marker-base",{width:5,height:.25,depth:4},scene);base.parent=root;base.position.y=.2;base.material=mat;
  const body=Babylon.MeshBuilder.CreateBox("home-marker-house",{width:3.2,height:2.4,depth:2.8},scene);body.parent=root;body.position.y=1.5;body.material=mat;
  const roof=Babylon.MeshBuilder.CreateCylinder("home-marker-roof",{diameter:4.4,height:1.6,tessellation:4},scene);roof.parent=root;roof.position.y=3.45;roof.rotation.y=Math.PI/4;roof.material=mat;
  const pole=Babylon.MeshBuilder.CreateCylinder("home-marker-pole",{diameter:.12,height:5,tessellation:8},scene);pole.parent=root;pole.position.set(0,6.1,0);pole.material=mat;
  const flag=Babylon.MeshBuilder.CreateBox("home-marker-flag",{width:2.1,height:.8,depth:.06},scene);flag.parent=root;flag.position.set(1,8.1,0);flag.material=mat;
  return root;
}
const homeMarker=makeHomeMarker();
$("homeTarget").addEventListener("click",()=>{view.camera.target=homeMarker.position.add(new Babylon.Vector3(0,3,0));view.camera.radius=42;status.textContent="Taikurin koti on merkitty kaupungin reunalle. Aja sinne autolla käsiohjauksella.";});

// Kaivettava torin maapohjan testialue: pintaa voi madaltaa useassa vaiheessa.
const digGround=Babylon.MeshBuilder.CreateGround("torin-kaivettava-maapohja",{width:8,height:8,subdivisions:16},scene);
digGround.position.set(-5,.09,15);
const soil=new Babylon.StandardMaterial("torin-kaivumaa",scene);soil.diffuseColor=new Babylon.Color3(.39,.27,.17);soil.specularColor=new Babylon.Color3(.02,.02,.02);digGround.material=soil;
const digPositions=digGround.getVerticesData(Babylon.VertexBuffer.PositionKind).slice();
const digIndices=digGround.getIndices();let digDepth=0;
function updateDigSurface(reset=false){
  if(reset)digDepth=0;else digDepth=Math.min(1.8,digDepth+.18);
  const p=digPositions.slice();
  for(let i=0;i<p.length;i+=3){const x=p[i],z=p[i+2],r=Math.hypot(x,z);if(r<2.8){const falloff=Math.max(0,1-r/2.8);p[i+1]=-digDepth*falloff;}}
  const normals=[];Babylon.VertexData.ComputeNormals(p,digIndices,normals);
  digGround.updateVerticesData(Babylon.VertexBuffer.PositionKind,p);digGround.updateVerticesData(Babylon.VertexBuffer.NormalKind,normals);digGround.refreshBoundingInfo();
  $("targetInfo").textContent=reset?"Kaivanto tasattiin.":"Torin maapohjaa kaivettu "+digDepth.toFixed(2)+" m (visuaalinen työmaatesti).";
}
$("digGround").addEventListener("click",()=>{updateDigSurface(false);vehicle.excavateEarth();});
$("resetGround").addEventListener("click",()=>updateDigSurface(true));

// Nykyiset myyntikojut ovat valittavia työmaakohteita. Valinta ei muuta pelikenttää.
const stalls=new Map();
for(const o of objects){
  const m=/^market:stall:(\d+):/.exec(String(o.sourceId).replace(/^senatintori:/,""));if(!m)continue;
  const n=Number(m[1]);const b=o.bounds;const item=stalls.get(n)||{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(let k=0;k<3;k++){item.min[k]=Math.min(item.min[k],b.min[k]);item.max[k]=Math.max(item.max[k],b.max[k]);}stalls.set(n,item);
}
let selectedStall=null;
for(const [n,b] of stalls){
  // Osumalaatikko hieman kojua isompi, jotta napautus osuu myös reunoilta
  // (kojut ovat 5,6 m välein, joten laatikot eivät mene päällekkäin).
  const mesh=Babylon.MeshBuilder.CreateBox("stall-target-"+n,{width:Math.max(3.5,b.max[0]-b.min[0]+1),height:Math.max(2.5,b.max[1]-b.min[1]+.5),depth:Math.max(3.2,b.max[2]-b.min[2]+1)},scene);
  mesh.position.set((b.min[0]+b.max[0])/2,(b.min[1]+b.max[1])/2,(b.min[2]+b.max[2])/2);
  const hit=new Babylon.StandardMaterial("stall-hit-"+n,scene);hit.alpha=.015;hit.disableLighting=true;mesh.material=hit;mesh.isPickable=true;mesh.metadata={raksaStall:n};
}
 // Poimintadiag: näytä jokaisen napautuksen tapahtumatyyppi, InputManagerin
 // osuma ja SUORA scene.pick-tulos sekä napautushetken kuuntelija/picking-
 // tila. POINTERPICK ei Babylonissa laukea lainkaan tyhjälle kohdalle (se
 // vaatii, että alas- ja ylös-osuma ovat sama mesh), joten tyhjän kohdan
 // diag tulee POINTERTAPista. Suora pick erottaa toisistaan: (a) pick
 // ohitetaan kokonaan (_checkForPicking false — silloin suora pick osuu
 // mutta InputManagerin osuma on tyhjä) ja (b) scene.pick ei osu itsekään
 // (silloin vika on säteessä/kamerassa/geometriassa selaimessa). Lataus-
 // teksti kirjoitetaan vasta observerin lisäyksen jälkeen, jotta
 // kuuntelija/picking-luvut ovat rekisteröinnin jälkeiset. Säteendiag
 // (createPickingRay + etäisyys säteestä kojun 0 keskustaan + kameran
 // säde + renderöintikoko + skaalaus) erottaa väärin suunnatun säteen
 // (distS0 suuri) geometria/rajatieto-viasta (distS0 pieni mutta pick
 // ei osu).
 const pointerDiag=document.createElement("div");
 pointerDiag.id="pointerDiag";
 pointerDiag.style.cssText="font-size:11px;color:#e8c879;margin-top:5px";
 pointerDiag.textContent="Diag valmis · odotetaan napautusta…";
 $("targetInfo").after(pointerDiag);
 // Työtikun diag: oikea joystick (PUOMI/TELESKOOPPI) ei liikuttanut
 // puomia selaintarkistuksessa (2026-12-31), vaikka kytkentä on
 // hiekkalaatikon oma. Tämä rivi näyttää tikun akselin, kuormaimen
 // kulman/pidennyksen ja toolSwitching-tilan, jotta näkyy tuleeko
 // syöte perille ja liikkuuko tila.
 const workDiag=document.createElement("div");
 workDiag.id="workDiag";
 workDiag.style.cssText="font-size:11px;color:#e8c879;margin-top:5px";
 workDiag.textContent="Työtikku: ei vetoa vielä.";
 pointerDiag.after(workDiag);
 const pointerTypeNames=new Map([[Babylon.PointerEventTypes.POINTERDOWN,"DOWN"],[Babylon.PointerEventTypes.POINTERUP,"UP"],[Babylon.PointerEventTypes.POINTERPICK,"PICK"],[Babylon.PointerEventTypes.POINTERTAP,"TAP"],[Babylon.PointerEventTypes.POINTERDOUBLETAP,"DOUBLETAP"]]);
 function diagCounts(){
  let out="kuuntelijat "+scene.onPointerObservable.observers.length;
  try{out+=" · kamera "+scene._inputManager?._cameraObserverCount+" · picking "+scene._inputManager?._checkForPicking?.();}catch{out+=" · picking ?";}
  return out;
 }
 scene.onPointerObservable.add(info=>{
  if(info.type===Babylon.PointerEventTypes.POINTERMOVE||info.type===Babylon.PointerEventTypes.POINTERWHEEL)return;
  const picked=info.pickInfo?.pickedMesh;
  const n=picked?.metadata?.raksaStall;
  let direct="(ei mitattu)",rayInfo="";
  try{
   const rect=canvas.getBoundingClientRect();
   const x=(info.event?.clientX??0)-rect.left, y=(info.event?.clientY??0)-rect.top;
   direct=scene.pick(x,y)?.pickedMesh?.name??"ei mitään";
   const ray=scene.createPickingRay(x,y);
   const s0=scene.getMeshByName("stall-target-0");
   const c=s0?.getAbsolutePosition();
   let d="?";
   if(c){
    const toC=c.subtract(ray.origin);
    const t=Math.max(0,Babylon.Vector3.Dot(toC,ray.direction));
    d=Babylon.Vector3.Distance(ray.origin.add(ray.direction.scale(t)),c).toFixed(2);
   }
   const cam=scene.activeCamera,eng=scene.getEngine();
   const camR=cam&&cam.radius!==undefined?cam.radius.toFixed(1):"?";
   rayInfo=" · ray "+ray.origin.x.toFixed(1)+","+ray.origin.y.toFixed(1)+","+ray.origin.z.toFixed(1)+"→"+ray.direction.x.toFixed(2)+","+ray.direction.y.toFixed(2)+","+ray.direction.z.toFixed(2)+" · distS0="+d+" · camR="+camR+" · "+eng.getRenderWidth()+"x"+eng.getRenderHeight()+" s="+eng.getHardwareScalingLevel();
  }catch{direct="(virhe)";}
  pointerDiag.textContent=(pointerTypeNames.get(info.type)??info.type)+": "+(picked?picked.name:"ei mitään")+(n!==undefined?" (koju "+(n+1)+")":"")+" · suora pick: "+direct+rayInfo+" · "+diagCounts();
  if(info.type===Babylon.PointerEventTypes.POINTERPICK&&n!==undefined){
    selectedStall=n;$("targetInfo").textContent="Valittu työmaakohde: myyntikoju "+(n+1)+". Voit tarkastella ja huoltaa sitä.";
    status.textContent="Myyntikoju "+(n+1)+" valittu.";
  }else if(info.type===Babylon.PointerEventTypes.POINTERTAP&&n===undefined){
    $("targetInfo").textContent="Napautus osui: ei mihinkään (tyhjä kohta)";
  }
 });
 pointerDiag.textContent="Diag valmis · "+diagCounts()+" · odotetaan napautusta…";
$("serviceStall").addEventListener("click",()=>{
  if(selectedStall===null){$("targetInfo").textContent="Valitse ensin myyntikoju napauttamalla sitä.";return;}
  $("targetInfo").textContent="Koju "+(selectedStall+1)+" merkitty huollettavaksi. Varsinainen purku-/korjausfysiikka lisätään seuraavaan vaiheeseen.";
});
$("clearSelection").addEventListener("click",()=>{selectedStall=null;$("targetInfo").textContent="Kojun valinta poistettu.";});

// Ajoneuvon hallintatoiminnot. Ajo ja kuormain ovat joystickeilla
// (driveStick / workStick, Kaivurin kaava); tässä kartassa ovat vain
// valikon hetkelliset toiminnot.
const actions={
 disconnect:()=>vehicle.toggleDisconnect(),supports:()=>vehicle.setSupports(!vehicle.state.supports),
 scoop:()=>vehicle.scoopEarth(),dig:()=>vehicle.excavateEarth(),
 liftUp:()=>vehicle.lift(.8),liftDown:()=>vehicle.lift(-.8),dump:()=>vehicle.dumpToPlatform(),stone:()=>vehicle.loadStone(),
};
document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{
  const result=actions[b.dataset.action]?.();status.textContent=result===false?"Toiminto estyi turvarajan tai materiaalin vuoksi.":b.textContent.trim();updateVehicleStatus();
}));
function updateVehicleStatus(){
 const s=vehicle.state;
 vehicleStatus.textContent=(s.connected?"Moduulit kytketty":"Moduulit erotettu")+" · "+(s.supports?"Tukijalat maassa":"Tukijalat ylhäällä")+" · kauhassa "+s.loaded.toFixed(1)+" m³ · lavalla "+s.cargoCount+" kuormaa"+(drive.entered?" · Taikuri autossa":"");
}
// Kaivurin joystickit sellaisenaan (main-vehicle-sandbox01.mjs):
// kosketusjoystick, jonka nuppi seuraa sormea ja joka kutsuu onMovea
// (x,y,dt) joka ruudulla niin kauan kuin sitä pidetään. Ainoa lisäys
// porttaukseen on valinnainen onRelease, jotta roadsterin kaasu/ohjaus
// nollautuvat kun tikku päästetään (hiekkalaatikossa ajon tila on
// ajoneuvon sisäinen, Raksassa roadsterin ajo luetaan drive-oliosta).
function attachJoystick(id,onMove,knobTravel=34,deploySupports=false,onRelease=null){
 const pad=document.querySelector("#"+id);
 const knob=pad.querySelector(".joystick-knob");
 let activePointer=null,axis={x:0,y:0},frameId=null,lastFrame=0;
 const update=(event)=>{
  const rect=pad.getBoundingClientRect();
  const radius=Math.min(rect.width,rect.height)*.34;
  const x=Math.max(-1,Math.min(1,(event.clientX-(rect.left+rect.width/2))/radius));
  const y=Math.max(-1,Math.min(1,(event.clientY-(rect.top+rect.height/2))/radius));
  axis={x,y};
  knob.style.transform="translate("+((x*knobTravel))+"px,"+((y*knobTravel))+"px)";
 };
 const tick=(time)=>{
  if(activePointer===null)return;
  const dt=lastFrame?Math.min((time-lastFrame)/1000,.05):0;
  lastFrame=time;
  if(dt>0&&!vehicle.state.toolSwitching)onMove(axis.x,axis.y,dt);
  frameId=requestAnimationFrame(tick);
 };
 pad.addEventListener("pointerdown",event=>{
  event.preventDefault();event.stopPropagation();
  if(activePointer!==null)return;
  activePointer=event.pointerId;pad.setPointerCapture(activePointer);
  if(deploySupports==="front")vehicle.setFrontSupports(true);
  else if(deploySupports==="rear"||deploySupports===true)vehicle.setRearSupports(true);
  update(event);lastFrame=0;
  if(frameId!==null)cancelAnimationFrame(frameId);
  frameId=requestAnimationFrame(tick);
 });
 pad.addEventListener("pointermove",event=>{
  event.stopPropagation();if(event.pointerId===activePointer)update(event);
 });
 const release=event=>{
  event.stopPropagation();
  if(event.pointerId!==activePointer)return;
  activePointer=null;axis={x:0,y:0};lastFrame=0;
  if(frameId!==null)cancelAnimationFrame(frameId);
  frameId=null;knob.style.transform="translate(0,0)";
  onRelease?.();
 };
 pad.addEventListener("pointerup",release);
 pad.addEventListener("pointercancel",release);
 pad.addEventListener("lostpointercapture",release);
}
// Vasen joystick = ajo. Roadsterissa ollessa ohjataan roadsteria
// drive-olion kautta (sama tila jota vanhat data-drive-napit käyttivät);
// muuten ajetaan 8×8:aa hiekkalaatikon etuohjaamon tapaan
// (driveControl + tukijalkojen sisäänveto liikkeelle lähdettäessä).
// Huom: vanhat erilliset ajoaskeleet vehicle.drive(0,1.1) / turn(.12)
// eivät sovi joystickin akselille, joten 8×8:n ajo on nyt
// hiekkalaatikon driveControl sellaisenaan.
attachJoystick("driveStick",(x,y,dt)=>{
 if(drive.entered){drive.throttle=-y;drive.steer=x;return;}
 if(Math.abs(x)>.08||Math.abs(y)>.08){
  vehicle.setFrontSupports(false);
  if(vehicle.state.connected)vehicle.setRearSupports(false);
 }
 vehicle.driveControl(-y,x,dt);
},34,false,()=>{drive.throttle=0;drive.steer=0;});
// Oikea joystick = työ: hiekkalaatikon etutyötikku sellaisenaan
// (pysty kuormain, vaaka teleskooppi).
attachJoystick("workStick",(x,y,dt)=>{
 // HUOM: pystyakseli on käännetty hiekkalaatikkoon nähden (siellä
 // moveLoader(-y*dt)): oikeakätisessä scenessä positiivinen
 // rotation.x kallistaa +z-puomia ALAS, joten ylös-veto (y=-1) antaisi
 // +kulman ja ajaisi kauhan maan alle — niin kävi selaintarkistuksessa
 // (kauha y -2,2 m). Raksassa ylös nostaa puomin: moveLoader(y*dt).
 vehicle.moveLoader(y*1.0*dt);
 vehicle.extendLoader(x*1.15*dt);
 // HUOM: diag näyttää myös nivelen TODELLISEN rotation.x:n
 // (scene.getNodeByName), ei vain tilaa — tila integroitui selaimessa
 // (kuormain 1.35 rad) mutta kuva ei seurannut, joten on erotettava
 // "kierto asetettu mutta ei renderöidy" ja "kierto nollautuu".
 // Nyt myös etukauhan MAAILMANPAIKKA: jos nivel kiertyy 1.35 rad,
 // kauhan on liikuttava metrejä — jos paikka ei muutu, renderöity
 // kauha ei ole tämän nivelen alla (tai tarkistaja katsoi väärää kauhaa).
 let pivotRot="?";
 try{pivotRot=scene.getNodeByName("front-telescopic-boom-pivot")?.rotation.x.toFixed(2)??"?";}catch{pivotRot="?";}
 let bucketPos="?";
 try{const bp=scene.getNodeByName("front-loader-bucket-tool")?.getAbsolutePosition();if(bp)bucketPos=bp.x.toFixed(1)+","+bp.y.toFixed(1)+","+bp.z.toFixed(1);}catch{bucketPos="?";}
 workDiag.textContent="Työtikku: x "+x.toFixed(2)+" y "+y.toFixed(2)+" · kuormain "+vehicle.state.loaderAngle.toFixed(2)+" rad · nivel "+pivotRot+" rad · kauha "+bucketPos+" · teleskooppi "+vehicle.state.loaderExtension.toFixed(2)+" m · toolSwitching "+vehicle.state.toolSwitching;
},30,"front");

// Pieni nouseva valikko: toiminnot joille ei ole joystick-vastinetta.
const actionMenu=$("actionMenu"),menuButton=$("menuButton");
function setMenu(open){
 actionMenu.hidden=!open;
 menuButton.setAttribute("aria-expanded",String(open));
 menuButton.textContent=open?"✕ Sulje valikko":"☰ Toiminnot";
}
menuButton.addEventListener("click",()=>setMenu(actionMenu.hidden));
$("menuClose").addEventListener("click",()=>setMenu(false));
window.addEventListener("keydown",e=>{
 if(!drive.entered)return;
 const k=e.key.toLowerCase();if(["w","arrowup"].includes(k))drive.keys.add("forward");
 if(["s","arrowdown"].includes(k))drive.keys.add("reverse");
 if(["a","arrowleft"].includes(k))drive.keys.add("left");
 if(["d","arrowright"].includes(k))drive.keys.add("right");
 if(k===" ")drive.keys.add("brake");
});
window.addEventListener("keyup",e=>{
 const k=e.key.toLowerCase();if(["w","arrowup"].includes(k))drive.keys.delete("forward");
 if(["s","arrowdown"].includes(k))drive.keys.delete("reverse");
 if(["a","arrowleft"].includes(k))drive.keys.delete("left");
 if(["d","arrowright"].includes(k))drive.keys.delete("right");
 if(k===" ")drive.keys.delete("brake");
});
scene.onBeforeRenderObservable.add(()=>{
 const dt=Math.min(.1,core.engine.getDeltaTime()/1000);
 if(drive.entered){
  const throttle=drive.keys.has("forward")?1:drive.keys.has("reverse")?-1:drive.throttle;
  const steer=drive.keys.has("left")?-1:drive.keys.has("right")?1:drive.steer;
  const brake=drive.brake||drive.keys.has("brake");
  const next=stepRoadsterState(car.state,{x:steer,y:throttle,brake},dt,(x,z)=>{
    if(Math.abs(x)>158||Math.abs(z)>132)return true;
    return typeof world.obstacleAt==="function"&&!!world.obstacleAt(x,z);
  });
  car.setPose(next,dt,steer);
  view.camera.target.set(car.state.x,2.4,car.state.z);
  view.camera.radius=24;
 }
 updateVehicleStatus();
});
$("resetMaterials").addEventListener("click",()=>{vehicle.resetMaterials();updateDigSurface(true);status.textContent="Maa ja kivet palautettu.";updateVehicleStatus();});
$("resetCamera").addEventListener("click",()=>{view.camera.target.set(-3,5,1);view.camera.alpha=-Math.PI/2.8;view.camera.beta=Math.PI/3.15;view.camera.radius=76;});
attachAstralBrowserLifecycle(core);core.start();
status.textContent="Työmaa valmis: Taikuri, 8×8-työkone, myyntikojut, kaivettava torin maapohja ja roadster.";
updateVehicleStatus();
window.addEventListener("pagehide",()=>core.dispose(),{once:true});
} catch(error) {
  console.error("Taikurin Raksa käynnistys epäonnistui:",error);
  status.textContent="3D-työmaa ei käynnistynyt.";
  errorBox.textContent="Käynnistysvirhe: "+(error?.message||String(error));
}