import test from "node:test";
import assert from "node:assert/strict";
import {
  createSenatintoriCarState,
  senatintoriCarStep,
  senatintoriCarCollidesAt,
  SENATINTORI_CAR_MAX_SPEED_M_S,
} from "./senatintori-auto01.mjs";

const wall = [{ kind: "building", min: [0.8, 0, -2], max: [1.2, 3, 2] }];

test("auto pysyy paikallaan pysäköitynä", () => {
  const s = createSenatintoriCarState();
  assert.equal(senatintoriCarStep(s, { throttle: 1 }, 0.1).x, 0);
});

test("auto kiihtyy ja pysyy määritellyn nopeusrajan alla", () => {
  let s = { ...createSenatintoriCarState(), mode: "driving" };
  for (let i = 0; i < 80; i++) s = senatintoriCarStep(s, { throttle: 1 }, 0.1);
  assert.ok(s.speed > 0);
  assert.ok(s.speed <= SENATINTORI_CAR_MAX_SPEED_M_S);
});

test("ohjaus muuttaa auton suuntaa liikkeessä", () => {
  let s = { ...createSenatintoriCarState(), mode: "driving", speed: 5 };
  s = senatintoriCarStep(s, { throttle: 1, steer: 1 }, 0.1);
  assert.ok(s.yaw > 0);
  assert.ok(s.x > 0);
});

test("auto ei aja rakennuksen läpi vaan pysähtyy ennen estettä", () => {
  let s = { ...createSenatintoriCarState({ x: -2, z: 0, yaw: Math.PI / 2 }), mode: "driving", speed: 12 };
  for (let i = 0; i < 20; i++) s = senatintoriCarStep(s, { throttle: 1 }, 0.1, { colliders: wall });
  assert.ok(s.x < -0.3);
  assert.equal(s.speed, 0);
});

test("NPC-ihmiset eivät ole auton kiinteitä esteitä", () => {
  const people = [{ kind: "person", min: [-1, 0, -1], max: [1, 2, 1] }];
  assert.equal(senatintoriCarCollidesAt(0, 0, people), false);
});

test("esteen korkeus huomioidaan", () => {
  const overhead = [{ kind: "building", min: [-1, 2, -1], max: [1, 3, 1] }];
  assert.equal(senatintoriCarCollidesAt(0, 0, overhead, 0), false);
});
