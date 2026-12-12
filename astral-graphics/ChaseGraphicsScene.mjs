/**
 * First shared-engine scene for Astral Chase.
 * This is a renderer proof, not the dragon or a production game scene.
 */
export function createChaseGraphicsScene(Babylon, engine, canvas, sharedScene = null) {
  const ownsScene = !sharedScene;
  const scene = sharedScene || new Babylon.Scene(engine);
  scene.clearColor = new Babylon.Color4(0.035, 0.055, 0.09, 1);

  const camera = new Babylon.ArcRotateCamera(
    "astral-chase-camera",
    -Math.PI / 2.4,
    Math.PI / 3.1,
    13,
    new Babylon.Vector3(0, 1.1, 0),
    scene,
  );
  camera.lowerRadiusLimit = 5;
  camera.upperRadiusLimit = 28;
  camera.wheelDeltaPercentage = 0.012;
  camera.panningSensibility = 65;
  camera.attachControl(canvas, true);

  const ambient = new Babylon.HemisphericLight(
    "astral-ambient",
    new Babylon.Vector3(0, 1, 0),
    scene,
  );
  ambient.intensity = 0.72;
  ambient.groundColor = new Babylon.Color3(0.12, 0.16, 0.22);

  const key = new Babylon.DirectionalLight(
    "astral-key",
    new Babylon.Vector3(-0.55, -1, 0.35),
    scene,
  );
  key.position = new Babylon.Vector3(7, 10, -5);
  key.intensity = 1.25;

  const ground = Babylon.MeshBuilder.CreateGround(
    "astral-texture-test-ground",
    { width: 18, height: 18, subdivisions: 2 },
    scene,
  );
  const groundMaterial = new Babylon.StandardMaterial("astral-grid-material", scene);
  const texture = new Babylon.DynamicTexture(
    "astral-local-procedural-texture",
    { width: 512, height: 512 },
    scene,
    false,
  );
  const ctx = texture.getContext();
  ctx.fillStyle = "#263b4d";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#7193a5";
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  ctx.strokeStyle = "#d5a85c";
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 488, 488);
  texture.update(false);
  groundMaterial.diffuseTexture = texture;
  groundMaterial.specularColor = new Babylon.Color3(0.08, 0.08, 0.08);
  ground.material = groundMaterial;

  const testMesh = Babylon.MeshBuilder.CreateSphere(
    "astral-lit-mesh-test",
    { diameter: 2.6, segments: 24 },
    scene,
  );
  testMesh.position = new Babylon.Vector3(0, 1.55, 0);
  const meshMaterial = new Babylon.StandardMaterial("astral-lit-material", scene);
  meshMaterial.diffuseColor = new Babylon.Color3(0.22, 0.62, 0.82);
  meshMaterial.specularColor = new Babylon.Color3(0.75, 0.82, 0.9);
  meshMaterial.specularPower = 48;
  testMesh.material = meshMaterial;

  const marker = Babylon.MeshBuilder.CreateTorus(
    "astral-orbit-marker",
    { diameter: 4.2, thickness: 0.08, tessellation: 64 },
    scene,
  );
  marker.position.y = 1.55;
  marker.rotation.x = Math.PI / 2.7;
  const markerMaterial = new Babylon.StandardMaterial("astral-marker-material", scene);
  markerMaterial.diffuseColor = new Babylon.Color3(0.9, 0.58, 0.2);
  markerMaterial.emissiveColor = new Babylon.Color3(0.12, 0.045, 0.005);
  marker.material = markerMaterial;

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime(), 50) / 1000;
    testMesh.rotation.y += dt * 0.32;
    marker.rotation.z += dt * 0.12;
  });

  return {
    scene,
    camera,
    dispose() {
      camera.detachControl?.();
      if (ownsScene) scene.dispose();
    },
  };
}
