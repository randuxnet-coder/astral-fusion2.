import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCaveEncounter,
  chooseRabbitEscapeStep,
  getSnakeDefenseStep
} from './cave-defense-ai.mjs';

test('snake stays calm outside narrow tunnels and never pursues', () => {
  const result = evaluateCaveEncounter({
    rabbit: { x: 0, z: 0 }, snake: { x: 0.4, z: 0 }, inNarrowTunnel: false
  });
  assert.equal(result.action, 'none');
  assert.equal(result.pursue, false);
  assert.equal(result.attack, false);
});

test('snake warns before defending at close range', () => {
  const warning = evaluateCaveEncounter({
    rabbit: { x: 0, z: 0 }, snake: { x: 1.3, z: 0 }, inNarrowTunnel: true
  });
  const defense = evaluateCaveEncounter({
    rabbit: { x: 0, z: 0 }, snake: { x: 0.6, z: 0 }, inNarrowTunnel: true
  });
  assert.equal(warning.action, 'warning-pose');
  assert.equal(defense.action, 'defensive-sidestep');
  assert.equal(defense.pursue, false);
  assert.equal(defense.attack, false);
});

test('rabbit escape selection preserves a reachable exit and clearance', () => {
  const result = chooseRabbitEscapeStep({
    rabbit: { x: 0, z: 0 },
    snake: { x: 0.3, z: 0 },
    reachableExitCount: 1,
    candidates: [
      { x: 0.4, z: 0, clear: true, reachableExitCount: 1, exitProgress: 1 },
      { x: -1.2, z: 0, clear: true, reachableExitCount: 1, exitProgress: 0.5 },
      { x: -2, z: 0, clear: false, reachableExitCount: 1, exitProgress: 1 }
    ]
  });
  assert.equal(result.ok, true);
  assert.equal(result.step.x, -1.2);
  assert.equal(chooseRabbitEscapeStep({
    rabbit: { x: 0, z: 0 }, snake: { x: 0, z: 0 }, reachableExitCount: 0, candidates: []
  }).ok, false);
});

test('snake defense is a bounded sidestep and can be suppressed by exit safety', () => {
  const snake = { x: 0, z: 0 }, rabbit = { x: 0.4, z: 0 };
  const moved = getSnakeDefenseStep({
    snake, rabbit, exitDirection: { x: 1, z: 0 }, proposedStepIsSafe: true
  });
  assert.equal(moved.moved, true);
  assert.ok(Math.hypot(moved.x - snake.x, moved.z - snake.z) <= 0.59);
  const held = getSnakeDefenseStep({
    snake, rabbit, exitDirection: { x: 1, z: 0 }, proposedStepIsSafe: false
  });
  assert.deepEqual(held, { x: 0, z: 0, moved: false });
});
