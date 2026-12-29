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

  // One continuous vertical control for the rear scissor platform.
  const liftControl=document.querySelector("#liftControl");
  let liftValue=0;
  const applyLift=()=>{
    const next=Number(liftControl.value);
    vehicle.lift(next-liftValue);
    liftValue=next;
    liftControl.setAttribute("aria-valuetext",Math.round(next*10)/10+" metri");
  };
  liftControl.addEventListener("input",applyLift);
  for(const eventName of ["pointerdown","pointermove","pointerup","touchstart","touchmove","wheel"]){
    liftControl.addEventListener(eventName,event=>event.stopPropagation(),{passive:false});
  }

  // Two touch joysticks for the rear excavator. First input deploys rear stabilizers.
  function attachJoystick(id, onMove, knobTravel=34, deploySupports=true) {
    const pad=document.querySelector("#"+id);
    const knob=pad.querySelector(".joystick-knob");
    let activePointer=null, previous={x:0,y:0};
    const update=(event)=>{
      const rect=pad.getBoundingClientRect();
      const radius=Math.min(rect.width,rect.height)*.34;
      const x=Math.max(-1,Math.min(1,(event.clientX-(rect.left+rect.width/2))/radius));
      const y=Math.max(-1,Math.min(1,(event.clientY-(rect.top+rect.height/2))/radius));
      knob.style.transform="translate("+((x*knobTravel))+"px,"+((y*knobTravel))+"px)";
      const dx=x-previous.x, dy=y-previous.y;
      if(dx||dy)onMove(dx,dy);
      previous={x,y};
    };
    pad.addEventListener("pointerdown",event=>{
      event.preventDefault();event.stopPropagation();
      if(activePointer!==null)return;
      activePointer=event.pointerId;pad.setPointerCapture(activePointer);
      if(deploySupports)vehicle.setRearSupports(true);
      previous={x:0,y:0};update(event);
    });
    pad.addEventListener("pointermove",event=>{
      event.stopPropagation();if(event.pointerId===activePointer)update(event);
    });
    const release=event=>{
      event.stopPropagation();
      if(event.pointerId!==activePointer)return;
      activePointer=null;previous={x:0,y:0};knob.style.transform="translate(0,0)";
    };
    pad.addEventListener("pointerup",release);
    pad.addEventListener("pointercancel",release);
    pad.addEventListener("lostpointercapture",release);
  }
  // Three independent rear excavator controls: two full-size joysticks and a smaller central rototilt joystick.
  attachJoystick("diggerLeftStick",(dx,dy)=>{
    vehicle.rotateDigger(dx*1.5);
    vehicle.moveDiggerArm(-dy*1.25);
  });
  attachJoystick("diggerRightStick",(dx,dy)=>{
    vehicle.moveDiggerBucket(dx*1.5);
    vehicle.moveDiggerBoom(-dy*1.15);
  });
  // The small central joystick is dual-purpose: Shift selects driving or rototilt.
  const centerModeButton=document.querySelector("#centerModeButton");
  function refreshCenterMode(){
    const driving=vehicle.state.centerMode==="drive";
    centerModeButton.textContent=driving?"VAIHDA ROTOTILTTIIN":"VAIHDA AJOON";
    centerModeButton.setAttribute("aria-label",driving?"Vaihda keskimmäinen joystick rototiltin ohjaukseen":"Vaihda keskimmäinen joystick ajamiseen");
  }
  attachJoystick("diggerRototiltStick",(dx,dy)=>{
    if(vehicle.state.centerMode==="drive"){
      vehicle.driveControl(-dy*5,dx*5);
    } else {
      vehicle.rotateDiggerRototilt(dx*1.5);
      vehicle.tiltDiggerRototilt(dy*1.2);
    }
  },22,false);
  centerModeButton.addEventListener("click",()=>{
    vehicle.setCenterMode(vehicle.state.centerMode==="drive"?"rototilt":"drive");
    refreshCenterMode();
  });
  refreshCenterMode();

  const couplingButton=document.querySelector("#couplingButton");
  const driveStateLabel=document.querySelector("#driveStateLabel");
  function refreshDriveState(){
    const connected=vehicle.state.connected;
    couplingButton.textContent=connected?"IRROTA MODUULIT":"KYKE MODUULIT";
    driveStateLabel.textContent=connected?"AJO: KOKO YHDISTELMÄ":"AJO: IRROTETTU TAKAOSA";
  }
  couplingButton.addEventListener("click",()=>{
    vehicle.toggleDisconnect();
    refreshDriveState();
  });
  refreshDriveState();

  // Operator-station selector: the vehicle remains one connected combination vehicle.
  // This first step only selects which station's controls are shown; it does not
  // change drivetrain, articulation, module connection, or vehicle physics.
  const stationButtons=[...document.querySelectorAll("[data-station]")];
  const rearControls=document.querySelector("#rearControls");
  const stationNotice=document.querySelector("#stationNotice");
  function selectStation(station){
    const rearSelected=station==="rear";
    for(const button of stationButtons){
      button.setAttribute("aria-pressed",String(button.dataset.station===station));
    }
    rearControls.hidden=!rearSelected;
    stationNotice.hidden=rearSelected;
    centerModeButton.hidden=!rearSelected;
    if(!rearSelected){vehicle.setCenterMode("drive");refreshCenterMode();}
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
