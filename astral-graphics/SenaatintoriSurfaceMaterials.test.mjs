import assert from "node:assert/strict";
import test from "node:test";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { buildAstralPartGeometry } from "./NativeGeometryAdapter.mjs";
import {
  SENATINTORI_FACADE_LAYOUTS,
  getFacadeWindowRects,
  SENATINTORI_EXTRA_SURFACES,
  SENATINTORI_SELECT_TEXTURE,
  isVerticalFacadeNormal,
  createSenaatintoriSurfaceMaterials,
  createSenaatintoriSkyDome,
} from "./SenaatintoriSurfaceMaterials.mjs";

const definitions = [
  { id: "cathedral-granite", pattern: "granite", targets: { ids: [
    "cathedral:body", "cathedral:column:0",
  ] } },
  { id: "facade-main", pattern: "facade", targets: { kinds: ["building", "fill-block"] } },
  { id: "facade-gate", pattern: "facade", targets: { ids: ["city:gate:west:body", "city:gate:east:body"] } },
  { id: "cobble-ground", pattern: "cobble", targets: { ids: ["ground"] } },
  { id: "sign-street", pattern: "text-sign", targets: { kinds: ["sign"] } },
  { id: "sign-bar", pattern: "text-sign", targets: { ids: ["square:bar-sign:0:panel", "square:bar-sign:0:letters"] } },
  { id: "glow-sprite", pattern: "glow", targets: { kinds: ["light-sphere", "tree-glow"] } },
];

test("texture selection prefers exact map-part IDs over broad kinds", () => {
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:gate:west:body", kind: "building",
  }, definitions).id, "facade-gate");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:south:west:body", kind: "building",
  }, definitions).id, "facade-main");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:ground", kind: "ground",
  }, definitions).id, "cobble-ground");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:fill:23:body", kind: "fill-block",
  }, definitions).id, "facade-main");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:fill:23:cornice", kind: "fill-block",
  }, definitions).id.startsWith("renderer-stone-"), true);
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:fill:23:chimney:0", kind: "fill-block", color: "#9a9288",
  }, definitions).id, "renderer-stone-#9a9288");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:south:west:chimney:0", kind: "building", color: "#9a9288",
  }, definitions).id, "renderer-stone-#9a9288");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:south:west:portico", kind: "building", color: "#e8e4da",
  }, definitions).id, "renderer-stone-#e8e4da");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:gate:west:plinth", kind: "building", color: "#e8e4da",
  }, definitions).id, "renderer-stone-#e8e4da");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:city:fill:23:roof", kind: "fill-block",
  }, definitions), null);
});


test("cathedral stone uses white granite while its doors retain wood", () => {
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:cathedral:body", kind: "building",
  }, definitions).id, "cathedral-granite");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:cathedral:column:0", kind: "column",
  }, definitions).id, "cathedral-granite");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:cathedral:door", kind: "door",
  }, definitions), null);

  const fills = [];
  const context = {
    clearRect() {}, fillRect() { fills.push(this.fillStyle); }, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() {}, bezierCurveTo() {}, ellipse() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; }
    getContext() { return context; }
    update() {}
    getSize() { return this.size; }
    dispose() {}
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakeStandardMaterial { constructor(name) { this.name = name; } dispose() {} }
  const Babylon = {
    DynamicTexture: FakeDynamicTexture, StandardMaterial: FakeStandardMaterial, Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = { textures: () => definitions, lights: () => ({ emissive: [] }) };
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const wall = factory.materialFor({ sourceId: "senatintori:cathedral:body", kind: "building", color: "#e8e4da" }, [0, 0, 1]);
  const door = factory.materialFor({ sourceId: "senatintori:cathedral:door", kind: "door", color: "#76513b" }, [0, 0, 1]);
  assert.ok(wall.diffuseTexture instanceof FakeDynamicTexture);
  assert.match(wall.diffuseTexture.name, /cathedral-granite/);
  assert.ok(door.diffuseTexture instanceof FakeDynamicTexture);
  assert.match(door.diffuseTexture.name, /renderer-wood/);
  assert.ok(fills.includes("#f1f0eb"), "granite texture must have a white base");
  factory.dispose();
});

