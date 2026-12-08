import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("dragon animation is evaluated and uploaded in the standalone WebGL path", async () => {
  const source = await readFile(new URL("../../board-source/board/pupupeli/game.js", import.meta.url), "utf8");
  assert.match(source, /if\(selectedCharacter==='dragon'&&dragonSharedMesh&&dragonAnimationRuntime&&now-lastDragonFrameAt>=1000\/30\)/);
  assert.match(source, /else if\(gl&&dragonRenderParts\.length===animatedDragonMesh\.meshParts\.length\)/);
  assert.match(source, /gl\.bufferData\(gl\.ARRAY_BUFFER,packed,gl\.DYNAMIC_DRAW\)/);
  assert.doesNotMatch(source, /Lentoanimaatio viimeistellään erillisessä vaiheessa/);
});
