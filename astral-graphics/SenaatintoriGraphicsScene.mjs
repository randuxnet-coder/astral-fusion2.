/**
 * Senaatintorin päivänvalonäkymä: vaalea taivas ja aurinko Kitin
 * Space-mallin arvoista (taivas 0xb4bcc3, hemisfääri 0xd6dde4/0x5c5a52
 * 1,05, aurinko 0xe8e2d4 1,15 paikasta Space (-60, 70, 40) ->
 * Astral (-60, 70, -40)). Aiempi yövalaistus ("moonlight" /
 * "night-ambient") oli ChatGPT:n grafiikkatesti, ei Kitin malli.
 */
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
    "senatintori-day-ambient",
    new Babylon.Vector3(0,1,0),
    scene,
  );
  ambient.intensity=1.05;
  ambient.diffuseColor=new Babylon.Color3(0.84,0.87,0.89);
  ambient.groundColor=new Babylon.Color3(0.36,0.35,0.32);

  const key=new Babylon.DirectionalLight(
    "senatintori-sunlight",
    new Babylon.Vector3(0.6,-0.7,0.4),
    scene,
  );
  key.position=new Babylon.Vector3(-60,70,-40);
  key.intensity=1.15;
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