test("bar lettering geometry stays geometry; only the panel receives the text texture", () => {
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:square:bar-sign:0:panel", kind: "bar-sign",
  }, definitions).id, "sign-bar");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:square:bar-sign:0:letters", kind: "bar-sign",
  }, definitions), null);
});

test("street and glow textures resolve by geometry kind", () => {
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:square:sign:3:board", kind: "sign",
  }, definitions).id, "sign-street");
  assert.equal(SENATINTORI_SELECT_TEXTURE({
    sourceId: "senatintori:square:lamp:1:globe", kind: "light-sphere",
  }, definitions).id, "glow-sprite");
});

test("facade window coordinate map matches every generated texture layout", () => {
  for (const [id, layout] of Object.entries(SENATINTORI_FACADE_LAYOUTS)) {
    const rects = getFacadeWindowRects({ sourceId: `senatintori:${id}:body` });
    assert.equal(rects.length, layout.cols * layout.rows, id);
    assert.equal(new Set(rects.map(rect => `${rect.row}:${rect.col}`)).size, rects.length, id);
    for (const rect of rects) {
      assert.ok(rect.x >= 0 && rect.y >= 0, id);
      assert.ok(rect.x + rect.width <= 1, id);
      assert.ok(rect.y + rect.height <= 1, id);
      assert.ok(rect.width > 0 && rect.height > 0, id);
      assert.ok(rect.centerX > rect.x && rect.centerX < rect.x + rect.width, id);
      assert.ok(rect.centerY > rect.y && rect.centerY < rect.y + rect.height, id);
    }
  }
  assert.equal(getFacadeWindowRects({
    sourceId: "senatintori:city:south:west:body",
  }).length, 30);
});

test("known façade layouts preserve source window counts and colours", () => {
  assert.deepEqual(SENATINTORI_FACADE_LAYOUTS["city:south:west"], {
    color: "#e3c184", cols: 10, rows: 3, lit: 0.30,
  });
  assert.equal(SENATINTORI_FACADE_LAYOUTS["city:far-north:east"].cols, 9);
  assert.equal(SENATINTORI_FACADE_LAYOUTS["city:east:north"].color, "#8fa3b0");
});


test("sky-dome metadata creates a real dynamic gradient texture", () => {
  const context = {
    clearRect() {},
    fillRect() {},
    beginPath() {},
    ellipse() {},
    fill() {},
    createLinearGradient() { return { addColorStop() {} }; },
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; this.updated = false; this.disposed = false; }
    getContext() { return context; }
    update(invertY) { this.updated = true; this.invertY = invertY; }
    getSize() { return this.size; }
    dispose() { this.disposed = true; }
  }
  class FakeStandardMaterial {}
  const Babylon = {
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = {
    textures: () => [{
      id: "sky-dome",
      pattern: "sky-gradient",
      colors: { gradient: ["#7893a8", "#a9bdca", "#d9dfe1"] },
    }],
    lights: () => ({ emissive: [] }),
  };
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const texture = factory.createSkyTexture();
  assert.ok(texture instanceof FakeDynamicTexture);
  assert.equal(texture.updated, true);
  assert.equal(texture.hasAlpha, false);
  factory.dispose();
  assert.equal(texture.disposed, true);
});


test("renderer adds asphalt, grass and tram-bed surfaces without changing map metadata", () => {
  assert.equal(SENATINTORI_EXTRA_SURFACES.street.pattern, "asphalt");
  assert.equal(SENATINTORI_EXTRA_SURFACES.park.pattern, "grass");
  assert.equal(SENATINTORI_EXTRA_SURFACES.terrain.pattern, "grass");
  assert.equal(SENATINTORI_EXTRA_SURFACES["tram-bed"].pattern, "concrete");
  assert.equal(SENATINTORI_EXTRA_SURFACES["park-tree"].pattern, "foliage");
  assert.equal(SENATINTORI_EXTRA_SURFACES["tree-trunk"].pattern, "bark");
  assert.equal(SENATINTORI_EXTRA_SURFACES.column.pattern, "stone");
  assert.equal(SENATINTORI_EXTRA_SURFACES["stall-roof"].pattern, "canvas");
  assert.equal(SENATINTORI_EXTRA_SURFACES["mansard-roof"].pattern, "slate");
  assert.equal(SENATINTORI_EXTRA_SURFACES.dome.pattern, "patina");
  assert.equal(SENATINTORI_EXTRA_SURFACES["deck-plank"].pattern, "wood");
  assert.equal(SENATINTORI_EXTRA_SURFACES.crosswalk.pattern, "crosswalk");
});


