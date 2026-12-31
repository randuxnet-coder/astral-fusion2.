import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { batchLibraryFaces, karttapohjaMaterialSpec, SENATINTORI_CLOCK_HANDS, clockFaceFrame, clockHandAngles, clockHandWorldDirection } from "../games/senatintori-karttapohja-adapter01.mjs";
import { LOOP_LENGTH, createTramRun } from "../games/senatintori-ratikka-silmukka01.mjs";
import { createVaunu, DOOR_LEAF_SLIDE_M } from "../games/senatintori-ratikka-vaunu01.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";
import { dugTerrainShade } from "./sandboxTerrainShade.mjs";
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

// Raitiovaunut (pääkartta, Linja 2): kaksi vaunua (vihreä 2A,
// keltainen 2B) puolen silmukan välein, sama liike kuin
// pääkartassa (createTramRun + positionAt, ~705 m silmukka,
// 5 pysäkkiä, ~2 min vuoroväli, vastapäivään). Rata ja pysäkit
// ovat kirjaston geometriaa ja näkyvät jo karttaerissä
// (3008 raidekasvoa + 480 pysäkkikasvoa Node-tarkistuksessa).
// RAJAUS: ratikkaan nouseminen EI kuulu tähän työhön —
// taikuri on Raksassa jalassa, eikä nousunappia / istumista
// ole portattu. Törmäykset mitattu Node-kokeella (2026-12-31):
// vapaa väli radasta nosturiin 38,1 m (puomin ~30 m ulottuma
// huomioitu), kivikasaan 15,8 m, lavoihin 14,6 m,
// kaivulaikkuun 24,6 m — mikään ei ole radalla.
const tramMaterials=new Map();
function tramMaterial(key,rgb,emissive=0){
  const cacheKey=key+":"+rgb.join(",")+":"+emissive;
  let mat=tramMaterials.get(cacheKey);
  if(!mat){
    mat=new Babylon.StandardMaterial("raksa-tram-mat-"+key,scene);
    mat.diffuseColor=new Babylon.Color3(rgb[0],rgb[1],rgb[2]);
    mat.specularColor=new Babylon.Color3(.05,.05,.05);
    if(emissive>0)mat.emissiveColor=new Babylon.Color3(rgb[0]*emissive,rgb[1]*emissive,rgb[2]*emissive);
    mat.backFaceCulling=false;
    if(key==="window"){
      mat.alpha=.3;
      mat.specularColor=new Babylon.Color3(.5,.5,.5);
      mat.specularPower=64;
    }
    tramMaterials.set(cacheKey,mat);
  }
  return mat;
}
const trams=[];
for(const [key,startS] of [["A",0],["B",LOOP_LENGTH/2]]){
  const vaunu=createVaunu({key});
  const root=new Babylon.TransformNode("raksa-tram-"+key,scene);
  root.metadata={astral:{tram:key}};
  const doorMeshes=[];
  for(const part of vaunu.parts){
    const mesh=Babylon.MeshBuilder.CreateBox("raksa-tram-"+key+"-"+part.id,{width:part.size[0],height:part.size[1],depth:part.size[2]},scene);
    mesh.position=new Babylon.Vector3(part.center[0],part.center[1],part.center[2]);
    mesh.parent=root;
    mesh.isPickable=false;
    mesh.material=tramMaterial(part.kind,part.color,part.emissive??0);
    mesh.metadata={astral:{tram:key,tramPart:part.id}};
    if(part.door)doorMeshes.push({mesh,closedX:part.door.closedX,slide:part.door.leaf*DOOR_LEAF_SLIDE_M,offset:0});
  }
  trams.push({key,tramId:vaunu.tramId,run:createTramRun(startS),root,doorMeshes,vaunu});
}
let tramLastTick=Date.now();
function stepTrams(){
  const now=Date.now();
  // dt-raja 5 s (pääkartta, korjauskierros 3, kohta f): 0,5 s
  // katkaisi ratikan ajan taustalla (ajastin kuristuu ~1 s
  // välein), joten ratikka kulki puolella nopeudella.
  const dt=Math.min(Math.max((now-tramLastTick)/1000,0),5);
  tramLastTick=now;
  for(const tram of trams){
    tram.run.step(dt);
    const pose=tram.run.pose();
    tram.root.position=new Babylon.Vector3(pose.x,0,pose.z);
    tram.root.rotation.y=-pose.headingRad;
    // Ovet: auki pysähdyksessä, kiinni ajossa; liuku pehmenee.
    const target=tram.run.phase==="dwell"?1:0;
    for(const door of tram.doorMeshes){
      const want=door.slide*target;
      door.offset+=(want-door.offset)*.25;
      if(Math.abs(door.offset-want)<.005)door.offset=want;
      door.mesh.position.x=door.closedX+door.offset;
    }
  }
}
stepTrams();

