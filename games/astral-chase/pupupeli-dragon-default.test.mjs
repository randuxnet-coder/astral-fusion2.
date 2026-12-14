import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { validateDragonCharacterPacket, toDragonMeshParts } from "./dragon-character-package.mjs";
import { buildDragonMeshData } from "./dragon-mesh-renderer.mjs";
import { buildDragonSharedMesh } from "./dragon-renderer-bridge.mjs";
import { animateDragonSharedMesh } from "./dragon-animation-runtime.mjs";
const game = await readFile(new URL("../../board-source/board/pupupeli/game.js", import.meta.url), "utf8");
const html = await readFile(new URL("../../board-source/board/pupupeli/index.html", import.meta.url), "utf8");
const encodedDefaultDragon = await readFile(new URL("./dragon-default-packet.gz.b64", import.meta.url), "utf8");
const defaultDragonPacket = JSON.parse(gunzipSync(Buffer.from(encodedDefaultDragon.trim(), "base64")).toString("utf8"));
test("built-in native Liitutaulu dragon has full mesh and articulated rig", () => {
  const validation = validateDragonCharacterPacket(defaultDragonPacket);
  assert.equal(validation.ok, true, validation.errors.join(", "));
  assert.equal(validation.parts, 71);
  assert.equal(validation.joints, 32);
  assert.equal(defaultDragonPacket.owners.length, 68);
  const converted = toDragonMeshParts(defaultDragonPacket);
  assert.equal(converted.ok, true, converted.errors?.join(", "));
  assert.equal(converted.parts.length, 71);
  const shared = buildDragonSharedMesh(converted, { buildDragonMeshData });
  assert.equal(shared.ok, true, shared.errors?.join(", "));
  assert.equal(shared.meshParts.length, 71);
  assert.ok(shared.vertexCount >= 16000);
});
test("built-in 71-part dragon deforms through its 32-joint rig", () => {
  const converted = toDragonMeshParts(defaultDragonPacket);
  const shared = buildDragonSharedMesh(converted, { buildDragonMeshData });
  const animated = animateDragonSharedMesh(shared, converted, "dragon-move", 15);
  assert.equal(animated.meshParts.length, 71);
  assert.equal(animated.animation.jointCount, 32);
  assert.equal(Object.keys(animated.pose.joints).length, 32);
  assert.equal(animated.vertexCount, shared.vertexCount);
  const before = shared.meshParts.flatMap(part => part.vertices.flat());
  const after = animated.meshParts.flatMap(part => part.vertices.flat());
  assert.equal(after.length, before.length);
  assert.ok(after.some((value, index) => Math.abs(value - before[index]) > 1e-6));
  assert.deepEqual(animated.meshParts.map(part => part.triangles), shared.meshParts.map(part => part.triangles));
  assert.ok(converted.parts.some(part => Array.isArray(part.wingAttachments) && part.wingAttachments.length));
  assert.ok(converted.parts.some(part => part.tailSeam));
});
test("built-in dragon is loaded when no saved native dragon exists", () => {
  assert.match(game, /loadBuiltInDragonPacket/);
  assert.match(game, /dragon-default-packet\.gz\.b64/);
  assert.match(game, /const packet=saved\.ok\?saved\.packet:await loadBuiltInDragonPacket\(\)/);
  assert.match(game, /new DecompressionStream\('gzip'\)/);
});
test("saved or built-in native dragon becomes the initial character", () => {
  assert.ok(game.includes("let selectedCharacter=wizardBuilt.ok&&actorParts.wizard.length?'wizard':dragonCharacter?.ok&&dragonRenderParts.length>0?'dragon':'fox'"));
  assert.match(game, /if\(actorWorld\)actorWorld\.selected=selectedCharacter/);
  assert.match(game, /b\.dataset\.character===selectedCharacter/);
});
test("dragon receives movement and camera controls but not rabbit burrows or carrots", () => {
  assert.match(game, /const valid=\['rabbit','fox','snake','dragon','wizard'\]\.includes\(character\)/);
  assert.match(game, /jump:valid&&character!=='snake'&&character!=='dragon'&&character!=='wizard'/);
  assert.match(game, /burrows:character==='rabbit',carrots:character==='rabbit'/);
});
test("dragon mesh renderer is used and the picker is enabled until runtime checks model availability", () => {
  assert.match(html, /data-character="dragon" aria-pressed="false">Lohikäärme/);
  assert.match(game, /dragonButton\.disabled=!available/);
  assert.match(game, /selectedCharacter==='dragon'\)\{for\(const q of dragonRenderParts/);
  assert.match(game, /animateDragonSharedMesh\(dragonSharedMesh,dragonCharacter,dragonClip,dragonTick\)/);
  assert.match(game, /createDragonSharedFrame\(animatedDragonMesh,dragonRoot,dragonTick,dragonClip\)/);
});

test("game starts on its own visible WebGL canvas without a hidden Reaktor iframe", () => {
  assert.ok(game.includes("const reactorFrame=null;reactorRendererConnected=false;const gl=canvas.getContext('webgl'"));
  assert.ok(!html.includes('astral-reactor-renderer'));
  assert.ok(!html.includes('<iframe'));
  assert.ok(html.includes('<canvas id="pupu-world"'));
});

test("dragon first-person camera clears the head and looks well ahead", () => {
  assert.match(game, /eye=\[x\+forward\[0\]\*2\.35,ground\+y\+1\.92,z\+forward\[1\]\*2\.35\]/);
  assert.match(game, /center:\[x\+forward\[0\]\*10\.5,ground\+y\+1\.62,z\+forward\[1\]\*10\.5\]/);
});
test("dragon flight can be toggled by a real mobile click and keyboard space", () => {
  assert.match(game, /function toggleDragonFlight\(\)/);
  assert.match(game, /jumpButton\?\.addEventListener\('click'/);
  assert.match(game, /if\(caps\.flight\)toggleDragonFlight\(\)/);
  assert.match(game, /const target=2\.8;state\.y=Math\.min\(target,Math\.max\(0,state\.y\)\+5\.2\*t\)/);
});
