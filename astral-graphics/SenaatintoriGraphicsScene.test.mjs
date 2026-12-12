import assert from "node:assert/strict";
import test from "node:test";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";

// Päivänvalo Kitin Space-mallin arvoista (Mika 2026-12-12: ChatGPT:n yökuva
// oli vain grafiikkatesti). Kevyt fake-Babylon: valojen nimet, suunnat ja
// voimakkuudet ovat se, mitä testi lukitsee — ei oikeaa renderöintiä.
class FakeVector3 {
  constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
}
class FakeColor3 {
  constructor(r, g, b) { this.r = r; this.g = g; this.b = b; }
}
class FakeScene {
  constructor(engine) { this.engine = engine; }
  dispose() {}
}
FakeScene.FOGMODE_LINEAR = 3;
class FakeCamera {
  constructor(name, alpha, beta, radius, target, scene) {
    this.name = name; this.alpha = alpha; this.beta = beta;
    this.radius = radius; this.target = target; this.scene = scene;
  }
  attachControl() {}
  detachControl() {}
}
class FakeLight {
  constructor(name, vector, scene) {
    this.name = name; this.vector = vector; this.scene = scene;
  }
}

function fakeBabylon() {
  return {
    Scene: FakeScene,
    ArcRotateCamera: FakeCamera,
    Vector3: FakeVector3,
    Color3: FakeColor3,
    HemisphericLight: FakeLight,
    DirectionalLight: FakeLight,
  };
}

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 0.005, `${label}: ${actual} !== ${expected}`);
}

test("the Senaatintori scene uses daylight: pale sky ambient and a sun key light", () => {
  const Babylon = fakeBabylon();
  const scene = new FakeScene({});
  const runtime = createSenaatintoriGraphicsScene(Babylon, {}, {}, scene);

  assert.equal(runtime.key.name, "senatintori-sunlight");
  assert.equal(runtime.key.shadowEnabled, true);
  close(runtime.key.intensity, 0.92, "sun intensity");
  close(runtime.key.vector.x, 0.6, "sun direction x");
  close(runtime.key.vector.y, -0.7, "sun direction y");
  close(runtime.key.vector.z, 0.4, "sun direction z");
  close(runtime.key.position.x, -60, "sun position x");
  close(runtime.key.position.y, 70, "sun position y");
  close(runtime.key.position.z, -40, "sun position z");
  assert.ok(!/night|moon/i.test(runtime.key.name), "no night light names remain");
  runtime.dispose();
});

test("the ambient light is a bright day hemisphere, not a dark night one", () => {
  const created = [];
  class RecordingLight extends FakeLight {
    constructor(name, vector, scene) {
      super(name, vector, scene);
      created.push(this);
    }
  }
  const Babylon = { ...fakeBabylon(), HemisphericLight: RecordingLight, DirectionalLight: RecordingLight };
  const scene = new FakeScene({});
  const runtime = createSenaatintoriGraphicsScene(Babylon, {}, {}, scene);

  const ambient = created.find(light => light.name.includes("ambient"));
  assert.ok(ambient, "an ambient light is created");
  assert.equal(ambient.name, "senatintori-day-ambient");
  close(ambient.intensity, 0.82, "ambient intensity");
  close(ambient.diffuseColor.r, 0.84, "ambient sky red");
  close(ambient.diffuseColor.g, 0.87, "ambient sky green");
  close(ambient.diffuseColor.b, 0.89, "ambient sky blue");
  close(ambient.groundColor.r, 0.18, "ambient ground red");
  close(ambient.groundColor.g, 0.18, "ambient ground green");
  close(ambient.groundColor.b, 0.17, "ambient ground blue");
  assert.ok(!/night|moon/i.test(ambient.name), "no night light names remain");
  assert.equal(runtime.key, created.find(light => light.name === "senatintori-sunlight"));
  assert.equal(runtime.camera.lowerRadiusLimit, 60);
  assert.equal(runtime.camera.upperRadiusLimit, 170);
  assert.equal(scene.collisionsEnabled, true, "the scene collision system remains available to characters");
  assert.equal(runtime.camera.checkCollisions, false, "the inspection camera must pass through building shells");
  assert.equal(runtime.camera.collisionRadius, undefined, "the inspection camera has no collision radius");
  runtime.dispose();
});

test("the default camera frames the park and cannot tilt below the ground", () => {
  const Babylon = fakeBabylon();
  const scene = new FakeScene({});
  const runtime = createSenaatintoriGraphicsScene(Babylon, {}, {}, scene);

  // Oletuskohde torin eteläpuolella, jotta Esplanadin puisto on
  // ensimmäisessä kuvassa (korjauskierros 2, F2).
  assert.equal(runtime.camera.target.x, 0);
  assert.equal(runtime.camera.target.y, 6);
  assert.equal(runtime.camera.target.z, 10);
  assert.equal(runtime.camera.radius, 165);
  // Beta-raja pitää kameran maan yläpuolella (korjauskierros 2, F4):
  // ilman sitä kallistus vei valkoiseen tyhjyyteen.
  assert.equal(runtime.camera.upperBetaLimit, 1.45);
  assert.equal(runtime.camera.lowerBetaLimit, 0.05);
  runtime.dispose();
});

test("fog fades the empty ground beyond the built city into the sky colour", () => {
  const Babylon = fakeBabylon();
  const scene = new FakeScene({});
  const runtime = createSenaatintoriGraphicsScene(Babylon, {}, {}, scene);

  assert.equal(scene.fogMode, 3, "linear fog");
  assert.equal(scene.fogStart, 200);
  assert.equal(scene.fogEnd, 480);
  close(scene.fogColor.r, 0.706, "fog red matches the sky");
  close(scene.fogColor.g, 0.737, "fog green matches the sky");
  close(scene.fogColor.b, 0.765, "fog blue matches the sky");
  runtime.dispose();
});
