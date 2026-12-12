/**
 * Senaatintorin päivänvalonäkymä: vaalea taivas ja aurinko Kitin
 * Space-mallin arvoista (taivas 0xb4bcc3, hemisfääri 0xd6dde4/0x5c5a52,
 * aurinko 0xe8e2d4 paikasta Space (-60, 70, 40) ->
 * Astral (-60, 70, -40)). Aiempi yövalaistus ("moonlight" /
 * "night-ambient") oli ChatGPT:n grafiikkatesti, ei Kitin malli.
 *
 * v3 (2026-12-12, pilvitesti 14:08–14:14 EET): maa näytti yhä hyvin
 * tummalta, vaikka valo oli jo päivä ja preview oli rakennettu
 * headista. Babylonin vaste on Three.js:ää latteampi, joten
 * voimakkuudet nostettu (hemi 1,05->1,25, aurinko 1,15->1,35);
 * Space-mallin väriarvot (diffuse/ground/position) ennallaan.
 * Sumu (taivaan värissä, 200–480 m) häivyttää rakennetun alueen
 * ulkopuolisen tyhjän maapohjan reunan, ja zoomaus rajattu 220->170 m,
 * jotta tyhjä levy ei paljastu.
 *
 * v4 (korjauskierros 2, 2026-12-12): hemi 1,25->1,50 ja maan osille
 * emissiivinen pohja (SenaatintoriGroundLight.mjs), koska maa näytti
 * yhä tummalta. Oletuskamera siirretty niin, että Esplanadin puisto
 * on ensimmäisessä kuvassa (kohde (0,6,10), säde 165). Kameran
 * pystykallistus rajattu (beta 0,05..1,45), jotta se ei mene maan
 * alle valkoiseen tyhjyyteen.
 */
export function createSenaatintoriGraphicsScene(Babylon,engine,canvas,sharedScene=null){
  const ownsScene=!sharedScene;
  const scene=sharedScene||new Babylon.Scene(engine);
  const camera=new Babylon.ArcRotateCamera(
    "senatintori-overview-camera",
    -Math.PI/2.8,
    Math.PI/3.15,
    165,
    new Babylon.Vector3(0,6,10),
    scene,
  );
  camera.upperBetaLimit=1.45;
  camera.lowerBetaLimit=0.05;
  camera.lowerRadiusLimit=60;
  camera.upperRadiusLimit=170;
  camera.wheelDeltaPercentage=0.01;
  camera.panningSensibility=58;
  // The inspection camera is intentionally free: building collision
  // meshes remain available to character movement, but never constrain
  // the user's camera when inspecting facades or interiors.
  scene.collisionsEnabled=true;
  camera.checkCollisions=false;
  camera.attachControl(canvas,true);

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
    scene,
    camera,
    key,
    dispose(){
      camera.detachControl?.();
      if(ownsScene)scene.dispose();
    },
  };
}
