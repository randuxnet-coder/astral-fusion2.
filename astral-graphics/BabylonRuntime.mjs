/**
 * Astral's single Babylon.js import boundary.
 * Keep package-specific imports here; adapters consume this namespace via
 * EngineFactory instead of importing Babylon classes independently.
 */
import { Engine } from "@babylonjs/core/Engines/engine.js";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine.js";
import { Scene } from "@babylonjs/core/scene.js";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Vector3, Quaternion, Matrix } from "@babylonjs/core/Maths/math.vector.js";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
import { PointLight } from "@babylonjs/core/Lights/pointLight.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import { VertexBuffer } from "@babylonjs/core/Meshes/buffer.js";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents.js";
// Ray: pelkkä import rekisteröi poiminnan (RegisterRay) — ilman sitä
// Scene.pick on scene.pure.js:n tyhjä tynkä (palauttaa tyhjän
// PickingInfon, ei heitä) ja scene.createPickingRay heittää "Ray needs
// to be imported before...". Siksi kojun valinta ei toiminut lainkaan
// selaimessa, vaikka Noden pick-testi meni läpi (se importoi ray.js:n
// erikseen, mikä peitti vian). Sama virheluokka kuin VertexBuffer.
import { Ray } from "@babylonjs/core/Culling/ray.js";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";

export const Babylon = Object.freeze({
  Engine,
  WebGPUEngine,
  Scene,
  ArcRotateCamera,
  FreeCamera,
  Vector3,
  Quaternion,
  Matrix,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  Mesh,
  TransformNode,
  VertexData,
  VertexBuffer,
  PointerEventTypes,
  Ray,
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  Texture,
  DynamicTexture,
  ShadowGenerator,
});
