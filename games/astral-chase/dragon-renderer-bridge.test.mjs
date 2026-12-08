import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildDragonMeshData } from "./dragon-mesh-renderer.mjs";
import { buildDragonSharedMesh, createDragonSharedFrame } from "./dragon-renderer-bridge.mjs";

const renderer = { buildDragonMeshData };

test("native dragon triangles become an Astral shared WebGL frame", () => {
  const character = { ok: true, parts: [{
    id: "astral-dragon-01:wing-left", color: "#ff8000",
    points: [[0,0,0],[1,0,0],[0,1,0]], faces: [[0,1,2]]
  }] };
  const mesh = buildDragonSharedMesh(character, renderer);
  assert.equal(mesh.ok, true);
  assert.equal(mesh.characterId, "astral-dragon");
  assert.equal(mesh.meshParts.length, 1);
  assert.deepEqual(mesh.meshParts[0].triangles, [[0,1,2]]);
  assert.equal(mesh.meshParts[0].vertices.length, 3);
  assert.deepEqual(mesh.meshParts[0].sourcePointIndices, [0,1,2]);
  assert.equal(mesh.materials[0].baseColor[0], 1);
  assert.equal(mesh.materials[0].baseColor[1], 128 / 255);
  const root = { position: [2,3,4], rotation: [0,0,0,1], scale: [1,1,1] };
  const frame = createDragonSharedFrame(mesh, root, 30, "dragon-move");
  assert.equal(frame.schema, "astral.character.frame.v1");
  assert.equal(frame.characterId, "astral-dragon");
  assert.equal(frame.clipId, "dragon-move");
  assert.deepEqual(frame.root, root);
  assert.equal(frame.meshParts[0].triangles.length, 1);
});

test("dragon shared mesh fails closed for invalid native geometry", () => {
  const character = { ok: true, parts: [{
    id: "broken", color: "#ff8000",
    points: [[0,0,0],[1,0,0],[2,0,0]], faces: [[0,1,2]]
  }] };
  const result = buildDragonSharedMesh(character, renderer);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("mesh-has-no-valid-triangles")));
});

test("Astral Chase renders the animated native dragon through its local WebGL canvas", async () => {
  const game = await readFile(new URL("../../board-source/board/pupupeli/game.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../../board-source/board/pupupeli/index.html", import.meta.url), "utf8");
  assert.ok(game.includes("animateDragonSharedMesh(dragonSharedMesh,dragonCharacter,dragonClip,dragonTick)"));
  assert.ok(game.includes("const gl=canvas.getContext('webgl'"));
  assert.ok(game.includes("if(!reactorRendererConnected){if(selectedCharacter==='dragon')"));
  assert.ok(!game.includes('waitForOriginalRenderer'));
  assert.ok(!html.includes('astral-reactor-renderer'));
  assert.ok(!html.includes('<iframe'));
});
