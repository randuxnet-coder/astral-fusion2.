import assert from "node:assert/strict";
import test from "node:test";
import { createDragonPerformanceGovernor } from "./DragonPerformanceGovernor.mjs";

function mockEngine() {
  return {
    scales: [], resizes: 0,
    setHardwareScalingLevel(value) { this.scales.push(value); },
    resize() { this.resizes += 1; },
  };
}

function window(governor, fps, seconds = 1) {
  const count = Math.round(seconds * 10);
  for (let i = 0; i < count; i++) governor.observe(fps, seconds / count);
}

test("starts at the requested mobile quality and only downgrades after sustained low FPS", () => {
  const engine = mockEngine();
  const changes = [];
  const governor = createDragonPerformanceGovernor({
    engine, initialQuality: "high", sampleWindowSeconds: 1,
    onQualityChange: (next, previous, fps) => changes.push({ next: next.tier, previous: previous.tier, fps }),
  });
  assert.equal(governor.profile.tier, "high");
  assert.equal(engine.scales[0], 1);
  window(governor, 20);
  assert.equal(governor.profile.tier, "high");
  window(governor, 20);
  assert.equal(governor.profile.tier, "medium");
  window(governor, 20);
  window(governor, 20);
  assert.equal(governor.profile.tier, "low");
  assert.deepEqual(changes.map(change => [change.previous, change.next]), [["high", "medium"], ["medium", "low"]]);
  assert.ok(engine.resizes >= 2);
});

test("upgrades cautiously only after eight sustained high-FPS windows", () => {
  const governor = createDragonPerformanceGovernor({
    engine: mockEngine(), initialQuality: "low", sampleWindowSeconds: 1,
  });
  for (let i = 0; i < 7; i++) window(governor, 60);
  assert.equal(governor.profile.tier, "low");
  window(governor, 60);
  assert.equal(governor.profile.tier, "medium");
  for (let i = 0; i < 8; i++) window(governor, 60);
  assert.equal(governor.profile.tier, "high");
});

test("ignores invalid samples and stops observing after disposal", () => {
  const governor = createDragonPerformanceGovernor({ engine: mockEngine(), initialQuality: "medium" });
  assert.equal(governor.observe(NaN, 0.1), false);
  assert.equal(governor.observe(30, 0), false);
  governor.dispose();
  assert.equal(governor.observe(10, 0.1), false);
  assert.equal(governor.diagnostics().disposed, true);
});