// Kellon viisarit (pääkartta): dynaamiset meshit kirjaston
// kellotaulujen (4 kpl) päällä, päivitetään joka tick.
// HUOM: Raksassa ei ole kohtauksen kelloa (ei dayNightia,
// ei päiväkiertoa), joten kiinteä 12:00 jättäisi viisarit
// väärään aikaan — Mika on huomauttanut väärästä ajasta
// ennenkin, ja hän oli oikeassa. Viisarit seuraavat siksi
// laitteen paikallista aikaa (Date); kun päiväkierto
// toteutetaan, viisarit kytketään kohtauksen tuntiin kuten
// pääkartassa (dayNight.hour). Taustavalorengas (halo) on
// kiinteästi päivän himmeä (emissiivisyys 0,15, pääkartan
// päiväarvo) — yöhehkua ei Raksassa ole.
// Staattiset 10:10-viisarit (laji "clock-hand") jäävät jo
// pois karttaeristä adapterin oletuspoissululla
// (KARTTAPOHJA_EXCLUDED_KINDS), joten tuplaviisareita ei tule.
function boxVertexData(width,height,depth){
  const w=width/2,h=height/2,d=depth/2;
  const corners=[
    [-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d],
    [-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d],
  ];
  const quads=[
    [0,1,2,3,[0,0,-1]],[5,4,7,6,[0,0,1]],
    [4,0,3,7,[-1,0,0]],[1,5,6,2,[1,0,0]],
    [3,2,6,7,[0,1,0]],[4,5,1,0,[0,-1,0]],
  ];
  const positions=[],normals=[],indices=[];
  for(const [a,b,c,e,n] of quads){
    const base=positions.length/3;
    for(const vi of [a,b,c,e]){
      positions.push(...corners[vi]);
      normals.push(...n);
    }
    indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  return {positions,normals,indices};
}
const clockFaceObjects=objects.filter((o)=>o.sourceId.startsWith("senatintori:cathedral:clock-face"));
const clockFaces=[];
if(clockFaceObjects.length===0){
  console.warn("Taikurin Raksa: kellotaulua ei löytynyt, viisarit pois päältä.");
}else{
  const axisX=clockFaceObjects.reduce((s,o)=>s+(o.bounds.min[0]+o.bounds.max[0])/2,0)/clockFaceObjects.length;
  const axisZ=clockFaceObjects.reduce((s,o)=>s+(o.bounds.min[2]+o.bounds.max[2])/2,0)/clockFaceObjects.length;
  for(const face of clockFaceObjects){
    const center=[
      (face.bounds.min[0]+face.bounds.max[0])/2,
      (face.bounds.min[1]+face.bounds.max[1])/2,
      (face.bounds.min[2]+face.bounds.max[2])/2,
    ];
    let normal=[center[0]-axisX,0,center[2]-axisZ];
    if(Math.hypot(normal[0],normal[2])<1e-6)normal=[0,0,1];
    const frame=clockFaceFrame(normal);
    clockFaces.push({
      name:face.sourceId.replace("senatintori:cathedral:clock-face","clock")||"clock",
      center,
      handCenter:[center[0]+frame.normal[0]*.06,center[1],center[2]+frame.normal[2]*.06],
      haloCenter:[center[0]+frame.normal[0]*.02,center[1],center[2]+frame.normal[2]*.02],
      frame,
    });
  }
}
const clockHands=[];
const clockHalos=[];
const clockTwelves=[];
let clockHandMaterial=null;
let clockHaloMaterial=null;
if(clockFaces.length>0){
  clockHandMaterial=new Babylon.StandardMaterial("raksa-clock-hand-mat",scene);
  clockHandMaterial.diffuseColor=new Babylon.Color3(.14,.15,.17);
  clockHandMaterial.specularColor=new Babylon.Color3(0,0,0);
  clockHandMaterial.backFaceCulling=false;
  clockHaloMaterial=new Babylon.StandardMaterial("raksa-clock-halo-mat",scene);
  clockHaloMaterial.diffuseColor=new Babylon.Color3(.35,.3,.2);
  clockHaloMaterial.specularColor=new Babylon.Color3(0,0,0);
  // Päivän himmeä taustavalo (0,15) — yöhehkua ei Raksassa ole.
  clockHaloMaterial.emissiveColor=new Babylon.Color3(.15,.12,.07);
  clockHaloMaterial.backFaceCulling=false;
  for(const face of clockFaces){
    const halo=Babylon.MeshBuilder.CreateDisc("raksa-clock-halo-"+face.name,{radius:1.95,tessellation:48},scene);
    halo.position=new Babylon.Vector3(face.haloCenter[0],face.haloCenter[1],face.haloCenter[2]);
    halo.rotation.y=face.frame.yaw;
    halo.material=clockHaloMaterial;
    halo.isPickable=false;
    halo.metadata={astral:{clockHalo:face.name}};
    clockHalos.push(halo);
    for(const [name,spec] of [["hour",SENATINTORI_CLOCK_HANDS.hour],["minute",SENATINTORI_CLOCK_HANDS.minute]]){
      const mesh=new Babylon.Mesh("raksa-clock-"+face.name+"-"+name,scene);
      const handData=boxVertexData(spec.width,spec.length,SENATINTORI_CLOCK_HANDS.depth);
      const handVertexData=new Babylon.VertexData();
      handVertexData.positions=handData.positions;
      handVertexData.normals=handData.normals;
      handVertexData.indices=handData.indices;
      handVertexData.applyToMesh(mesh,false);
      mesh.material=clockHandMaterial;
      mesh.isPickable=false;
      mesh.metadata={astral:{clockHand:name,clockFace:face.name}};
      clockHands.push({mesh,spec,name,face});
    }
    // 12-merkki jokaiseen tauluun (pääkartta, korjauskierros 8):
    // tumma pystyviiva taulun yläreunassa, 1,42 m keskipisteestä.
    const twelveData=boxVertexData(.14,.3,SENATINTORI_CLOCK_HANDS.depth);
    const twelveVertexData=new Babylon.VertexData();
    twelveVertexData.positions=twelveData.positions;
    twelveVertexData.normals=twelveData.normals;
    twelveVertexData.indices=twelveData.indices;
    const twelve=new Babylon.Mesh("raksa-clock-"+face.name+"-twelve",scene);
    twelveVertexData.applyToMesh(twelve,false);
    twelve.position=new Babylon.Vector3(face.handCenter[0],face.handCenter[1]+1.42,face.handCenter[2]);
    twelve.rotationQuaternion=Babylon.Quaternion.RotationYawPitchRoll(face.frame.yaw,0,0);
    twelve.material=clockHandMaterial;
    twelve.isPickable=false;
    twelve.metadata={astral:{clockTwelve:face.name}};
    clockTwelves.push(twelve);
  }
}
// Laitteen paikallinen aika tunteina (ks. HUOM yllä).
function raksaClockHour(){
  const now=new Date();
  return now.getHours()+now.getMinutes()/60+now.getSeconds()/3600;
}
function applyClockHands(){
  if(clockFaces.length===0||clockHands.length===0)return;
  const {hourAngle,minuteAngle}=clockHandAngles(raksaClockHour());
  for(const {mesh,spec,name,face} of clockHands){
    const angle=name==="hour"?hourAngle:minuteAngle;
    const dir=clockHandWorldDirection(angle,face.frame.normal);
    mesh.position=new Babylon.Vector3(
      face.handCenter[0]+dir[0]*spec.length/2,
      face.handCenter[1]+dir[1]*spec.length/2,
      face.handCenter[2]+dir[2]*spec.length/2);
    mesh.rotationQuaternion=Babylon.Quaternion.RotationYawPitchRoll(face.frame.yaw,0,0)
      .multiply(Babylon.Quaternion.RotationAxis(Babylon.Vector3.Forward(),-angle));
  }
}
applyClockHands();
// Ratikan + kellon tick: 100 ms välein, pääkartan tapaan.
setInterval(()=>{stepTrams();applyClockHands();},100);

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

// Kivikasa ja soralavat hiekkalaatikosta (main-vehicle-sandbox01.mjs
// rivit ~123–190) sellaisenaan, Raksan koordinaateissa. Sijoitus on
// mitattu karttadatasta (Node-koe 2026-12-31): kasa (-14,0,25) ja
// lavat (-7.15/-4.3/-1.45,0,25) ovat kaivuulaikun (-5,15) eteläpuolella
// avoimella maalla. Lähin koju (32) päättyy z=15,0 (7 m pohjoiseen),
// ratikkarata (Aleksanterinkatu) alkaa z=39,3, H0406-laituri z=37–39,
// roadster on (5,13) ja ajoneuvon omat työmaatarvikkeet (9,-3)/(9,3)/
// (1,8) kaukana — suorakaiteessa x -18..0, z 21..29 on vain maastoa.
// Ajoreitti laikulle pohjoisesta jää vapaaksi, sillä kasa ja lavat
// ovat laikun eteläpuolella. POIKKEAMA hiekkalaatikkoon: kivet
// seuraavat siellä muokattavaa korkeuskenttää; Raksassa muokattava
// maa on vain laikku, joten kasan kivet lepäävät kartan maan tasolla
// (terrainHeightAt palauttaa 0 laikun ulkopuolella).
const gravelRoot=new Babylon.TransformNode("loose-gravel-stockpile",scene);
gravelRoot.position.set(-14,0,25);
const gravelMaterials=[];
for(const [i,hex] of ["#777a78","#686d6b","#85847e","#5f6462","#918e86"].entries()){
  const material=new Babylon.StandardMaterial("gravel-stone-material-"+i,scene);
  const value=parseInt(hex.slice(1),16);
  material.diffuseColor=new Babylon.Color3(((value>>16)&255)/255,((value>>8)&255)/255,(value&255)/255);
  material.specularColor=new Babylon.Color3(.08,.08,.08);
  gravelMaterials.push(material);
}
let gravelSeed=82471;
const randomGravel=()=>{gravelSeed=(gravelSeed*16807)%2147483647;return (gravelSeed-1)/2147483646;};
const gravel=[];
const gravelCount=440;
for(let i=0;i<gravelCount;i++){
  const angle=randomGravel()*Math.PI*2;
  const radial=Math.sqrt(randomGravel())*2.85;
  const diameter=.13+Math.pow(randomGravel(),1.7)*.38;
  const radius=diameter*.5;
  const moundHeight=1.85*Math.max(0,1-radial/2.95);
  const stone=Babylon.MeshBuilder.CreateSphere("loose-gravel-"+i,{diameter,segments:6},scene);
  stone.parent=gravelRoot;
  stone.position.set(Math.cos(angle)*radial,radius+randomGravel()*moundHeight,Math.sin(angle)*radial);
  stone.scaling.set(.78+randomGravel()*.7,.62+randomGravel()*.5,.78+randomGravel()*.7);
  stone.rotation.set(randomGravel()*Math.PI,randomGravel()*Math.PI,randomGravel()*Math.PI);
  stone.material=gravelMaterials[Math.floor(randomGravel()*gravelMaterials.length)];
  stone.isPickable=false;
  // Alkuperäinen asento talteen, jotta "Palauta maa ja kivet" palauttaa
  // kasan (hiekkalaatikossa nollausta ei ole; Raksan valikossa on).
  gravel.push({mesh:stone,radius,velocity:new Babylon.Vector3(0,0,0),displaced:false,carried:false,carrierStation:null,initial:{position:stone.position.clone(),scaling:stone.scaling.clone(),rotation:stone.rotation.clone()}});
}
// Pinottavat soralavat: haarukalle sopivat jalakset (trukkipiikit
// menevät niiden välistä) ja pinontajalat mukana.
const cargoBins=[];
const binMaterial=new Babylon.StandardMaterial("aggregate-bin-steel",scene);
binMaterial.diffuseColor=new Babylon.Color3(.34,.39,.42);
binMaterial.specularColor=new Babylon.Color3(.18,.18,.18);
const binEdgeMaterial=new Babylon.StandardMaterial("aggregate-bin-edge",scene);
binEdgeMaterial.diffuseColor=new Babylon.Color3(.72,.58,.28);
for(let i=0;i<3;i++){
  const root=new Babylon.TransformNode("stackable-gravel-bin-"+i,scene);
  root.position.set(-7.15+i*2.85,0,25);
  const width=2.35,depth=2.15;
  const floor=Babylon.MeshBuilder.CreateBox("gravel-bin-floor-"+i,{width:2.12,height:.16,depth:1.94},scene);
  floor.parent=root;floor.position.set(0,.48,0);floor.material=binMaterial;
  const wall=(name,w,h,d,x,y,z)=>{
    const part=Babylon.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    part.parent=root;part.position.set(x,y,z);part.material=binMaterial;return part;
  };
  wall("gravel-bin-left-wall-"+i,.12,.82,depth,-width/2,.97,0);
  wall("gravel-bin-right-wall-"+i,.12,.82,depth,width/2,.97,0);
  wall("gravel-bin-front-wall-"+i,width,.82,.12,0,.97,depth/2);
  wall("gravel-bin-back-wall-"+i,width,.82,.12,0,.97,-depth/2);
  for(const side of [-1,1]){
    const skid=wall("gravel-bin-fork-skid-"+i,.22,.32,depth+.08,side*.77,.16,0);
    skid.material=binEdgeMaterial;
    const foot=Babylon.MeshBuilder.CreateBox("gravel-bin-stack-foot-"+i,{width:.28,height:.16,depth:.28},scene);
    foot.parent=root;foot.position.set(side*.77,.08,-.83);foot.material=binEdgeMaterial;
    const foot2=foot.clone("gravel-bin-stack-foot-rear-"+i);
    foot2.parent=root;foot2.position.z=.83;
    const guide=Babylon.MeshBuilder.CreateCylinder("gravel-bin-stack-guide-"+i,{height:.12,diameter:.14,tessellation:8},scene);
    guide.parent=root;guide.position.set(side*.77,1.43,-.83);guide.material=binEdgeMaterial;
    const guide2=guide.clone("gravel-bin-stack-guide-rear-"+i);
    guide2.parent=root;guide2.position.z=.83;
  }
  cargoBins.push({root,width,depth,attachedTo:null,lifted:false,stored:[],storedSoil:0,soilPile:null});
}
const gravelDozer=scene.getTransformNodeByName("rear-dozer-blade-assembly");
const soilMaterial=new Babylon.StandardMaterial("excavated-platform-soil",scene);
soilMaterial.diffuseColor=new Babylon.Color3(.38,.29,.19);
soilMaterial.specularColor=new Babylon.Color3(.025,.025,.025);
const soilLoads={front:0,rear:0};
const soilCapacities={front:7.8,rear:2.8};
const soilPayloads={front:null,rear:null};
const soilMounds=[];
const soilLastPoints={dozer:null,front:null,rear:null};
const soilDigPass={front:null,rear:null};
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

// Kaivettava torin maapohja: AITO muokattava korkeuskenttä
// hiekkalaatikon mekanismilla (main-vehicle-sandbox01.mjs:
// terrainHeightAt / alterTerrain / flushTerrain), laikun kokoisena.
// Hila 0,25 m (subdivisions 32, 33×33 kärkeä) — 1 m hila (9×9) olisi
// liian karkea kaivulle. RAJAUS: kartan maa laikun ULKOPUOLELLA jää
// kirjastogeometriaksi eikä muutu muokattavaksi; terrainHeightAt
// palauttaa 0 laikun ulkopuolella. Kaivurajat ovat hiekkalaatikon
// (bite .055, maxDepth .68 takakauha / .88 etukauha) ja maakuormat
// asemittain (front 7,8 / rear 2,8 m³); kippaus luo kasan kartalle
// (depositSoil) ja kaivettu kohta tummenee syvyyden mukaan
// (dugTerrainShade). Laikku on updatable, jotta kärjet päivittyvät.
const patchSize=8, patchSubdivisions=32, patchHalf=patchSize/2;
const patchCenter={x:-5,z:15}, patchBaseY=.09;
const digGround=Babylon.MeshBuilder.CreateGround("torin-kaivettava-maapohja",{width:patchSize,height:patchSize,subdivisions:patchSubdivisions,updatable:true},scene);
digGround.position.set(patchCenter.x,patchBaseY,patchCenter.z);
const soil=new Babylon.StandardMaterial("torin-kaivumaa",scene);soil.diffuseColor=new Babylon.Color3(.39,.27,.17);soil.specularColor=new Babylon.Color3(.02,.02,.02);digGround.material=soil;
digGround.isPickable=false;
const patchPositions=digGround.getVerticesData(Babylon.VertexBuffer.PositionKind);
const patchIndices=digGround.getIndices();
const patchNormals=digGround.getVerticesData(Babylon.VertexBuffer.NormalKind);
const patchPositionsOriginal=patchPositions.slice();
const patchVertexCount=patchPositions.length/3;
const patchColors=new Float32Array(patchVertexCount*4);
patchColors.fill(1);
digGround.setVerticesData(Babylon.VertexBuffer.ColorKind,patchColors,true);
digGround.useVertexColors=true;
const patchGrid=new Int32Array((patchSubdivisions+1)*(patchSubdivisions+1));
for(let i=0;i<patchPositions.length;i+=3){
  const ix=Math.max(0,Math.min(patchSubdivisions,Math.round((patchPositions[i]+patchHalf)/patchSize*patchSubdivisions)));
  const iz=Math.max(0,Math.min(patchSubdivisions,Math.round((patchPositions[i+2]+patchHalf)/patchSize*patchSubdivisions)));
  patchGrid[iz*(patchSubdivisions+1)+ix]=i/3;
}
let patchDirty=false;
let patchDigDepth=0;
function terrainHeightAt(x,z){
  const gx=(x-(patchCenter.x-patchHalf))/patchSize*patchSubdivisions;
  const gz=(z-(patchCenter.z-patchHalf))/patchSize*patchSubdivisions;
  if(gx<0||gz<0||gx>patchSubdivisions||gz>patchSubdivisions)return 0;
  const x0=Math.floor(gx),z0=Math.floor(gz);
  const x1=Math.min(patchSubdivisions,x0+1),z1=Math.min(patchSubdivisions,z0+1);
  const tx=gx-x0,tz=gz-z0;
  const h=(ix,iz)=>patchPositions[patchGrid[iz*(patchSubdivisions+1)+ix]*3+1]||0;
  const a=h(x0,z0)*(1-tx)+h(x1,z0)*tx;
  const b=h(x0,z1)*(1-tx)+h(x1,z1)*tx;
  return patchBaseY+a*(1-tz)+b*tz;
}
function alterTerrain(x,z,radiusX,delta,radiusZ=radiusX){
  let changed=false;
  const lx=x-patchCenter.x, lz=z-patchCenter.z;
  for(let i=0;i<patchPositions.length;i+=3){
    const dx=(patchPositions[i]-lx)/radiusX,dz=(patchPositions[i+2]-lz)/radiusZ;
    const d=Math.hypot(dx,dz);
    if(d>=1)continue;
    const weight=1-d;
    const next=Math.max(-3.5,Math.min(2.2,patchPositions[i+1]+delta*weight*weight));
    if(Math.abs(next-patchPositions[i+1])>.00001){
      patchPositions[i+1]=next;
      changed=true;
    }
  }
  if(changed)patchDirty=true;
  return changed;
}
function flushPatch(){
  if(!patchDirty)return;
  digGround.updateVerticesData(Babylon.VertexBuffer.PositionKind,patchPositions);
  Babylon.VertexData.ComputeNormals(patchPositions,patchIndices,patchNormals);
  digGround.updateVerticesData(Babylon.VertexBuffer.NormalKind,patchNormals);
  for(let i=0,j=0;i<patchPositions.length;i+=3,j+=4){
    const shade=dugTerrainShade(patchPositions[i+1]);
    patchColors[j]=shade;patchColors[j+1]=shade;patchColors[j+2]=shade;patchColors[j+3]=1;
  }
  digGround.updateVerticesData(Babylon.VertexBuffer.ColorKind,patchColors);
  digGround.refreshBoundingInfo();
  patchDirty=false;
}
function digPatchStep(){
  alterTerrain(patchCenter.x,patchCenter.z,2.8,-.18);
  patchDigDepth=Math.min(1.8,patchDigDepth+.18);
  flushPatch();
  // Kaivettu maa täyttää valitun aseman kauhan — sama kaava kuin
  // kauhan leikkaus renderöintiloopissa (bite × leveys × 8.0,
  // kapasiteettiin rajattuna). Ilman tätä KIPPAÄ MAA -nappi ei
  // koskaan aktivoidu: soilLoads täyttyy vain leikkauksesta, ja
  // "Kauha maa" täyttää ajoneuvon omaa scoop-laskuria — niin kävi
  // selaintarkistuksessa 2026-12-31 (lukema 0,7 m³, nappi tyhjä).
  const isLarge=selectedStation==="front";
  const biteWidth=isLarge?2.46:.90;
  const removedVolume=.18*biteWidth*(isLarge?1.0:.82);
  soilLoads[selectedStation]=Math.min(soilCapacities[selectedStation],soilLoads[selectedStation]+removedVolume*8.0);
  const tool=vehicle.getWorkToolNode(selectedStation);
  if(tool)updateSoilPayload(selectedStation,tool);
  $("targetInfo").textContent="Torin maapohjaa kaivettu "+patchDigDepth.toFixed(2)+" m (muokattava korkeuskenttä).";
}
function resetPatchSurface(){
  patchPositions.set(patchPositionsOriginal);
  patchDigDepth=0;patchDirty=true;flushPatch();
  $("targetInfo").textContent="Kaivanto tasattiin.";
}
$("digGround").addEventListener("click",()=>{digPatchStep();vehicle.excavateEarth();});
$("resetGround").addEventListener("click",()=>resetPatchSurface());

// Maaperä- ja kivifysiikka hiekkalaatikosta (main-vehicle-sandbox01.mjs
// rivit ~206–521) sellaisenaan, laikun korkeuskentälle sovitettuna:
// kauhan maapallo, kippaus kasaksi tai lavaan, kivien kuljetus /
// varastointi lavoihin, haarukoilla nostettavat lavat, puskulevyn valli.
const gravelForward=new Babylon.Vector3(0,0,1);
const gravelDown=new Babylon.Vector3(0,-1,0);
const inverseMatrix=new Babylon.Matrix();
function worldToLocal(node,worldPosition){
  node.computeWorldMatrix(true);
  node.getWorldMatrix().invertToRef(inverseMatrix);
  return Babylon.Vector3.TransformCoordinates(worldPosition,inverseMatrix);
}
function preserveWorldParent(node,parent){
  node.computeWorldMatrix(true);
  const world=node.getWorldMatrix().clone();
  let local=world;
  if(parent){
    parent.computeWorldMatrix(true);
    const inverse=parent.getWorldMatrix().clone();inverse.invert();
    local=world.multiply(inverse);
  }
  const scale=new Babylon.Vector3(1,1,1),rotation=new Babylon.Quaternion(),position=new Babylon.Vector3();
  local.decompose(scale,rotation,position);
  node.parent=parent;
  node.position.copyFrom(position);
  node.scaling.copyFrom(scale);
  node.rotationQuaternion=rotation;
  node.rotation.set(0,0,0);
}
function findBinForStone(worldPosition){
  for(const bin of cargoBins){
    bin.root.computeWorldMatrix(true);
    const local=worldToLocal(bin.root,worldPosition);
    if(Math.abs(local.x)<bin.width/2-.16&&Math.abs(local.z)<bin.depth/2-.16&&local.y>.50&&local.y<1.55)
      return {bin,local};
  }
  return null;
}
function updateSoilPayload(station,tool){
  let payload=soilPayloads[station];
  if(!payload||payload.parent!==tool){
    if(payload)payload.dispose();
    payload=Babylon.MeshBuilder.CreateSphere("soil-in-bucket-"+station,{diameter:.72,segments:10},scene);
    payload.parent=tool;
    payload.position.set(0,-.34,.34);
    payload.material=soilMaterial;
    soilPayloads[station]=payload;
  }
  const amount=soilLoads[station];
  payload.setEnabled(amount>.015);
  const capacity=soilCapacities[station];
  const fill=Math.max(0,Math.min(1,amount/capacity));
  if(station==="front")payload.scaling.set(.45+fill*2.35,.20+fill*.95,.38+fill*1.35);
  else payload.scaling.set(.28+fill*.92,.18+fill*.72,.28+fill*1.02);
  payload.position.set(0,-.43+fill*.20,.34);
  refreshDumpButton();
}
function depositSoil(station,tool){
  const amount=soilLoads[station];
  if(amount<=.015)return;
  const forward=tool.getDirection(gravelForward).normalize();
  const down=tool.getDirection(gravelDown).normalize();
  const point=tool.getAbsolutePosition().add(forward.scale(.62)).add(down.scale(.24));
  const target=findBinForStone(point);
  if(target){
    target.bin.storedSoil=(target.bin.storedSoil||0)+amount;
    if(!target.bin.soilPile){
      const pile=Babylon.MeshBuilder.CreateSphere("bin-soil-pile-"+cargoBins.indexOf(target.bin),{diameter:1,segments:12},scene);
      pile.parent=target.bin.root;pile.position.set(0,.64,0);pile.material=soilMaterial;target.bin.soilPile=pile;
    }
    const scale=.35+Math.min(1.15,Math.sqrt(target.bin.storedSoil)*.18);
    target.bin.soilPile.scaling.set(1.55*scale,.55*scale,1.35*scale);
  }else{
    const mound=Babylon.MeshBuilder.CreateSphere("dumped-platform-soil",{diameter:1,segments:12},scene);
    mound.position.set(point.x,Math.max(.05,terrainHeightAt(point.x,point.z)+.18),point.z);
    const volumeScale=Math.cbrt(Math.max(.08,amount));
    mound.scaling.set(.62+volumeScale*.34,.24+volumeScale*.22,.62+volumeScale*.34);
    mound.material=soilMaterial;
    soilMounds.push({mesh:mound,radius:Math.max(.72,mound.scaling.x*.9)});
  }
  soilLoads[station]=0;
  updateSoilPayload(station,tool);
}
function releaseGravelStone(stone,tool){
  stone.mesh.computeWorldMatrix(true);
  const worldPosition=stone.mesh.getAbsolutePosition().clone();
  const target=findBinForStone(worldPosition);
  if(target){
    const index=target.bin.stored.length;
    if(index<48){
      stone.mesh.parent=target.bin.root;
      stone.mesh.position.set(((index%4)-1.5)*.42,.59+Math.floor(index/16)*.29,((Math.floor(index/4)%4)-1.5)*.42);
      stone.mesh.rotationQuaternion=null;
      stone.mesh.rotation.set(0,0,0);
      stone.velocity.set(0,0,0);
      stone.carried=false;
      stone.carrierStation=null;
      stone.stored=true;
      target.bin.stored.push(stone);
      return;
    }
  }
  const worldForward=tool.getDirection(gravelForward).normalize();
  stone.mesh.parent=gravelRoot;
  stone.mesh.position.copyFrom(worldToLocal(gravelRoot,worldPosition));
  stone.carried=false;
  stone.carrierStation=null;
  stone.displaced=true;
  stone.velocity.copyFrom(worldForward.scale(.55));
}
function toolCaptureZone(type,local){
  if(type==="frontBucket")return Math.abs(local.x)<1.02&&local.y>-.78&&local.y<-.12&&local.z>.08&&local.z<.92;
  if(type==="rearBucket")return Math.abs(local.x)<.34&&local.y>-.56&&local.y<-.08&&local.z>.02&&local.z<.67;
  if(type==="grapple")return Math.abs(local.x)<.42&&local.y>-1.18&&local.y<-.22&&local.z>.02&&local.z<.78;
  if(type==="forks"){
    const nearLeft=Math.abs(local.x+.4)<.24;
    const nearRight=Math.abs(local.x-.4)<.24;
    return (nearLeft||nearRight)&&local.y>-.68&&local.y<-.08&&local.z>.02&&local.z<1.72;
  }
  return false;
}
function canCaptureWithTool(type,local){
  if(type==="grapple")return vehicle.state.grappleOpening<.42&&toolCaptureZone(type,local);
  return toolCaptureZone(type,local);
}
function shouldReleaseToolLoad(station,type){
  if(type==="grapple")return vehicle.state.grappleOpening>.62;
  if(station==="front"&&type==="frontBucket")return Math.abs(vehicle.state.bucketAngle)>1.05;
  if(station==="rear"&&(type==="rearBucket"||type==="frontBucket"))
    return Math.abs(vehicle.state.diggerBucket)>1.05||Math.abs(vehicle.state.rototiltTilt)>.72;
  return false;
}
function resetGravelAndBins(){
  for(const stone of gravel){
    stone.mesh.parent=gravelRoot;
    stone.mesh.position.copyFrom(stone.initial.position);
    stone.mesh.scaling.copyFrom(stone.initial.scaling);
    stone.mesh.rotationQuaternion=null;
    stone.mesh.rotation.copyFrom(stone.initial.rotation);
    stone.velocity.set(0,0,0);
    stone.displaced=false;stone.carried=false;stone.carrierStation=null;stone.stored=false;
  }
  for(const bin of cargoBins){
    bin.stored.length=0;bin.storedSoil=0;
    if(bin.soilPile){bin.soilPile.dispose();bin.soilPile=null;}
  }
}
scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(.04,scene.getEngine().getDeltaTime()/1000);
  if(!(dt>0))return;
  const contacts=[];
  if(gravelDozer)contacts.push({node:gravelDozer,radius:1.9,strength:5.6});
  const activeTools=[];
  if(!vehicle.state.toolSwitching){
    for(const station of ["front","rear"]){
      if(station==="rear"&&!vehicle.state.rearSupports)continue;
      const tool=vehicle.getWorkToolNode(station);
      if(!tool)continue;
      const type=vehicle.getWorkToolInfo(station).tool;
      const forward=tool.getDirection(gravelForward).normalize();
      const down=tool.getDirection(gravelDown).normalize();
      const point=tool.getAbsolutePosition().add(forward.scale(type==="forks"?.48:.35)).add(down.scale(.18));
      const radius=type==="frontBucket"?1.5:type==="rearBucket"?.95:type==="grapple"?1.15:1.25;
      contacts.push({node:tool,point,radius,strength:7.8});
      activeTools.push({station,type,node:tool});
      if(type==="frontBucket"||type==="rearBucket")updateSoilPayload(station,tool);
    }
  }
  for(const item of activeTools){
    if(item.type!=="frontBucket"&&item.type!=="rearBucket")continue;
    const tool=item.node;
    const forward=tool.getDirection(gravelForward).normalize();
    const down=tool.getDirection(gravelDown).normalize();
    const tip=tool.getAbsolutePosition().add(forward.scale(.58)).add(down.scale(.34));
    const surface=terrainHeightAt(tip.x,tip.z);
    const previousTip=soilLastPoints[item.station];
    const travel=previousTip?Math.min(.24,Babylon.Vector3.Distance(tip,previousTip)):0;
    soilLastPoints[item.station]=tip.clone();
    let pass=soilDigPass[item.station];
    const isLarge=item.type==="frontBucket";
    const bucketDepth=isLarge?.88:.68;
    const bucketCapacity=soilCapacities[item.station];
    const biteWidth=isLarge?2.46:.90;
    const biteRadiusX=isLarge?1.30:.52;
    const biteRadiusZ=isLarge?.78:.48;
    if(pass&&tip.y>pass.entryY+.38){
      soilDigPass[item.station]=null;
      pass=null;
    }
    const touching=tip.y<=surface+.10&&tip.y>=surface-bucketDepth-.04;
    if(!pass&&touching&&soilLoads[item.station]<bucketCapacity){
      pass={entryY:surface,cutDepth:0,maxDepth:bucketDepth};
      soilDigPass[item.station]=pass;
    }
    if(pass&&travel>.002&&touching&&soilLoads[item.station]<bucketCapacity){
      const bite=Math.min(pass.maxDepth-pass.cutDepth,travel*.72,.055);
      if(bite>.001&&alterTerrain(tip.x,tip.z,biteRadiusX,-bite,biteRadiusZ)){
        const removedVolume=bite*biteWidth*(isLarge?1.0:.82);
        pass.cutDepth+=bite;
        soilLoads[item.station]=Math.min(bucketCapacity,soilLoads[item.station]+removedVolume*8.0);
        updateSoilPayload(item.station,tool);
      }
    }
    const bucketDumpAngle=item.station==="front"
      ? Math.max(0,vehicle.state.bucketAngle)
      : Math.max(0,vehicle.state.diggerBucket)+Math.max(0,vehicle.state.rototiltTilt);
    const dumpThreshold=item.station==="front"?.34:.30;
    if(bucketDumpAngle>dumpThreshold&&soilLoads[item.station]>.015){
      depositSoil(item.station,tool);
      soilDigPass[item.station]=null;
    }
  }
  if(gravelDozer){
    const p=gravelDozer.getAbsolutePosition();
    const previous=soilLastPoints.dozer;
    if(previous&&p.y<1.0){
      const dx=p.x-previous.x,dz=p.z-previous.z;
      const travel=Math.hypot(dx,dz);
      if(travel>.006){
        const nx=dx/travel,nz=dz/travel;
        alterTerrain(p.x-nx*.48,p.z-nz*.48,1.05,-.10*Math.min(1,travel));
        alterTerrain(p.x+nx*.72,p.z+nz*.72,1.25,.075*Math.min(1,travel));
        for(const pile of soilMounds){
          const relX=pile.mesh.position.x-p.x,relZ=pile.mesh.position.z-p.z;
          const along=relX*nx+relZ*nz;
          const across=Math.abs(relX*nz-relZ*nx);
          const vertical=Math.abs(pile.mesh.position.y-p.y);
          if(along>-.15&&along<2.1&&across<1.55+pile.radius*.25&&vertical<1.8){
            const shove=Math.min(.18,travel*1.7);
            pile.mesh.position.x+=nx*shove;
            pile.mesh.position.z+=nz*shove;
            pile.mesh.position.y=Math.max(.08,terrainHeightAt(pile.mesh.position.x,pile.mesh.position.z)+pile.mesh.scaling.y*.55);
          }
        }
      }
    }
    soilLastPoints.dozer=p.clone();
  }
  flushPatch();
  for(const bin of cargoBins){
    if(bin.attachedTo){
      const tool=bin.attachedTo;
      const binPosition=bin.root.getAbsolutePosition();
      const lower=binPosition.y-.08;
      let supportTop=0;
      for(const other of cargoBins){
        if(other===bin||other.attachedTo)continue;
        const p=other.root.getAbsolutePosition();
        if(Math.abs(p.x-binPosition.x)<.45&&Math.abs(p.z-binPosition.z)<.45&&p.y>supportTop)
          supportTop=p.y+1.52;
      }
      if(binPosition.y>supportTop+.25)bin.lifted=true;
      if(bin.lifted&&lower<=supportTop+.035){
        preserveWorldParent(bin.root,null);
        bin.attachedTo=null;
        bin.lifted=false;
      }
    }else if(!vehicle.state.toolSwitching){
      for(const station of ["front","rear"]){
        const type=vehicle.getWorkToolInfo(station).tool;
        if(type!=="forks"||(station==="rear"&&!vehicle.state.rearSupports))continue;
        const fork=vehicle.getWorkToolNode(station);
        if(!fork)continue;
        const local=worldToLocal(fork,bin.root.getAbsolutePosition());
        if(Math.abs(local.x)<.24&&local.y>-.98&&local.y<-.18&&local.z>.35&&local.z<1.95){
          preserveWorldParent(bin.root,fork);
          bin.attachedTo=fork;
          bin.lifted=false;
          break;
        }
      }
    }
  }
  for(const stone of gravel){
    if(stone.carried){
      const carrier=activeTools.find(item=>item.station===stone.carrierStation);
      if(carrier&&shouldReleaseToolLoad(carrier.station,carrier.type)){
        releaseGravelStone(stone,carrier.node);
      }
      continue;
    }
    if(stone.stored)continue;
    const mesh=stone.mesh;
    const worldPosition=mesh.getAbsolutePosition();
    for(const contact of contacts){
      const center=contact.point||contact.node.getAbsolutePosition();
      const dx=worldPosition.x-center.x;
      const dz=worldPosition.z-center.z;
      const dy=Math.abs(worldPosition.y-center.y);
      const distance=Math.hypot(dx,dz);
      if(distance<contact.radius&&dy<1.65){
        const falloff=1-distance/contact.radius;
        const inv=distance>.001?1/distance:0;
        stone.displaced=true;
        stone.velocity.x+=(dx*inv)*contact.strength*falloff*dt;
        stone.velocity.z+=(dz*inv)*contact.strength*falloff*dt;
        if(contact.node===gravelDozer&&Math.abs(dx)<.9)stone.velocity.z-=.8*falloff*dt;
      }
    }
    for(const tool of activeTools){
      const local=worldToLocal(tool.node,worldPosition);
      if(canCaptureWithTool(tool.type,local)){
        mesh.computeWorldMatrix(true);
        mesh.parent=tool.node;
        mesh.position.copyFrom(worldToLocal(tool.node,worldPosition));
        stone.velocity.set(0,0,0);
        stone.carried=true;
        stone.carrierStation=tool.station;
        break;
      }
    }
    if(stone.carried)continue;
    mesh.position.x+=stone.velocity.x*dt;
    mesh.position.z+=stone.velocity.z*dt;
    stone.velocity.scaleInPlace(Math.exp(-2.6*dt));
    const groundHeight=terrainHeightAt(worldPosition.x,worldPosition.z);
    const floor=groundHeight+stone.radius*.72;
    if(stone.displaced||groundHeight<-.025){
      stone.displaced=true;
      if(worldPosition.y<floor)mesh.position.y+=floor-worldPosition.y;
      else if(worldPosition.y>floor)mesh.position.y=Math.max(floor,mesh.position.y-2.8*dt);
    }
  }
});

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
 // Ajodiag: keskimmäinen joystick AJO-tilassa ei liikuttanut konetta
 // selaintarkistuksessa (2026-12-31, 63 s täysi veto), vaikka kytkentä on
 // hiekkalaatikon oma ja driveControl siirtää rootia. Tämä näyttää tikun
 // akselin, tilan (drive/rototilt), aseman, toolSwitching-tilan, koneen
 // juuren paikan ja ajokohteen, jotta näkyy tuleeko veto perille, onko
 // tila ajossa ja liikkuuko juuri. Vasen tikku (KÄÄNTÖ/VARSI) ei
 // liikuttanut varttakaan samassa tarkistuksessa — sen akseli +
 // kaivurin kulmat samalla rivillä.
 const driveDiag=document.createElement("div");
 driveDiag.id="driveDiag";
 driveDiag.style.cssText="font-size:11px;color:#e8c879;margin-top:5px";
 driveDiag.textContent="Ajo: ei vetoa vielä.";
 workDiag.after(driveDiag);
 let driveDiagCenter="",driveDiagLeft="";
 function rootPos(){try{const p=vehicle.root?.position;return p?p.x.toFixed(1)+","+p.z.toFixed(1):"?";}catch{return "?";}}
 function refreshDriveDiag(){
  driveDiag.textContent="Ajo: "+(driveDiagCenter||"ei vetoa vielä.")+(driveDiagLeft?" · "+driveDiagLeft:"");
 }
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
 supports:()=>vehicle.setSupports(!vehicle.state.supports),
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

