import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";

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

  const ground=Babylon.MeshBuilder.CreateGround(
    "vehicle-only-flat-ground",{width:100,height:100,subdivisions:2},scene
  );
  const groundMaterial=new Babylon.StandardMaterial("sandbox-ground-material",scene);
  groundMaterial.diffuseColor=new Babylon.Color3(.34,.38,.36);
  groundMaterial.specularColor=new Babylon.Color3(.04,.04,.04);
  ground.material=groundMaterial;
  ground.isPickable=false;

  // Only the 8×8 vehicle is created; all external worksite props are disabled.
  const vehicle=createVehicle8x8Test01(Babylon,scene,{
    includeWorksiteProps:false,
    position:{x:0,z:0}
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
    return station;
  }
  for(const button of stationButtons){
    button.addEventListener("click",()=>selectStation(button.dataset.station));
  }
  selectStation("rear");

  attachAstralBrowserLifecycle(core);
  core.start();
} catch(error) {
  console.error("8×8 sandbox startup failed:",error);
  errorBox.textContent="Ajoneuvon 3D-lataus epäonnistui: "+(error?.message||String(error));
}
window.addEventListener("pagehide",()=>core?.dispose(),{once:true});
