import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const game = await readFile(new URL("../../board-source/board/pupupeli/game.js", import.meta.url), "utf8");
const html = await readFile(new URL("../../board-source/board/pupupeli/index.html", import.meta.url), "utf8");
test("saved native dragon mesh becomes the initial character", () => {
  assert.match(game, /let selectedCharacter=dragonCharacter\?\.ok&&\(reactorRendererConnected\?!!dragonSharedMesh:dragonRenderParts\.length>0\)\?'dragon':'fox'/);
  assert.match(game, /if\(actorWorld\)actorWorld\.selected=selectedCharacter/);
  assert.match(game, /b\.dataset\.character===selectedCharacter/);
});
test("dragon receives movement and camera controls but not rabbit burrows or carrots", () => {
  assert.match(game, /const valid=\['rabbit','fox','snake','dragon'\]\.includes\(character\)/);
  assert.match(game, /jump:valid&&character!=='snake'&&character!=='dragon'/);
  assert.match(game, /burrows:character==='rabbit',carrots:character==='rabbit'/);
});
test("dragon mesh renderer is used and the picker is enabled until runtime checks model availability", () => {
  assert.match(html, /data-character="dragon" aria-pressed="false">Lohikäärme/);
  assert.match(game, /dragonButton\.disabled=!available/);
  assert.match(game, /selectedCharacter==='dragon'\)\{for\(const q of dragonRenderParts/);\n  assert.match(game, /createDragonSharedFrame\(dragonSharedMesh,dragonRoot/);
});