// Takapään ohjaimet hiekkalaatikosta (main-vehicle-sandbox01.mjs)
// sellaisenaan: saksilava (2 tilaa), kaivurin vasen/oikea joystick,
// pieni jatkejoystick ja keskimmäinen joystick (etupäässä ohjaamon
// kääntö + kauhan kallistus, takapäässä ajo TAI rototiltti).
// HUOM: takapään akselit ovat hiekkalaatikon kartoituksella
// (moveDiggerArm(-y...), moveDiggerBoom(-y...), lift(-y...) jne.) —
// niitä ei ole käännetty; hiekkalaatikko on referenssi ja suunta
// varmistetaan selaintarkistuksessa erikseen. (Etupään workStick
// käyttää Raksassa käännettyä akselia moveLoader(y*dt) — siihen ei
// kosketa.)
const scissorModeButton=document.querySelector("#scissorModeButton");
const scissorModeLabel=document.querySelector("#scissorModeLabel");
let scissorMode="lift";
function refreshScissorMode(){
  const tipping=scissorMode==="tip";
  scissorModeLabel.textContent=tipping?"KIPPI + LEVENNYS":"NOSTO + PYÖRITYS";
  scissorModeButton.textContent=tipping?"VAIHDA NOSTOON":"VAIHDA KIPPIIN";
  document.querySelector("#scissorStick").setAttribute("aria-label",tipping
    ?"Saksilavan joystick: pystyliike kippi, vaakaliike levennys"
    :"Saksilavan joystick: pystyliike nosto, vaakaliike pyöritys");
}
scissorModeButton.addEventListener("click",()=>{
  scissorMode=scissorMode==="lift"?"tip":"lift";
  refreshScissorMode();
});
attachJoystick("scissorStick",(x,y,dt)=>{
  if(scissorMode==="lift"){
    vehicle.rotatePlatform(x*1.25*dt);
    vehicle.lift(-y*1.6*dt);
  } else {
    vehicle.extendPlatform(x*.9*dt);
    vehicle.tiltPlatform(-y*.9*dt);
  }
},30,false);
refreshScissorMode();
attachJoystick("diggerLeftStick",(x,y,dt)=>{
  driveDiagLeft="vasen x "+x.toFixed(2)+" y "+y.toFixed(2)+" · kääntö "+vehicle.state.diggerYaw.toFixed(2)+" · varsi "+vehicle.state.diggerArm.toFixed(2)+" · tukijalat "+vehicle.state.rearSupports;
  refreshDriveDiag();
  vehicle.rotateDigger(x*1.5*dt);
  vehicle.moveDiggerArm(-y*1.25*dt);
},34,"rear");
attachJoystick("diggerRightStick",(x,y,dt)=>{
  vehicle.moveDiggerBucket(x*1.5*dt);
  vehicle.moveDiggerBoom(-y*1.15*dt);
},34,"rear");
attachJoystick("diggerExtensionStick",(x,y,dt)=>{
  vehicle.extendDiggerBoom(x*.8*dt);
  vehicle.extendDiggerArm(-y*.8*dt);
},18,"rear");
const centerModeButton=document.querySelector("#centerModeButton");
function refreshCenterMode(){
  const driving=vehicle.state.centerMode==="drive";
  centerModeButton.textContent=driving?"VAIHDA ROTOTILTTIIN":"VAIHDA AJOON";
  centerModeButton.setAttribute("aria-label",driving?"Vaihda keskimmäinen joystick rototiltin ohjaukseen":"Vaihda keskimmäinen joystick ajamiseen");
  // Tila näkyy diagissa jo ennen vetoa, jotta napin painallus
  // (drive/rototilt) erottuu vedon puuttumisesta. HUOM: selectedStation
  // on tässä kohdassa vielä TDZ:ssä (let vasta alempana), joten sitä
  // ei lueta tässä — asema tulee näkyviin vasta vedon diag-rivillä.
  driveDiagCenter="tila "+vehicle.state.centerMode+" · kone "+rootPos()+" · kohde "+vehicle.state.driveTarget;
  refreshDriveDiag();
}
attachJoystick("diggerRototiltStick",(x,y,dt)=>{
  driveDiagCenter="keskisauva x "+x.toFixed(2)+" y "+y.toFixed(2)+" · tila "+vehicle.state.centerMode+" · asema "+selectedStation+" · toolSwitching "+vehicle.state.toolSwitching+" · kone "+rootPos()+" · kohde "+vehicle.state.driveTarget;
  refreshDriveDiag();
  if(selectedStation==="front"){
    vehicle.rotateCab(x*1.9*dt);
    vehicle.tiltLoaderBucket(y*1.25*dt);
  } else if(vehicle.state.centerMode==="drive"){
    if(Math.abs(x)>.08||Math.abs(y)>.08)vehicle.setRearSupports(false);
    vehicle.driveControl(-y,x,dt);
  } else {
    vehicle.rotateDiggerRototilt(x*1.5*dt);
    vehicle.tiltDiggerRototilt(y*1.2*dt);
  }
},22,"rear");
centerModeButton.addEventListener("click",()=>{
  vehicle.setCenterMode(vehicle.state.centerMode==="drive"?"rototilt":"drive");
  refreshCenterMode();
});
refreshCenterMode();
const dozerHeightSlider=document.querySelector("#dozerHeightSlider");
const dozerHeightValue=document.querySelector("#dozerHeightValue");
function updateDozerHeight(){
  const normalized=Number(dozerHeightSlider.value)/100;
  const height=.25+normalized*1.30;
  vehicle.setDozerHeight(height);
  dozerHeightValue.textContent=normalized<.34?"ALHAALLA":normalized>.72?"YLHÄÄLLÄ":"KESKELLÄ";
}
dozerHeightSlider.addEventListener("input",updateDozerHeight);
dozerHeightSlider.addEventListener("pointerdown",event=>event.stopPropagation());
dozerHeightSlider.addEventListener("touchstart",event=>event.stopPropagation(),{passive:true});
updateDozerHeight();

