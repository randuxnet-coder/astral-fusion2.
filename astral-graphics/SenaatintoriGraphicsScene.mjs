export function createSenaatintoriGraphicsScene(Babylon,engine,canvas,sharedScene=null){
  const ownsScene=!sharedScene;
  const scene=sharedScene||new Babylon.Scene(engine);
  const camera=new Babylon.ArcRotateCamera(
    "senatintori-overview-camera",
    -Math.PI/2.8,
    Math.PI/3.15,
    140,
    new Babylon.Vector3(0,9,-18),
    scene,
  );
  camera.lowerRadiusLimit=60;
  camera.upperRadiusLimit=220;
  camera.wheelDeltaPercentage=0.01;
  camera.panningSensibility=58;
  camera.attachControl(canvas,true);

  const ambient=new Babylon.HemisphericLight(
    "senatintori-night-ambient",
    new Babylon.Vector3(0,1,0),
    scene,
  );
  ambient.intensity=0.78;
  ambient.groundColor=new Babylon.Color3(0.12,0.15,0.2);

  const key=new Babylon.DirectionalLight(
    "senatintori-moonlight",
    new Babylon.Vector3(-0.45,-1,0.32),
    scene,
  );
  key.position=new Babylon.Vector3(42,65,-32);
  key.intensity=1.05;
  key.shadowEnabled=true;

  return {
    scene,
    camera,
    key,
    dispose(){
      camera.detachControl?.();
      if(ownsScene)scene.dispose();
    },
  };
}
