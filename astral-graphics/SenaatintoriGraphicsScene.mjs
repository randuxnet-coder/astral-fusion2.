/**
 * Senaatintorin päivänvalonäkymä ja rajoittamaton vapaa tarkastelukamera.
 *
 * Kamera on itsenäinen UniversalCamera: kartan geometria ei pysäytä sitä,
 * eikä kameralla ole karttaan sidottuja sijainti- tai zoomausrajoja.
 */
export function createSenaatintoriGraphicsScene(Babylon,engine,canvas,sharedScene=null,nearPlane=0.001){
  const ownsScene=!sharedScene;
  const scene=sharedScene||new Babylon.Scene(engine);
  const target=new Babylon.Vector3(0,6,10);
  const alpha=-Math.PI/2.8;
  const beta=Math.PI/3.15;
  const radius=165;
  const initialPosition=new Babylon.Vector3(
    target.x+radius*Math.cos(alpha)*Math.sin(beta),
    target.y+radius*Math.cos(beta),
    target.z+radius*Math.sin(alpha)*Math.sin(beta),
  );
  const initialPositionValues=Object.freeze({x:initialPosition.x,y:initialPosition.y,z:initialPosition.z});
  const camera=new Babylon.UniversalCamera("senatintori-free-camera",initialPosition,scene);
  camera.setTarget(target);
  camera.checkCollisions=false;
  camera.applyGravity=false;
  camera.speed=5;
  camera.inertia=0.72;
  camera.minZ=Number.isFinite(nearPlane)&&nearPlane>0?nearPlane:0.001;
  camera.maxZ=0; // Babylonin ääretön far plane: ei keinotekoista näkyvyys-/etäisyysrajaa.
  camera.wheelPrecision=1;
  camera.inputs?.removeByType?.("FreeCameraMouseInput");
  camera.inputs?.removeByType?.("FreeCameraTouchInput");
  camera.keysUpward=[81];   // Q
  camera.keysDownward=[69]; // E
  camera.attachControl(canvas,true);
  scene.collisionsEnabled=true;

  const pointers=new Map();
  const previousTouchAction=canvas.style?.touchAction;
  if(canvas.style)canvas.style.touchAction="none";
  const point=e=>({x:e.clientX,y:e.clientY});
  const midpoint=items=>({x:(items[0].x+items[1].x)/2,y:(items[0].y+items[1].y)/2});
  const span=items=>Math.hypot(items[0].x-items[1].x,items[0].y-items[1].y);
  const forward=()=>camera.getDirection(new Babylon.Vector3(0,0,1));
  const right=()=>camera.getDirection(new Babylon.Vector3(1,0,0));
  const up=()=>camera.getDirection(new Babylon.Vector3(0,1,0));
  const move=(direction,amount)=>camera.position.addInPlace(direction.scale(amount));
  const pan=(dx,dy)=>{move(right(),-dx*0.15);move(up(),dy*0.15);};
  const onPointerDown=e=>{
    if(e.pointerType==="touch"||(e.pointerType==="mouse"&&e.button===2))e.preventDefault();
    pointers.set(e.pointerId,{...point(e),button:e.button||0});
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove=e=>{
    if(!pointers.has(e.pointerId))return;
    const before=[...pointers.values()];
    pointers.set(e.pointerId,{...point(e),button:e.button||before.find(p=>p.button===2)?.button||0});
    const after=[...pointers.values()];
    if(after.length===1){
      const old=before[0],now=after[0],dx=now.x-old.x,dy=now.y-old.y;
      if(old.button===2)pan(dx,dy);
      else{camera.rotation.y+=dx*0.003;camera.rotation.x+=dy*0.003;}
    }else if(after.length>=2){
      const oldMid=midpoint(before.slice(0,2)),newMid=midpoint(after.slice(0,2));
      pan(newMid.x-oldMid.x,newMid.y-oldMid.y);
      const oldSpan=span(before.slice(0,2)),newSpan=span(after.slice(0,2));
      if(oldSpan>0&&newSpan>0)move(forward(),Math.log(newSpan/oldSpan)*24);
    }
    e.preventDefault();
  };
  const onPointerUp=e=>{pointers.delete(e.pointerId);};
  const onWheel=e=>{move(forward(),-e.deltaY*0.12);e.preventDefault();};
  const onContextMenu=e=>e.preventDefault();
  canvas.addEventListener("pointerdown",onPointerDown);
  canvas.addEventListener("pointermove",onPointerMove);
  canvas.addEventListener("pointerup",onPointerUp);
  canvas.addEventListener("pointercancel",onPointerUp);
  canvas.addEventListener("wheel",onWheel,{passive:false});
  canvas.addEventListener("contextmenu",onContextMenu);

  const resetCamera=()=>{
    camera.position.copyFrom(new Babylon.Vector3(initialPositionValues.x,initialPositionValues.y,initialPositionValues.z));
    camera.setTarget(target);
    camera.rotation.z=0;
  };
  const getViewTarget=(distance=100)=>{
    const direction=forward();
    return camera.position.add(direction.scale(distance));
  };

  scene.fogMode=Babylon.Scene.FOGMODE_LINEAR;
  scene.fogStart=200;
  scene.fogEnd=480;
  scene.fogColor=new Babylon.Color3(0.706,0.737,0.765);

  const ambient=new Babylon.HemisphericLight(
    "senatintori-day-ambient",
    new Babylon.Vector3(0,1,0),
    scene,
  );
  ambient.intensity=0.82;
  ambient.diffuseColor=new Babylon.Color3(0.84,0.87,0.89);
  ambient.groundColor=new Babylon.Color3(0.18,0.18,0.17);

  const key=new Babylon.DirectionalLight(
    "senatintori-sunlight",
    new Babylon.Vector3(0.6,-0.7,0.4),
    scene,
  );
  key.position=new Babylon.Vector3(-60,70,-40);
  key.intensity=0.92;
  key.shadowEnabled=true;

  return {
    scene,camera,key,resetCamera,getViewTarget,
    dispose(){
      canvas.removeEventListener("pointerdown",onPointerDown);
      canvas.removeEventListener("pointermove",onPointerMove);
      canvas.removeEventListener("pointerup",onPointerUp);
      canvas.removeEventListener("pointercancel",onPointerUp);
      canvas.removeEventListener("wheel",onWheel);
      canvas.removeEventListener("contextmenu",onContextMenu);
      if(canvas.style)canvas.style.touchAction=previousTouchAction||"";
      camera.detachControl?.();
      if(ownsScene)scene.dispose();
    },
  };
}