// Kytkentä: hiekkalaatikon kytkentäkäsittelijä sellaisenaan —
// valikon "Irrota / kytke" -nappi on sama nappi, sen teksti seuraa
// nyt tilaa (IRROTA/YHDISTÄ, tai "ALLE 1 M" kun moduulit ovat liian
// kaukana yhdistettäväksi). POIKKEAMA: nappi on Raksan valikossa,
// ei hiekkalaatikon ylärivin kytkentäkytkimenä.
const couplingButton=document.querySelector("#couplingButton");
function refreshDriveState(){
  couplingButton.textContent=vehicle.state.connected?"IRROTA":"YHDISTÄ";
  couplingButton.setAttribute("aria-label",vehicle.state.connected?"Irrota etu- ja takamoduuli":"Yhdistä etu- ja takamoduuli");
}
couplingButton.addEventListener("click",()=>{
  const wasConnected=vehicle.state.connected;
  const result=vehicle.toggleDisconnect();
  if(!wasConnected&&!result&&vehicle.state.lastCouplingResult==="too-far"){
    couplingButton.textContent="ALLE 1 M";
    couplingButton.setAttribute("aria-label","Liitoskohdat ovat yli metrin päässä toisistaan");
    return;
  }
  vehicle.setDriveTarget(vehicle.state.connected?"combination":selectedStation);
  refreshDriveState();
});
refreshDriveState();

