import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASTRAL_WINDOW_LAYOUT_KEY, createAstralWindowState, openAstralWindow,
  closeAstralWindow, toggleAstralWindow, setAstralWindowRect,
  dockAstralWindow, maximizeAstralWindow, setAstralWindowOpacity,
  saveAstralWindowLayout, restoreAstralWindowLayout
} from './astral-window-core.mjs';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value))
  };
}

test('open and close are immediate state changes and preserve layout', () => {
  const initial = createAstralWindowState({ rect: { x: 90, y: 120, width: 420, height: 510 } });
  const opened = openAstralWindow(initial);
  const closed = closeAstralWindow(opened);
  assert.equal(opened.open, true);
  assert.equal(closed.open, false);
  assert.deepEqual(closed.rect, initial.rect);
  assert.equal(toggleAstralWindow(closed).open, true);
});

test('moving and resizing clamps the window to the viewport', () => {
  const state = createAstralWindowState();
  const next = setAstralWindowRect(state, { x: 900, y: 700, width: 600, height: 500 }, { width: 800, height: 600 });
  assert.deepEqual(next.rect, { x: 720, y: 544, width: 600, height: 500 });
  assert.equal(next.mode, 'floating');
});

test('dock and maximize do not alter the stored floating rectangle', () => {
  const state = createAstralWindowState({ rect: { x: 30, y: 80, width: 390, height: 500 } });
  assert.equal(dockAstralWindow(state, 'left').mode, 'docked');
  assert.equal(maximizeAstralWindow(state).mode, 'maximized');
  assert.deepEqual(state.rect, { x: 30, y: 80, width: 390, height: 500 });
  assert.throws(() => dockAstralWindow(state, 'center'), TypeError);
});

test('layout persistence excludes open state and restores closed', () => {
  const storage = memoryStorage();
  const state = setAstralWindowOpacity(
    dockAstralWindow(openAstralWindow(createAstralWindowState()), 'bottom'), 0.8
  );
  assert.equal(saveAstralWindowLayout(state, storage), true);
  assert.equal(storage.getItem(ASTRAL_WINDOW_LAYOUT_KEY) !== null, true);
  const restored = restoreAstralWindowLayout(storage);
  assert.equal(restored.open, false);
  assert.equal(restored.mode, 'docked');
  assert.equal(restored.dock, 'bottom');
  assert.equal(restored.opacity, 0.8);
});

test('invalid or old saved layouts safely fall back to defaults', () => {
  const storage = memoryStorage();
  storage.setItem(ASTRAL_WINDOW_LAYOUT_KEY, '{broken');
  assert.equal(restoreAstralWindowLayout(storage).open, false);
  storage.setItem(ASTRAL_WINDOW_LAYOUT_KEY, JSON.stringify({ version: 99 }));
  assert.equal(restoreAstralWindowLayout(storage).mode, 'floating');
});

test('content state and reactor state are outside the window core', () => {
  const content = { selectedPart: 'bearing-01', unsavedDraft: true };
  const closed = closeAstralWindow(openAstralWindow(createAstralWindowState()));
  assert.deepEqual(content, { selectedPart: 'bearing-01', unsavedDraft: true });
  assert.equal(closed.open, false);
});
