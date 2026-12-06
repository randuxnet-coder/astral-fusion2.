import test from 'node:test';
import assert from 'node:assert/strict';
import { clampSharedWindowRect, ASTRAL_SHARED_WINDOW_UI_VERSION } from './shared-window-s2.mjs';

test('S2 UI helper clamps a floating window to the available viewport', () => {
  assert.deepEqual(clampSharedWindowRect({x:900,y:700,width:600,height:500},{width:800,height:600}),
    {x:720,y:544,width:600,height:500});
});
test('S2 UI helper enforces minimum dimensions and non-negative position', () => {
  assert.deepEqual(clampSharedWindowRect({x:-10,y:-20,width:100,height:100},{width:360,height:520}),
    {x:0,y:0,width:280,height:220});
});
test('S2 exposes a versioned UI integration entry point', () => {
  assert.equal(ASTRAL_SHARED_WINDOW_UI_VERSION, 'S2.2');
});
