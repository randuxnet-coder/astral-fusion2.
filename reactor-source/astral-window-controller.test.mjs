import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('CP209 controller integrates with the existing maintenance shell', async () => {
 const source = await readFile(new URL('./recovered/astral-window-controller.mjs', import.meta.url),'utf8');
 for (const token of ['cp209-service-window','cp209-close','astral-cp209-service-state','setPointerCapture','touchAction = \'none\'','astral-window-dock','astral-window-maximize','dockAstralWindow','maximizeAstralWindow']) {
  assert.ok(source.includes(token), 'missing integration token: '+token);
 }
 assert.match(source,/webglContextRecreated:false/);
 assert.match(source,/solverWrites:0/);
});

test('controller does not create a second WebGL canvas or own service geometry', async () => {
 const source = await readFile(new URL('./recovered/astral-window-controller.mjs', import.meta.url),'utf8');
 assert.equal((source.match(/createElement\(['"]canvas['"]\)/g)||[]).length,0);
 assert.ok(source.includes("document.querySelectorAll('#reactor-3d-canvas-v0130').length"));
 assert.ok(source.includes("window.AstralCP209Maintenance?.getStatus?.()"));
 assert.ok(source.includes("state.mode === 'docked'"));
 assert.ok(source.includes("state.mode === 'maximized'"));
});
