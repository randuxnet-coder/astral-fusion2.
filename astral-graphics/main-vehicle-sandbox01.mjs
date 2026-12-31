import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";
import { dugTerrainShade } from "./sandboxTerrainShade.mjs";

const canvas=document.querySelector("#renderCanvas");
const errorBox=document.querySelector("#error");
let core;
try {
  core=await createAstralGraphicsCore({
    canvas,babylon:Babylon,preferWebGPU:false,
    onError(error,meta){
      errorBox.textContent="3D-virhe ("+meta.phase+"): "+(error?.message||String(error));
    }
  });
  const scene=core.createScene({
    id:"vehicle-8x8-sandbox01",
    clearColor:new Babylon.Color4(.67,.72,.74,1)
  });
  const camera=new Babylon.ArcRotateCamera(
    "vehicle-sandbox-camera",
    -Math.PI/2.45,
    Math.PI/3.05,
    31,
    new Babylon.Vector3(0,2.1,0),
    scene
  );
  camera.lowerRadiusLimit=13;
  camera.upperRadiusLimit=65;
  camera.wheelPrecision=45;
  camera.panningSensibility=0;
  camera.attachControl(canvas,true);
  scene.activeCamera=camera;

  const skyLight=new Babylon.HemisphericLight(
    "sandbox-sky-light",new Babylon.Vector3(0,1,0),scene
  );
  skyLight.intensity=.9;
  const sun=new Babylon.DirectionalLight(
    "sandbox-sun",new Babylon.Vector3(-.5,-1,.35),scene
  );
  sun.position.set(8,16,-10);
  sun.intensity=1.05;

  // Editable full-platform terrain. The 100 × 100 m surface is a 1 m grid.
  const terrainSize=100,terrainSubdivisions=200,terrainHalf=terrainSize/2;
  const ground=Babylon.MeshBuilder.CreateGround(
    "vehicle-diggable-platform",{width:terrainSize,height:terrainSize,subdivisions:terrainSubdivisions,updatable:true},scene
  );
  const groundMaterial=new Babylon.StandardMaterial("sandbox-ground-material",scene);
  groundMaterial.diffuseColor=new Babylon.Color3(.34,.38,.36);
  groundMaterial.specularColor=new Babylon.Color3(.04,.04,.04);
  ground.material=groundMaterial;
  ground.isPickable=false;
  const terrainPositions=ground.getVerticesData("position");
  const terrainIndices=ground.getIndices();
  const terrainNormals=ground.getVerticesData("normal");
  // Kaivetut kohdat erottuvat ylhäältä: madalletut kärjet tummenevat
  // vertex-väreillä (tuore kaivettu maa on tummempaa). Alkuun kaikki
  // kärjet ovat valkoisia eli materiaalin oma väri muuttumattomana.
  // Babylonin color-puskuri on RGBA (4 lukua kärkeä kohden).
  const terrainVertexCount=terrainPositions.length/3;
  const terrainColors=new Float32Array(terrainVertexCount*4);
  terrainColors.fill(1);
  ground.setVerticesData("color",terrainColors,true);
  ground.useVertexColors=true;
  const terrainGrid=new Int32Array((terrainSubdivisions+1)*(terrainSubdivisions+1));
  for(let i=0;i<terrainPositions.length;i+=3){
    const ix=Math.max(0,Math.min(terrainSubdivisions,Math.round((terrainPositions[i]+terrainHalf)/terrainSize*terrainSubdivisions)));
    const iz=Math.max(0,Math.min(terrainSubdivisions,Math.round((terrainPositions[i+2]+terrainHalf)/terrainSize*terrainSubdivisions)));
    terrainGrid[iz*(terrainSubdivisions+1)+ix]=i/3;
  }
  let terrainDirty=false;
  function terrainHeightAt(x,z){
    const gx=Math.max(0,Math.min(terrainSubdivisions,(x+terrainHalf)/terrainSize*terrainSubdivisions));
    const gz=Math.max(0,Math.min(terrainSubdivisions,(z+terrainHalf)/terrainSize*terrainSubdivisions));
    const x0=Math.floor(gx),z0=Math.floor(gz);
    const x1=Math.min(terrainSubdivisions,x0+1),z1=Math.min(terrainSubdivisions,z0+1);
    const tx=gx-x0,tz=gz-z0;
    const h=(ix,iz)=>terrainPositions[terrainGrid[iz*(terrainSubdivisions+1)+ix]*3+1]||0;
    const a=h(x0,z0)*(1-tx)+h(x1,z0)*tx;
    const b=h(x0,z1)*(1-tx)+h(x1,z1)*tx;
    return a*(1-tz)+b*tz;
  }
  function alterTerrain(x,z,radiusX,delta,radiusZ=radiusX){
    let changed=false;
    for(let i=0;i<terrainPositions.length;i+=3){
      const dx=(terrainPositions[i]-x)/radiusX,dz=(terrainPositions[i+2]-z)/radiusZ;
      const d=Math.hypot(dx,dz);
      if(d>=1)continue;
      const weight=1-d;
      const next=Math.max(-3.5,Math.min(2.2,terrainPositions[i+1]+delta*weight*weight));
      if(Math.abs(next-terrainPositions[i+1])>.00001){
        terrainPositions[i+1]=next;
        changed=true;
      }
    }
    if(changed)terrainDirty=true;
    return changed;
  }
  function flushTerrain(){
    if(!terrainDirty)return;
    ground.updateVerticesData("position",terrainPositions);
    Babylon.VertexData.ComputeNormals(terrainPositions,terrainIndices,terrainNormals);
    ground.updateVerticesData("normal",terrainNormals);
    // Vain kaivetut kärjet tummenevat, tummuus suhteessa kaivusyvyyteen;
    // nostettu maa ja täytetty kuoppa palautuvat vaaleiksi.
    for(let i=0,j=0;i<terrainPositions.length;i+=3,j+=4){
      const shade=dugTerrainShade(terrainPositions[i+1]);
      terrainColors[j]=shade;terrainColors[j+1]=shade;terrainColors[j+2]=shade;terrainColors[j+3]=1;
    }
    ground.updateVerticesData("color",terrainColors);
    ground.refreshBoundingInfo();
    terrainDirty=false;
  }

  // Only the 8×8 vehicle is created; all external worksite props are disabled.
  const vehicle=createVehicle8x8Test01(Babylon,scene,{
    includeWorksiteProps:false,
    position:{x:0,z:0}
  });

  // A loose crushed-stone stockpile made from individual movable pieces.
  // The pile is doubled to 440 stones; the low-poly meshes keep it lightweight.
  const gravelRoot=new Babylon.TransformNode("loose-gravel-stockpile",scene);
  gravelRoot.position.set(.35,0,-8.25);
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
    gravel.push({mesh:stone,radius,velocity:new Babylon.Vector3(0,0,0),displaced:false,carried:false,carrierStation:null});
  }
  // Stackable aggregate bins: raised fork tunnels, retaining sides and corner stack guides.
  const cargoBins=[];
  const binMaterial=new Babylon.StandardMaterial("aggregate-bin-steel",scene);
  binMaterial.diffuseColor=new Babylon.Color3(.34,.39,.42);
  binMaterial.specularColor=new Babylon.Color3(.18,.18,.18);
  const binEdgeMaterial=new Babylon.StandardMaterial("aggregate-bin-edge",scene);
  binEdgeMaterial.diffuseColor=new Babylon.Color3(.72,.58,.28);
  for(let i=0;i<3;i++){
    const root=new Babylon.TransformNode("stackable-gravel-bin-"+i,scene);
    root.position.set(5.2+i*2.85,0,-8.25);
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
    // Two long skids create clear channels for the fork tines below the floor.
    for(const side of [-1,1]){
      const skid=wall("gravel-bin-fork-skid-"+i,.22,.32,depth+.08,side*.77,.16,0);
      skid.material=binEdgeMaterial;
      // Stacking feet sit directly over the skids; the next bin nests on these guides.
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
  // One continuous digging pass is limited to the bucket's own depth.
  // Lifting clear of the surface resets the pass so the same hole can be deepened in layers.
  const soilDigPass={front:null,rear:null};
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
    // Scale the visible load to the actual bucket cavity: the loader bucket is
    // almost three times wider than the excavator bucket.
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
    // Persistent bucket cuts and a simple blade windrow operate on the whole platform.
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
      // A clear lift ends the current pass. A new descent can then remove another layer.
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
          // The wide loader bucket removes a much broader strip and carries proportionally more soil.
          const removedVolume=bite*biteWidth*(isLarge?1.0:.82);
          pass.cutDepth+=bite;
          // A bite should produce a useful bucketful, not a barely visible dusting.
          // Both buckets get a stronger fill rate; capacity still limits each pass.
          soilLoads[item.station]=Math.min(bucketCapacity,soilLoads[item.station]+removedVolume*8.0);
          updateSoilPayload(item.station,tool);
        }
      }
      // Empty on a moderate forward dump tilt, not only at the end of the control range.
      // Front loader bucket tips directly; rear bucket also accounts for rototilt tilt.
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
          // Push already dumped earth piles as well as reshaping the loose ground.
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
    flushTerrain();
    // Forks enter the open-ended channels; a lifted bin follows the fork carriage.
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
          // The fork carriage approaches from the open end; tines line up with both tunnels.
          if(Math.abs(local.x)<.24&&local.y>-.98&&local.y<-.18&&local.z>.35&&local.z<1.95){
            preserveWorldParent(bin.root,fork);
            bin.attachedTo=fork;
            bin.lifted=false;
            break;
          }
        }
      }
    }
    // A closed grapple or a bucket/fork cavity can retain individual stones.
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
      // When digging lowers the ground under the stockpile, loose stones fall
      // into the cut instead of remaining suspended at the old ground height.
      if(stone.displaced||groundHeight<-.025){
        stone.displaced=true;
        if(worldPosition.y<floor)mesh.position.y+=floor-worldPosition.y;
        else if(worldPosition.y>floor)mesh.position.y=Math.max(floor,mesh.position.y-2.8*dt);
      }
    }
  });

  // Two touch joysticks for the rear excavator. First input deploys rear stabilizers.
  function attachJoystick(id, onMove, knobTravel=34, deploySupports=false) {
    const pad=document.querySelector("#"+id);
    const knob=pad.querySelector(".joystick-knob");
    let activePointer=null, axis={x:0,y:0}, frameId=null, lastFrame=0;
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
    };
    pad.addEventListener("pointerup",release);
    pad.addEventListener("pointercancel",release);
    pad.addEventListener("lostpointercapture",release);
  }
  // Rear scissor lift has two explicit modes; no duplicated legacy handlers.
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

  // Three independent rear excavator controls: two full-size joysticks and a smaller central rototilt joystick.
  attachJoystick("diggerLeftStick",(x,y,dt)=>{
    vehicle.rotateDigger(x*1.5*dt);
    vehicle.moveDiggerArm(-y*1.25*dt);
  },34,"rear");
  attachJoystick("diggerRightStick",(x,y,dt)=>{
    vehicle.moveDiggerBucket(x*1.5*dt);
    vehicle.moveDiggerBoom(-y*1.15*dt);
  },34,"rear");
  // Small overlay joystick: horizontal controls the main boom extension; vertical controls the dipper extension.
  // It sits over the centre of the large right joystick, leaving the large joystick usable around its edge.
  attachJoystick("diggerExtensionStick",(x,y,dt)=>{
    vehicle.extendDiggerBoom(x*.8*dt);
    vehicle.extendDiggerArm(-y*.8*dt);
  },18,"rear");
  // The small central joystick is dual-purpose: Shift selects driving or rototilt.
  const centerModeButton=document.querySelector("#centerModeButton");
  function refreshCenterMode(){
    const driving=vehicle.state.centerMode==="drive";
    centerModeButton.textContent=driving?"VAIHDA ROTOTILTTIIN":"VAIHDA AJOON";
    centerModeButton.setAttribute("aria-label",driving?"Vaihda keskimmäinen joystick rototiltin ohjaukseen":"Vaihda keskimmäinen joystick ajamiseen");
  }
  attachJoystick("diggerRototiltStick",(x,y,dt)=>{
    if(selectedStation==="front"){
      // One small front-centre joystick combines cab slew (horizontal) and bucket tilt (vertical).
      vehicle.rotateCab(x*1.9*dt);
      vehicle.tiltLoaderBucket(y*1.25*dt);
    } else if(vehicle.state.centerMode==="drive"){
      // Retract the rear stabilizers as soon as the operator actually commands motion.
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

  // The compact blade-height slider is separate from the joysticks and does
  // not capture or change any other operator input.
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

  const couplingButton=document.querySelector("#couplingButton");
  let selectedStation="rear";
  function refreshDriveState(){
    couplingButton.textContent=vehicle.state.connected?"IRROTA":"YHDISTÄ";
    couplingButton.setAttribute("aria-label",vehicle.state.connected?"Irrota etu- ja takamoduuli":"Yhdistä etu- ja takamoduuli");
  }
  couplingButton.addEventListener("click",()=>{
    const wasConnected=vehicle.state.connected;
    const result=vehicle.toggleDisconnect();
    if(!wasConnected&&!result&&vehicle.state.lastCouplingResult==="too-far"){
      // Reuse the existing coupling button for feedback; no extra control is added.
      couplingButton.textContent="ALLE 1 M";
      couplingButton.setAttribute("aria-label","Liitoskohdat ovat yli metrin päässä toisistaan");
      return;
    }
    vehicle.setDriveTarget(vehicle.state.connected?"combination":selectedStation);
    refreshDriveState();
  });
  refreshDriveState();

  // Front operator station: dedicated drive, telescopic boom and bucket joysticks.
  attachJoystick("frontDriveStick",(x,y,dt)=>{
    if(Math.abs(x)>.08||Math.abs(y)>.08){
      vehicle.setFrontSupports(false);
      // A connected combination must retract its rear stabilizers before driving off.
      if(vehicle.state.connected)vehicle.setRearSupports(false);
    }
    vehicle.driveControl(-y,x,dt);
  },34,false);
  attachJoystick("frontWorkStick",(x,y,dt)=>{
    vehicle.moveLoader(-y*1.0*dt);
    vehicle.extendLoader(x*1.15*dt);
  },30,"front");
  // Operator-station selector: the vehicle remains one connected combination vehicle.
  // This first step only selects which station's controls are shown; it does not
  // change drivetrain, articulation, module connection, or vehicle physics.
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
  // Manual soil dump: the tilt-based dump exists (bucketDumpAngle > .34/.30),
  // but in practice a manual bucket turn does not reach it, so the load
  // stays stuck in the bucket. This button dumps the selected station's
  // load through the same depositSoil path regardless of tilt angle.
  // Tilt dumping is kept as is.
  // HUOM: tämän lohkon on oltava ENNEN selectStation("rear")-kutsua —
  // selectStation kutsuu refreshDumpButton():ia, ja jos dumpSoilButton
  // on vielä TDZ:ssa, lataus kaatuu ("Cannot access ... before
  // initialization") eikä 3D käynnisty lainkaan.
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


  // Automatic work cycle: all motion is issued through the same vehicle methods
  // used by the manual joysticks. Switching to manual freezes the current pose.
  let autoMode=false,autoState="idle",autoTarget=null,autoDrop=null,autoElapsed=0;
  let autoGesture=null;
  let autoStatus=document.querySelector("#autoStatus");
  const autoButton=document.querySelector("#autoModeButton");
  const autoReticle=document.querySelector("#autoReticle");
  const autoDebug=document.querySelector("#autoDebug");
  const autoDebugEnabled=new URLSearchParams(window.location.search).get("pickDebug")==="1";
  function debugPick(message){
    if(!autoDebugEnabled)return;
    autoDebug.hidden=false;
    autoDebug.textContent=message;
  }

  function refreshAutoUI(){
    autoButton.textContent=autoMode?"AUTOMAATTI":"MANUAALI";
    autoButton.setAttribute("aria-pressed",String(autoMode));
    const selecting=autoMode&&(autoState==="idle"||autoState==="drop");
    autoReticle.setAttribute("aria-hidden",String(!selecting));
    autoStatus.textContent=autoMode?({
      idle:"Valitse työpiste",
      travel:"Ajetaan työpisteelle",
      work:"Työskentely",
      drop:"Kuorma valmis · valitse purkupaikka",
      carry:"Siirretään kuormaa",
      unload:"Puretaan kuormaa"
    }[autoState]||"Automaattiohjaus"): "Manuaaliohjaus";
  }
  function stopAutoToManual(){
    autoMode=false;
    autoState="idle";
    autoTarget=null;autoDrop=null;autoElapsed=0;
    refreshAutoUI();
  }
  autoButton.addEventListener("click",()=>{
    if(autoMode){stopAutoToManual();return;}
    autoMode=true;autoState="idle";autoTarget=null;autoDrop=null;autoElapsed=0;
    refreshAutoUI();
    // Fullscreen is requested from this explicit user gesture. Mobile browsers
    // may still require an installed PWA to hide their browser chrome.
    if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
      document.documentElement.requestFullscreen().catch(()=>{});
    }
  });
  function updateAutoReticle(event){
    if(!autoMode||(autoState!=="idle"&&autoState!=="drop"))return;
    autoReticle.style.left=event.clientX+"px";
    autoReticle.style.top=event.clientY+"px";
    // Let Babylon receive pointer movement so camera drag remains available.
    // A movement beyond the tap threshold turns this gesture into camera control.
    if(autoGesture&&event.pointerId===autoGesture.id){
      const dx=event.clientX-autoGesture.x,dy=event.clientY-autoGesture.y;
      const tapSlop=autoGesture.pointerType==="touch"?20:9;
      if(Math.hypot(dx,dy)>tapSlop)autoGesture.moved=true;
    }
  }
  document.addEventListener("pointermove",updateAutoReticle,{capture:true,passive:true});
  document.addEventListener("pointerup",event=>{
    const gesture=autoGesture;
    if(!gesture||event.pointerId!==gesture.id)return;
    autoGesture=null;
    // A short tap selects; a drag belongs exclusively to the camera.
    if(autoDebugEnabled)debugPick("VAPAUTUS\n"+event.pointerType+" moved="+gesture.moved+" point="+event.clientX.toFixed(1)+","+event.clientY.toFixed(1)+"\nstate="+autoState);
    if(!gesture.moved&&autoMode&&(autoState==="idle"||autoState==="drop")){
      // The gesture was accepted only after pointerdown began on the canvas.
      // Do not re-check event.target: pointer capture may retarget pointerup.
      autoPick(event);
    }
  },{capture:true});
  document.addEventListener("pointercancel",event=>{
    if(event.pointerId===autoGesture?.id)autoGesture=null;
  },{capture:true});
  // Build the camera ray by inverse-projecting CSS/render screen coordinates.
  // This mirrors Liitutaulu's worldPoint() approach instead of Babylon createPickingRay().
  function autoScreenRay(x,y,width,height){
    const active=scene.activeCamera;
    active.getViewMatrix(true);
    active.getProjectionMatrix(true);
    const identity=Babylon.Matrix.Identity();
    const near=Babylon.Vector3.Unproject(
      new Babylon.Vector3(x,y,0),width,height,identity,
      active.getViewMatrix(),active.getProjectionMatrix()
    );
    const far=Babylon.Vector3.Unproject(
      new Babylon.Vector3(x,y,1),width,height,identity,
      active.getViewMatrix(),active.getProjectionMatrix()
    );
    const direction=far.subtract(near).normalize();
    return {origin:near,direction};
  }
  // Intersect the inverse-projected camera ray with the editable heightfield.
  function intersectTerrainAlongRay(ray){
    const origin=ray.origin;
    const direction=ray.direction.normalize();
    const maxDistance=180;
    const step=.25;
    const signedHeight=(distance)=>{
      const x=origin.x+direction.x*distance;
      const y=origin.y+direction.y*distance;
      const z=origin.z+direction.z*distance;
      if(x< -terrainHalf||x>terrainHalf||z< -terrainHalf||z>terrainHalf)return null;
      return {value:y-terrainHeightAt(x,z),x,y,z};
    };
    let previousDistance=0;
    let previous=signedHeight(0);
    for(let distance=step;distance<=maxDistance;distance+=step){
      const current=signedHeight(distance);
      if(!current){
        previousDistance=distance;
        previous=null;
        continue;
      }
      if(previous&&previous.value>=0&&current.value<=0){
        // Refine the first above-to-below crossing to sub-centimetre precision.
        let low=previousDistance,high=distance;
        for(let i=0;i<18;i++){
          const middle=(low+high)*.5;
          const sample=signedHeight(middle);
          if(!sample)break;
          if(sample.value>0)low=middle;
          else high=middle;
        }
        const hit=signedHeight((low+high)*.5);
        if(hit)return new Babylon.Vector3(hit.x,terrainHeightAt(hit.x,hit.z),hit.z);
      }
      previousDistance=distance;
      previous=current;
    }
    return null;
  }
  // The screen-to-ground target is mirrored along the vehicle's
  // longitudinal axis for either working end. Reflect only the work target;
  // the user-selected dump point remains the exact picked world position.
  function autoMirrorWorkPoint(point){
    vehicle.root.computeWorldMatrix(true);
    const world=vehicle.root.getWorldMatrix();
    const inverse=world.clone();
    inverse.invert();
    const local=Babylon.Vector3.TransformCoordinates(point,inverse);
    // Reflect around the selected module pivot, not the articulation center.
    // The front/rear module origins sit at +/-2.65 on the root-local Z axis.
    const moduleZ=selectedStation==="front"?2.65:-2.65;
    local.z=2*moduleZ-local.z;
    return Babylon.Vector3.TransformCoordinates(local,world);
  }
  function autoPick(event){
    if(!autoMode||(autoState!=="idle"&&autoState!=="drop"))return;
    // pointerdown already confirmed that this gesture began on the canvas.
    const rect=canvas.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)return;
    updateAutoReticle(event);
    const localX=event.clientX-rect.left;
    const localY=event.clientY-rect.top;
    const engine=scene.getEngine();
    const scaleX=engine.getRenderWidth()/Math.max(1,rect.width);
    const scaleY=engine.getRenderHeight()/Math.max(1,rect.height);
    // Babylon's ray builder works in render-pixel coordinates. Keep CSS pixels
    // as a fallback for engines whose active render size equals the CSS size.
    const candidates=[
      [localX*scaleX,localY*scaleY,engine.getRenderWidth(),engine.getRenderHeight()],
      [localX,localY,rect.width,rect.height]
    ];
    let point=null;
    const rayReports=[];
    ground.computeWorldMatrix(true);
    for(const [index,[x,y,width,height]] of candidates.entries()){
      const ray=autoScreenRay(x,y,width,height);
      const origin=ray.origin,direction=ray.direction;
      // Keep native mesh picking as a diagnostic comparison only.
      const meshHit=scene.pick(x,y,mesh=>mesh===ground,false,scene.activeCamera);
      point=intersectTerrainAlongRay(ray);
      rayReports.push("ray"+index+" px="+x.toFixed(1)+","+y.toFixed(1)
        +" viewport="+width.toFixed(1)+"x"+height.toFixed(1)
        +" dir="+direction.x.toFixed(3)+","+direction.y.toFixed(3)+","+direction.z.toFixed(3)
        +" origin="+origin.x.toFixed(2)+","+origin.y.toFixed(2)+","+origin.z.toFixed(2)
        +" mesh="+Boolean(meshHit?.hit)
        +(meshHit?.pickedPoint?" @"+meshHit.pickedPoint.x.toFixed(2)+","+meshHit.pickedPoint.y.toFixed(2)+","+meshHit.pickedPoint.z.toFixed(2):"")
        +" heightfield="+Boolean(point));
      if(point)break;
    }
    // Fallback: use the platform's known datum plane (y=0) to get X/Z,
    // then sample the editable terrain for the actual target height.
    if(!point){
      for(const [index,[x,y,width,height]] of candidates.entries()){
        const ray=autoScreenRay(x,y,width,height);
        const dy=ray.direction.y;
        if(Math.abs(dy)<1e-6)continue;
        const distance=-ray.origin.y/dy;
        if(distance<0)continue;
        const hitX=ray.origin.x+ray.direction.x*distance;
        const hitZ=ray.origin.z+ray.direction.z*distance;
        if(hitX< -terrainHalf||hitX>terrainHalf||hitZ< -terrainHalf||hitZ>terrainHalf)continue;
        point=new Babylon.Vector3(hitX,terrainHeightAt(hitX,hitZ),hitZ);
        rayReports.push("datum"+index+" t="+distance.toFixed(2)+" xz="+hitX.toFixed(2)+","+hitZ.toFixed(2));
        break;
      }
    }
    if(!point){
      autoStatus.textContent="Maastokohtaa ei löytynyt · kokeile lähempää maaston keskustaa";
      debugPick("KOHDISTUS EPÄONNISTUI\\n"+rayReports.join("\\n")
        +"\\nrender="+engine.getRenderWidth()+"x"+engine.getRenderHeight()
        +" rect="+rect.width.toFixed(1)+"x"+rect.height.toFixed(1)
        +" scale="+scaleX.toFixed(3)+","+scaleY.toFixed(3)
        +" camera="+scene.activeCamera.position.x.toFixed(2)+","+scene.activeCamera.position.y.toFixed(2)+","+scene.activeCamera.position.z.toFixed(2));
      return;
    }
    debugPick("MAASTO-OSUMA\n"+rayReports.join("\n")
      +"\npoint="+point.x.toFixed(2)+","+point.y.toFixed(2)+","+point.z.toFixed(2)
      +"\nstate="+autoState);
    if(autoState==="idle"){
      autoTarget=autoMirrorWorkPoint(point);autoDrop=null;autoElapsed=0;autoState="travel";
      autoStatus.textContent="Työpiste valittu · siirrytään kohteeseen";
    }else{
      autoDrop=autoMirrorWorkPoint(point);autoElapsed=0;autoState="carry";
      autoStatus.textContent="Purkualue valittu · siirretään kuormaa";
    }
    refreshAutoUI();
  }
  document.addEventListener("pointerdown",event=>{
    if(!autoMode||(autoState!=="idle"&&autoState!=="drop"))return;
    const rect=canvas.getBoundingClientRect();
    const inside=event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
    const target=event.target?.id||event.target?.tagName||"unknown";
    debugPick("PAINALLUS\n"+event.pointerType+" id="+event.pointerId+" target="+target+" canvas="+inside+"\nclient="+event.clientX.toFixed(1)+","+event.clientY.toFixed(1));
  },{capture:true});
  document.addEventListener("pointerdown",event=>{
    if(!autoMode||(autoState!=="idle"&&autoState!=="drop"))return;
    // Use canvas geometry rather than event.target: transparent overlays and
    // pointer retargeting can make a real canvas touch appear to target a child.
    if(event.target?.closest?.("button,a,input,select,textarea,[role=button],.joystick,.control-pad"))return;
    const rect=canvas.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)return;
    autoGesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,pointerType:event.pointerType};
    updateAutoReticle(event);
    // Do not cancel or stop this event: Babylon camera controls need it.
  },{capture:true});
  ground.isPickable=true;
  const autoForward=new Babylon.Vector3(0,0,1);
  function autoDriveToward(point,dt){
    const base=vehicle.state.connected?vehicle.root:vehicle[selectedStation];
    base.computeWorldMatrix(true);
    const pos=base.getAbsolutePosition();
    const dx=point.x-pos.x,dz=point.z-pos.z;
    const distance=Math.hypot(dx,dz);
    const stopDistance=selectedStation==="front"?3.6:5.0;
    if(distance<=stopDistance)return true;
    const desired=Math.atan2(dx,dz);
    const current=base.rotation.y;
    const delta=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
    vehicle.setDriveTarget(vehicle.state.connected?"combination":selectedStation);
    if(selectedStation==="rear")vehicle.setRearSupports(false);else vehicle.setFrontSupports(false);
    // Automatic steering must never enter the manual crab-walk branch
    // (driveControl switches to crab mode above |steering| > .82).
    const steering=Math.max(-.78,Math.min(.78,delta*1.5));
    // Reduce forward speed while the vehicle is substantially misaligned.
    const alignment=Math.max(.18,Math.cos(Math.min(Math.PI,Math.abs(delta))));
    const throttle=Math.min(1,Math.max(.22,distance*.18))*alignment;
    vehicle.driveControl(throttle,steering,dt);
    return false;
  }
  function autoHasLoad(){
    const info=vehicle.getWorkToolInfo(selectedStation);
    if(info.tool==="frontBucket"||info.tool==="rearBucket")
      return soilLoads[selectedStation]>=soilCapacities[selectedStation]*.94;
    return gravel.some(s=>s.carried&&s.carrierStation===selectedStation);
  }
  let autoTerrainContact=false;
  function autoBucketTip(station){
    const tool=vehicle.getWorkToolNode(station);
    if(!tool)return null;
    tool.computeWorldMatrix(true);
    const forward=tool.getDirection(gravelForward).normalize();
    const down=tool.getDirection(gravelDown).normalize();
    return tool.getAbsolutePosition().add(forward.scale(.58)).add(down.scale(.34));
  }
  function autoApplyTerrainLimited(station,actions,maxDepth){
    const before=autoBucketTip(station);
    for(const action of actions)action.apply();
    const after=autoBucketTip(station);
    if(!before||!after)return true;
    const surface=terrainHeightAt(after.x,after.z);
    const penetration=surface-after.y;
    if(penetration<=maxDepth+.015){
      autoTerrainContact=penetration>.025;
      return true;
    }
    // Reject the complete joint update when the bucket would pass its
    // geometric penetration limit. Then move the same actuators in reverse
    // to lift the tool clear; no teleportation or direct pose assignment.
    for(let i=actions.length-1;i>=0;i--)actions[i].undo();
    for(const action of actions)if(action.lift)action.lift();
    autoTerrainContact=true;
    autoStatus.textContent="Maastokosketus · kauhaa nostetaan";
    return false;
  }
  function autoWorkStep(dt){
    const info=vehicle.getWorkToolInfo(selectedStation);
    if(info.switching)return;
    if(info.tool==="none"){stopAutoToManual();autoStatus.textContent="Valitulla moduulilla ei ole työkalua";return;}
    if(selectedStation==="rear"){
      if(!vehicle.state.rearSupports)vehicle.setRearSupports(true);
      const phase=autoElapsed%4.8;
      const lowering=phase<2.4;
      const turn=(lowering?1:-1)*.12*dt;
      const boom=(lowering?-.24:.20)*dt;
      const arm=(lowering?.30:-.24)*dt;
      const bucket=info.tool==="rearBucket"?(lowering?.34:-.30)*dt:0;
      const actions=[
        {apply:()=>vehicle.rotateDigger(turn),undo:()=>vehicle.rotateDigger(-turn)},
        {apply:()=>vehicle.moveDiggerBoom(boom),undo:()=>vehicle.moveDiggerBoom(-boom),lift:()=>vehicle.moveDiggerBoom(Math.abs(boom)*1.5)},
        {apply:()=>vehicle.moveDiggerArm(arm),undo:()=>vehicle.moveDiggerArm(-arm),lift:()=>vehicle.moveDiggerArm(-Math.sign(arm)*Math.abs(arm)*1.5)},
        ...(info.tool==="rearBucket"?[{apply:()=>vehicle.moveDiggerBucket(bucket),undo:()=>vehicle.moveDiggerBucket(-bucket),lift:()=>vehicle.moveDiggerBucket(-Math.sign(bucket)*Math.abs(bucket)*1.5)}]:[])
      ];
      if(info.tool==="rearBucket"){
        autoApplyTerrainLimited("rear",actions,.68);
      }else{
        for(const action of actions)action.apply();
        if(info.tool==="grapple")vehicle.setWorkToolAdjustment("rear",lowering?.08:.72);
        else if(info.tool==="forks")vehicle.setWorkToolAdjustment("rear",.5);
      }
    }else{
      if(!vehicle.state.frontSupports)vehicle.setFrontSupports(true);
      const phase=autoElapsed%3.8;
      const lowering=phase<1.9;
      const turn=(lowering?1:-1)*.16*dt;
      const loader=(lowering?-.28:.22)*dt;
      const extension=(lowering?.20:-.16)*dt;
      const bucket=info.tool==="frontBucket"?(lowering?.32:-.26)*dt:0;
      const actions=[
        {apply:()=>vehicle.rotateCab(turn),undo:()=>vehicle.rotateCab(-turn)},
        {apply:()=>vehicle.moveLoader(loader),undo:()=>vehicle.moveLoader(-loader),lift:()=>vehicle.moveLoader(Math.abs(loader)*1.5)},
        {apply:()=>vehicle.extendLoader(extension),undo:()=>vehicle.extendLoader(-extension),lift:()=>vehicle.extendLoader(-Math.sign(extension)*Math.abs(extension)*1.5)},
        ...(info.tool==="frontBucket"?[{apply:()=>vehicle.tiltLoaderBucket(bucket),undo:()=>vehicle.tiltLoaderBucket(-bucket),lift:()=>vehicle.tiltLoaderBucket(-Math.sign(bucket)*Math.abs(bucket)*1.5)}]:[])
      ];
      if(info.tool==="frontBucket"){
        autoApplyTerrainLimited("front",actions,.88);
      }else{
        for(const action of actions)action.apply();
        if(info.tool==="grapple")vehicle.setWorkToolAdjustment("front",lowering?.08:.72);
        else if(info.tool==="forks")vehicle.setWorkToolAdjustment("front",.5);
      }
    }
  }
  function autoUnload(dt){
    const info=vehicle.getWorkToolInfo(selectedStation);
    if(info.tool==="frontBucket")vehicle.tiltLoaderBucket(.72*dt);
    else if(info.tool==="rearBucket")vehicle.moveDiggerBucket(.72*dt);
    else if(info.tool==="grapple")vehicle.setWorkToolAdjustment(selectedStation,.95);
    if(info.tool==="forks"){
      const tool=vehicle.getWorkToolNode(selectedStation);
      if(!tool)return false;
      for(const stone of gravel){
        if(stone.carried&&stone.carrierStation===selectedStation)releaseGravelStone(stone,tool);
      }
    }
    return !autoHasLoad();
  }
  scene.onBeforeRenderObservable.add(()=>{
    if(!autoMode||!(scene.getEngine().getDeltaTime()>0))return;
    const dt=Math.min(.04,scene.getEngine().getDeltaTime()/1000);
    if(autoState==="travel"&&autoTarget&&autoDriveToward(autoTarget,dt)){
      autoElapsed=0;autoState="work";refreshAutoUI();
    }else if(autoState==="work"){
      autoElapsed+=dt;
      autoWorkStep(dt);
      if(autoHasLoad()){
        autoState="drop";autoElapsed=0;refreshAutoUI();
      }else if(autoElapsed>18){
        // No material was captured: stop rather than falsely reporting a full load.
        stopAutoToManual();
        autoStatus.textContent="Kuormaa ei saatu · jatka manuaalisesti";
      }
    }else if(autoState==="carry"&&autoDrop&&autoDriveToward(autoDrop,dt)){
      autoElapsed=0;autoState="unload";refreshAutoUI();
    }else if(autoState==="unload"){
      autoElapsed+=dt;
      if(autoUnload(dt)||autoElapsed>3.5){
        autoTarget=null;autoDrop=null;autoElapsed=0;autoState="idle";refreshAutoUI();
      }
    }
  });
  refreshAutoUI();

  attachAstralBrowserLifecycle(core);
  core.start();
} catch(error) {
  console.error("8×8 sandbox startup failed:",error);
  errorBox.textContent="Ajoneuvon 3D-lataus epäonnistui: "+(error?.message||String(error));
}
window.addEventListener("pagehide",()=>core?.dispose(),{once:true});