test("sky dome surrounds the maximum overview camera orbit", () => {
  let sphereOptions = null;
  const mesh = { dispose() { this.disposed = true; } };
  class FakeStandardMaterial { constructor(name) { this.name = name; } dispose() { this.disposed = true; } }
  const texture = { name: "sky-gradient" };
  const Babylon = {
    MeshBuilder: { CreateSphere(_name, options) { sphereOptions = options; return mesh; } },
    StandardMaterial: FakeStandardMaterial,
    Color3: class { constructor(r, g, b) { this.r = r; this.g = g; this.b = b; } },
  };
  const dome = createSenaatintoriSkyDome(Babylon, {}, { createSkyTexture: () => texture });
  assert.equal(sphereOptions.diameter, 3000);
  assert.equal(mesh.infiniteDistance, true);
  assert.equal(mesh.isPickable, false);
  assert.equal(mesh.material.emissiveTexture, texture);
  dome.dispose();
  assert.equal(mesh.disposed, true);
  assert.equal(mesh.material.disposed, true);
});


test("building facade texture selection covers all vertical exterior walls, not only the square-facing wall", () => {
  assert.equal(isVerticalFacadeNormal([1, 0, 0]), true);
  assert.equal(isVerticalFacadeNormal([-1, 0, 0]), true);
  assert.equal(isVerticalFacadeNormal([0, 0, 1]), true);
  assert.equal(isVerticalFacadeNormal([0, 0, -1]), true);
  assert.equal(isVerticalFacadeNormal([0, 1, 0]), false);
  assert.equal(isVerticalFacadeNormal([0, -1, 0]), false);
  assert.equal(isVerticalFacadeNormal([0, 0.5, 0.866]), false);
  assert.equal(isVerticalFacadeNormal(null), false);
});


