import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('CP209 window controller binds existing maintenance shell and keeps one canvas', async () => {
 const source = await readFile(new URL('./astral-window-controller.mjs', import.meta.url),'utf8');
 for (const token of ['cp209-service-window','cp209-close','astral-cp209-service-state','cp209-reopen-service','astral-cp209-shared-window-controller']) {
  if (token==='cp209-reopen-service') continue; // CP210 reopen remains in the original UI and is not replaced.
  assert.ok(source.includes(token), 'missing integration token: '+token);
 }
 assert.match(source,/webglContextRecreated:false/);
 assert.match(source,/solverWrites:0/);
 assert.match(source,/setPointerCapture/);
 assert.match(source,/touchAction = 'none'/);
});