// Aseman valinta hiekkalaatikon data-station-mallilla: takapää
// näyttää 5 takajoystickia, etupää 2 etujoystickia (+ keskimmäinen
// ohjaamotilassa). Vain yhden aseman ohjaimet näkyvät kerrallaan.
// POIKKEAMA: hiekkalaatikossa valinta on kiinteä ylärivi; Raksassa
// yläosa on otsikkopaneelin + valikkonapin käytössä, joten
// TAKAPÄÄ/ETUPÄÄ-napit ovat "Toiminnot"-valikossa. Valintalogiikka
// (selectStation) on hiekkalaatikon sellaisenaan.
let selectedStation="rear";
const stationButtons=[...document.querySelectorAll("[data-station]")];
const rearControls=document.querySelector("#rearControls");
const frontControls=document.querySelector("#frontControls");
const centerStick=document.querySelector("#diggerRototiltStick");
const toolCycleButton=document.querySelector("#toolCycleButton");
const attachmentControl=document.querySelector("#attachmentControl");
const attachmentSlider=document.querySelector("#attachmentSlider");
const toolNames={frontBucket:"ETUKAUHA",rearBucket:"KAIVURIKAUHA",grapple:"KOURA",forks:"TRUKKIPIIKIT",none:"EI TYÖLAITETTA"};
function refreshToolButton(message){
  const info=vehicle.getWorkToolInfo(selectedStation);
  toolCycleButton.textContent=message||("TYÖLAITE: "+toolNames[info.tool]);
  toolCycleButton.disabled=!!info.switching;
  const adjustable=info.tool==="grapple"||info.tool==="forks";
  attachmentControl.hidden=!adjustable;
  if(adjustable)attachmentSlider.value=String(Math.round((info.adjustment??(info.tool==="grapple"?.18:.5))*100));
}
attachmentSlider.addEventListener("input",()=>{
  vehicle.setWorkToolAdjustment(selectedStation,Number(attachmentSlider.value)/100);
});
attachmentSlider.addEventListener("pointerdown",event=>event.stopPropagation());
attachmentSlider.addEventListener("touchstart",event=>event.stopPropagation(),{passive:true});
toolCycleButton.addEventListener("click",async()=>{
  const stationAtStart=selectedStation;
  let message=null;
  toolCycleButton.disabled=true;
  toolCycleButton.textContent="LASKETAAN / KESKITETÄÄN…";
  stationButtons.forEach(button=>button.disabled=true);
  couplingButton.disabled=true;
  try{
    const result=await vehicle.cycleWorkTool(stationAtStart);
    if(!result?.ok)message=result?.reason==="modules-separated"?"KYTKETTY YHDISTELMÄ":result?.reason==="no-other-tools"?"EI MUITA TYÖLAITTEITA":"ODOTA";
  }catch(error){
    console.error("Automatic tool exchange failed:",error);
    message="VAIHTO VIRHE";
  }finally{
    stationButtons.forEach(button=>button.disabled=false);
    couplingButton.disabled=false;
    refreshToolButton(message);
  }
});
function selectStation(station){
  selectedStation=station;
  vehicle.setDriveTarget(station);
  const rearSelected=station==="rear";
  for(const button of stationButtons){
    button.setAttribute("aria-pressed",String(button.dataset.station===station));
  }
  rearControls.hidden=!rearSelected;
  frontControls.hidden=rearSelected;
  centerStick.hidden=false;
  dozerHeightSlider.parentElement.hidden=!rearSelected;
  centerModeButton.hidden=!rearSelected;
  document.body.classList.toggle("front-station",!rearSelected);
  centerStick.setAttribute("aria-label",rearSelected
    ?"Keskimmäinen joystick: ajaminen tai rototiltin ohjaus"
    :"Keskimmäinen joystick: etuhytin ja kurottajapuomin kääntö");
  centerStick.querySelector(".joystick-label").textContent=rearSelected?"AJO / ROTOTILTTI":"HYTTI + PUOMI KÄÄNTÖ";
  if(rearSelected)vehicle.setCenterMode("rototilt");
  else vehicle.setCenterMode("drive");
  refreshCenterMode();
  refreshToolButton();
  refreshDumpButton();
  return station;
}
for(const button of stationButtons){
  button.addEventListener("click",()=>selectStation(button.dataset.station));
}
// KIPPAÄ MAA: hiekkalaatikon manuaalinen kippaus — kallistuksella
// kippaaminen vaatii tarkan kallistuskulman (.34/.30 rad), joten
// kuorma jää helposti kauhaan. Nappi kippaa valitun aseman kuorman
// saman depositSoil-reitin kautta kallistuksesta riippumatta.
// HUOM: tämän lohkon on oltava ENNEN selectStation("rear")-kutsua —
// selectStation kutsuu refreshDumpButton():ia, ja jos dumpSoilButton
// on vielä TDZ:ssa, lataus kaatuu ("Cannot access ... before
// initialization") eikä 3D käynnisty lainkaan (sama vika kuin
// kippaushaaran esikatselussa 2026-12-31).
const dumpSoilButton=document.querySelector("#dumpSoilButton");
let dumpButtonState="";
function refreshDumpButton(){
  const amount=soilLoads[selectedStation]||0;
  const label=amount>.015?"KIPPAÄ MAA ("+amount.toFixed(1).replace(".",",")+")":"KIPPAÄ MAA";
  const state=label+"|"+(amount<=.015);
  if(state===dumpButtonState)return;
  dumpButtonState=state;
  dumpSoilButton.textContent=label;
  dumpSoilButton.disabled=amount<=.015;
  dumpSoilButton.setAttribute("aria-label",amount>.015?("Kippaa maa kauhasta, kuormaa "+amount.toFixed(1).replace(".",",")):"Kippaa maa kauhasta, kauha on tyhjä");
}
dumpSoilButton.addEventListener("click",()=>{
  if((soilLoads[selectedStation]||0)<=.015)return;
  const tool=vehicle.getWorkToolNode(selectedStation);
  if(!tool)return;
  depositSoil(selectedStation,tool);
  refreshDumpButton();
});
refreshDumpButton();
selectStation("rear");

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
$("resetMaterials").addEventListener("click",()=>{vehicle.resetMaterials();resetPatchSurface();resetGravelAndBins();status.textContent="Maa ja kivet palautettu.";updateVehicleStatus();});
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