test("real material factory textures vertical building faces and draws facade window cells into the texture", () => {
  let fillRectCalls = 0;
  const context = {
    clearRect() {}, fillRect() { fillRectCalls += 1; }, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; this.updated = false; this.disposed = false; }
    getContext() { return context; }
    update(invertY) { this.updated = true; this.invertY = invertY; }
    getSize() { return this.size; }
    dispose() { this.disposed = true; }
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakeStandardMaterial {
    constructor(name) { this.name = name; }
    dispose() { this.disposed = true; }
  }
  const Babylon = {
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = { textures: () => definitions, lights: () => ({ emissive: [] }) };
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const part = {
    sourceId: "senatintori:city:south:west:body",
    kind: "building",
    color: "#d8b45c",
  };

  const front = factory.materialFor(part, [0, 0, 1]);
  const side = factory.materialFor(part, [1, 0, 0]);
  const roof = factory.materialFor(part, [0, 1, 0]);

  assert.ok(front.diffuseTexture instanceof FakeDynamicTexture);
  assert.ok(side.diffuseTexture instanceof FakeDynamicTexture);
  assert.equal(front.backFaceCulling, true);
  assert.equal(side.backFaceCulling, true);
  assert.equal(roof.backFaceCulling, true);
  assert.equal(front.twoSidedLighting, false);
  assert.equal(roof.diffuseTexture, undefined);
  assert.equal(front.diffuseTexture.updated, true);
  assert.equal(side.diffuseTexture.updated, true);
  assert.equal(front.diffuseTexture.invertY, true,
    "Canvas top edge must map to facade UV V=1 (world-space top).");
  assert.equal(side.diffuseTexture.invertY, true,
    "Every vertical facade must use the same upright texture orientation.");
  // One background + 140 surface-grain marks + at least frame and glass
  // rectangles for all 10 x 3 windows in this building's facade layout.
  assert.ok(fillRectCalls >= 1 + 140 + (10 * 3 * 2),
    `facade texture did not draw the expected window cells; fillRect calls: ${fillRectCalls}`);
  const diagnostics = factory.diagnostics();
  assert.equal(diagnostics.qualityScale, 0.5);
  assert.equal(diagnostics.materialRequests, 3);
  assert.equal(diagnostics.materialCacheHits, 1);
  assert.equal(diagnostics.materialCacheHitRate, 1 / 3);
  assert.equal(diagnostics.materials, 2);
  assert.equal(diagnostics.textures, 1);
  assert.deepEqual(diagnostics.textureDetails.map(({ width, height, estimatedBytes }) => ({ width, height, estimatedBytes })), [
    { width: 256, height: 128, estimatedBytes: 131072 },
  ]);
  factory.dispose();
});


test("PBR facade materials bind the generated texture through albedoTexture", () => {
  const context = {
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; this.updated = false; }
    getContext() { return context; }
    update() { this.updated = true; }
    getSize() { return this.size; }
    dispose() {}
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakePBRMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  class FakeStandardMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  const Babylon = {
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    PBRMaterial: FakePBRMaterial,
    Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = { textures: () => definitions, lights: () => ({ emissive: [] }) };
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const part = {
    sourceId: "senatintori:city:south:middle:body",
    kind: "building",
    color: "#d8b45c",
  };

  const facade = factory.materialFor(part, [0, 0, -1]);
  const roof = factory.materialFor(part, [0, 1, 0]);
  assert.ok(facade instanceof FakePBRMaterial);
  assert.ok(facade.albedoTexture instanceof FakeDynamicTexture);
  assert.equal(facade.backFaceCulling, true);
  assert.equal(facade.twoSidedLighting, false);
  assert.equal(roof.backFaceCulling, false);
  assert.equal(facade.albedoTexture.updated, true);
  assert.equal(facade.albedoTexture.name, "senatintori-texture-facade-building-city:south:middle:body-#e6c98f-9-3-0.45");
  assert.equal(facade.diffuseTexture, undefined);
  assert.equal(roof.albedoTexture, undefined);
  factory.dispose();
});

test("only building bodies use facade textures; fill-block details use their correct surfaces", () => {
  const context = {
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; this.updated = false; }
    getContext() { return context; }
    update() { this.updated = true; }
    getSize() { return this.size; }
    dispose() {}
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakeStandardMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  const Babylon = {
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = createSenatintori({});
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const parts = world.geometryParts().filter(part => part.kind === "building" || part.kind === "fill-block");
  let verticalFaces = 0;
  let facadeFaces = 0;
  let stoneDetailFaces = 0;
  for (const part of parts) {
    const geometry = buildAstralPartGeometry(part);
    for (let offset = 0; offset < geometry.indices.length; offset += 3) {
      const [a, b, c] = geometry.indices.slice(offset, offset + 3);
      const point = index => [
        geometry.positions[index * 3],
        geometry.positions[index * 3 + 1],
        geometry.positions[index * 3 + 2],
      ];
      const p0 = point(a), p1 = point(b), p2 = point(c);
      const ab = p1.map((value, axis) => value - p0[axis]);
      const ac = p2.map((value, axis) => value - p0[axis]);
      const normal = [
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0],
      ];
      const length = Math.hypot(...normal) || 1;
      const unit = normal.map(value => value / length);
      if (!isVerticalFacadeNormal(unit)) continue;
      verticalFaces += 1;

      // Verify the final per-triangle UVs, not only the selected material.
      // Every vertical wall triangle must cover a non-degenerate area of the
      // facade texture and stay inside its normalized 0..1 UV rectangle.
      const uv = index => [geometry.uvs[index * 2], geometry.uvs[index * 2 + 1]];
      const uv0 = uv(a), uv1 = uv(b), uv2 = uv(c);
      assert.ok([...uv0, ...uv1, ...uv2].every(Number.isFinite),
        `non-finite facade UV on ${part.sourceId}`);
      for (const [u, v] of [uv0, uv1, uv2]) {
        assert.ok(u >= -1e-8 && u <= 1 + 1e-8 && v >= -1e-8 && v <= 1 + 1e-8,
          `facade UV outside 0..1 on ${part.sourceId}: ${u},${v}`);
      }
      const uvArea = Math.abs(
        (uv1[0] - uv0[0]) * (uv2[1] - uv0[1]) -
        (uv1[1] - uv0[1]) * (uv2[0] - uv0[0])
      ) * 0.5;
      assert.ok(uvArea > 1e-10, `degenerate facade UV triangle on ${part.sourceId}`);

      const material = factory.materialFor(part, unit);
      const id = part.sourceId.replace("senatintori:", "");
      const isStoneDetail = !id.startsWith("cathedral:") && (
        id.endsWith(":cornice") || id.endsWith(":plinth") || id.includes(":chimney:") || id.endsWith(":portico")
      );
      const isBody = !isStoneDetail && (part.kind === "building" || id.endsWith(":body"));
      if (isBody) {
        assert.ok(material.diffuseTexture instanceof FakeDynamicTexture,
          `building body surface texture missing on ${part.sourceId}`);
        if (part.sourceId.includes(":cathedral:")) {
          assert.match(material.diffuseTexture.name, /cathedral-granite/);
        } else {
          assert.match(material.diffuseTexture.name, /facade-/);
          facadeFaces += 1;
        }
      } else if (isStoneDetail) {
        assert.ok(material.diffuseTexture instanceof FakeDynamicTexture,
          `stone detail texture missing on ${part.sourceId}`);
        assert.match(material.diffuseTexture.name, /renderer-stone/);
        stoneDetailFaces += 1;
      } else {
        assert.equal(material.diffuseTexture, undefined,
          `non-facade fill-block parts should keep their source colour: ${part.sourceId}`);
      }
    }
  }
  assert.equal(parts.length, 256);
  assert.ok(verticalFaces > 0);
  assert.ok(facadeFaces > 0, "building bodies retain facade detail");
  assert.ok(stoneDetailFaces > 0, "cornices and chimneys reuse the stone surface");
  factory.dispose();
});


test("facade textures are cached per source building so seeded window layouts cannot leak", () => {
  const context = {
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; }
    getContext() { return context; }
    update() {}
    getSize() { return this.size; }
    dispose() {}
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakeStandardMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  const Babylon = {
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = { textures: () => definitions, lights: () => ({ emissive: [] }) };
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const first = factory.materialFor({
    sourceId: "senatintori:city:south:middle:body", kind: "building", color: "#d8b45c",
  }, [0, 0, 1]);
  const second = factory.materialFor({
    sourceId: "senatintori:city:north:west:body", kind: "building", color: "#d8b45c",
  }, [0, 0, 1]);
  assert.ok(first.diffuseTexture instanceof FakeDynamicTexture);
  assert.ok(second.diffuseTexture instanceof FakeDynamicTexture);
  assert.notEqual(first.diffuseTexture, second.diffuseTexture);
  assert.match(first.diffuseTexture.name, /city:south:middle/);
  assert.match(second.diffuseTexture.name, /city:north:west/);
  factory.dispose();
});


// All 256 architectural source parts must be closed, consistently outward-wound
// solids before their render materials are allowed to cull back faces.
test("all building and fill-block parts are closed outward-wound solids", () => {
  const world = createSenatintori({});
  const parts = world.geometryParts().filter(part =>
    part.kind === "building" || part.kind === "fill-block"
  );
  assert.equal(parts.length, 256);
  for (const part of parts) {
    const edgeUse = new Map();
    for (const face of part.skin?.faces || []) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i], b = face[(i + 1) % face.length];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        const entry = edgeUse.get(key) || { count: 0, direction: 0 };
        entry.count += 1;
        entry.direction += a < b ? 1 : -1;
        edgeUse.set(key, entry);
      }
    }
    assert.ok(edgeUse.size > 0, `missing faces on ${part.sourceId}`);
    for (const [edge, use] of edgeUse) {
      assert.equal(use.count, 2, `${part.sourceId} edge ${edge} must belong to exactly two faces`);
      assert.equal(use.direction, 0, `${part.sourceId} edge ${edge} must have opposite face winding`);
    }

    const geometry = buildAstralPartGeometry(part);
    let signedSixVolume = 0;
    for (let i = 0; i < geometry.indices.length; i += 3) {
      const read = index => geometry.positions.slice(index * 3, index * 3 + 3);
      const [a, b, c] = [
        read(geometry.indices[i]),
        read(geometry.indices[i + 1]),
        read(geometry.indices[i + 2]),
      ];
      signedSixVolume +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    assert.ok(signedSixVolume > 1e-8,
      `${part.sourceId} must have outward winding (signed volume ${signedSixVolume / 6})`);
  }
});
