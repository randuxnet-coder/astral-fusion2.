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
  close(runtime.key.intensity, 1.15, "sun intensity");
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
  close(ambient.intensity, 1.05, "ambient intensity");
  close(ambient.diffuseColor.r, 0.84, "ambient sky red");
  close(ambient.diffuseColor.g, 0.87, "ambient sky green");
  close(ambient.diffuseColor.b, 0.89, "ambient sky blue");
  close(ambient.groundColor.r, 0.36, "ambient ground red");
  close(ambient.groundColor.g, 0.35, "ambient ground green");
  close(ambient.groundColor.b, 0.32, "ambient ground blue");
  assert.ok(!/night|moon/i.test(ambient.name), "no night light names remain");
  assert.equal(runtime.key, created.find(light => light.name === "senatintori-sunlight"));
  assert.equal(runtime.camera.lowerRadiusLimit, 60);
  assert.equal(runtime.camera.upperRadiusLimit, 220);
  runtime.dispose();
});
