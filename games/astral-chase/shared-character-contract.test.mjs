import test from "node:test";
import assert from "node:assert/strict";
import { SHARED_CHARACTER_SCHEMA, SHARED_CHARACTER_COORDINATES, validateSharedCharacterPacket } from "./shared-character-contract.mjs";

const packet = () => ({
  schema: SHARED_CHARACTER_SCHEMA,
  characterId: "astral-dragon",
  modelId: "astral-dragon-d01",
  version: 1,
  coordinateSystem: SHARED_CHARACTER_COORDINATES,
  rig: { joints: [{
    id: "root", parent: null, bindPosition: [0,0,0], bindRotation: [0,0,0,1],
    bindScale: [1,1,1], inverseBindMatrix: [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
  }] },
  materials: [{ id: "skin", baseColor: [0.2,0.7,0.5,1], roughness: 0.8, metallic: 0,
    textures: [{ slot: "baseColor", assetId: "texture:dragon-skin-v1", uvSet: 0 }] }],
  meshParts: [{ id: "body", materialId: "skin",
    vertices: [[0,0,0],[1,0,0],[0,1,0]], triangles: [[0,1,2]],
    normals: [[0,0,1],[0,0,1],[0,0,1]], uvs: [[0,0],[1,0],[0,1]],
    skinWeights: Array.from({length:3},()=>[{jointId:"root",weight:1}]) }],
  animationBindings: [{ clipId: "walk", channel: "rotation", jointId: "root" }],
  source: { project: "liitutaulu", modelId: "astral-dragon-d01", version: 1, checksum: "sha256:example" }
});

test("shared character contract accepts complete bind-pose, mesh, skin and material data", () => {
  const result = validateSharedCharacterPacket(packet());
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  assert.equal(result.meshParts, 1);
  assert.equal(result.joints, 1);
  assert.equal(result.vertices, 3);
});

test("shared character contract rejects non-normalized skin weights", () => {
  const value = packet();
  value.meshParts[0].skinWeights[1] = [{jointId:"root",weight:0.6}];
  const result = validateSharedCharacterPacket(value);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("weight-sum")));
});

test("shared character contract rejects missing joints and cyclic hierarchy", () => {
  const value = packet();
  value.rig.joints = [
    {id:"root",parent:"neck",bindPosition:[0,0,0],bindRotation:[0,0,0,1],bindScale:[1,1,1],inverseBindMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
    {id:"neck",parent:"root",bindPosition:[0,0,0],bindRotation:[0,0,0,1],bindScale:[1,1,1],inverseBindMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
  ];
  const result = validateSharedCharacterPacket(value);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("cycle")));
});

test("shared character contract rejects triangles and texture references outside the model", () => {
  const value = packet();
  value.meshParts[0].triangles = [[0,1,9]];
  value.materials[0].textures[0].assetId = "";
  const result = validateSharedCharacterPacket(value);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("triangles")));
  assert.ok(result.errors.some(error => error.includes("texture-reference")));
});
