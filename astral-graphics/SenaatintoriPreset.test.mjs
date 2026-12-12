import assert from "node:assert/strict";
import test from "node:test";
import { buildAstralGeometryData } from "./NativeGeometryAdapter.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";

test("builds a 76 by 62 metre XYZ plaza on a 77 by 63 vertex grid", () => {
  const scene = buildSenaatintoriPreset();
  assert.equal(scene.schema, "astral.senatintori.xyz.v1");
  assert.deepEqual(scene.field, { plazaWidth: 76, plazaDepth: 62, plazaCenter: [0, 0, 1] });
  assert.deepEqual(scene.grid, { x: 77, z: 63, step: 1, vertices: 77 * 63 });
  assert.equal(scene.parts[0].sourceId, "senatintori:terrain");
  assert.equal(scene.parts[0].points.length, 77 * 63);
  assert.equal(scene.parts[0].skin.faces.length, 76 * 62 * 2);
  assert.equal(scene.counts.stairs, 9);
  assert.equal(scene.counts.stalls, 39);
  assert.equal(scene.counts.lamps, 24);
  assert.equal(scene.counts.benches, 6);
  assert.equal(scene.counts.trees, 16);
  assert.equal(scene.counts.buildings, 14);
  assert.equal(scene.counts.signs, 7);
  assert.equal(scene.counts.crystals, 3);
  assert.equal(scene.counts.chunks, 6);
  assert.equal(scene.counts.fillBlocks, 43);
  assert.equal(scene.counts.streets, 78);
  assert.equal(scene.counts.tramTracks, 36);
  assert.equal(scene.counts.tramCurves, 6);
  assert.equal(scene.counts.catenaryPoles, 40);
  assert.equal(scene.counts.parkTrees, 87);
  assert.equal(scene.counts.people, 57);
  assert.equal(scene.counts.lightStrings, 18);
  assert.equal(scene.counts.chairs, 15);
  assert.equal(scene.counts.crane, 1);
  assert.equal(scene.counts.crosswalks, 7);
  assert.equal(scene.counts.cornices, 16);
  // Astral z = -Space z: kirkko on pohjoisessa (-z), Aleksanterinkatu etelässä (+z).
  assert.ok(scene.bounds.min[2] < -140, "far-north buildings are inside the bounds");
  assert.ok(scene.bounds.max[2] > 130, "the southern ground is inside the bounds");
  assert.equal(scene.bounds.max[1], 54, "the cathedral cross tops the scene at 54 m");
});

test("the plaza slab is exactly 76 by 62 metres", () => {
  const scene = buildSenaatintoriPreset();
  const slab = scene.parts.find(p => p.sourceId === "senatintori:square:slab");
  const xs = slab.points.map(p => p[0]), zs = slab.points.map(p => p[2]);
  assert.equal(Math.max(...xs) - Math.min(...xs), 76);
  assert.equal(Math.max(...zs) - Math.min(...zs), 62);
});

test("the cathedral cross reaches 54 m and the main dome 47.04 m", () => {
  const scene = buildSenaatintoriPreset();
  const ymax = sourceId => Math.max(...scene.parts
    .find(p => p.sourceId === sourceId).points.map(p => p[1]));
  assert.equal(ymax("senatintori:cathedral:cross").toFixed(2), "54.00");
  assert.equal(ymax("senatintori:cathedral:dome").toFixed(2), "47.04");
  const statueTop = ymax("senatintori:square:statue-figure:head");
  assert.ok(statueTop > 9.5 && statueTop < 9.7, `statue top is ${statueTop}`);
  assert.equal(ymax("senatintori:square:carousel:roof").toFixed(2), "5.30");
});

test("every scene part passes the native XYZ mesh adapter and IDs are unique", () => {
  const scene = buildSenaatintoriPreset();
  const geometry = buildAstralGeometryData(scene.parts);
  assert.equal(geometry.length, scene.parts.length);
  assert.equal(new Set(geometry.map(p => p.sourceId)).size, geometry.length);
  assert.ok(geometry.every(p => p.solid && p.triangleCount > 0));
  assert.ok(geometry.every(p => p.normals.every(Number.isFinite)));
});

test("the top-down map and collision bounds derive from the same scene objects", () => {
  const scene = buildSenaatintoriPreset();
  const ids = new Set(scene.parts.map(p => p.sourceId));
  assert.ok(scene.mapFeatures.length > 0);
  assert.ok(scene.mapFeatures.every(f => ids.has(f.id.startsWith("senatintori:") ? f.id : `senatintori:${f.id}`) || ids.has(`senatintori:${f.id}`)));
  assert.ok(scene.colliders.some(c => c.id.startsWith("market:stall:")));
  assert.ok(scene.colliders.some(c => c.id.startsWith("cathedral:step:")));
  assert.equal(scene.mapFromSameGeometry, true);
});

test("every part belongs to exactly one chunk and chunk part lists match", () => {
  const scene = buildSenaatintoriPreset();
  const chunkIds = new Set(scene.chunks.map(c => c.id));
  assert.deepEqual([...chunkIds].sort(), ["etela", "ita", "kirkko", "lansi", "plaza", "pohjoinen"]);
  for (const part of scene.parts) {
    assert.ok(part.chunk === "always" || chunkIds.has(part.chunk), `part ${part.sourceId} has chunk ${part.chunk}`);
  }
  for (const chunk of scene.chunks) {
    assert.equal(chunk.partCount, chunk.partIds.length);
    assert.ok(chunk.partIds.every(id => scene.parts.some(p => p.sourceId === id && p.chunk === chunk.id)));
  }
  const counted = scene.chunks.reduce((n, c) => n + c.partCount, 0);
  const always = scene.parts.filter(p => p.chunk === "always").length;
  assert.equal(counted + always, scene.parts.length);
  assert.ok(scene.mapFeatures.every(f => f.chunkId === "always" || chunkIds.has(f.chunkId)));
});

test("crystals sit above the statue, the carousel roof and the main dome", () => {
  const scene = buildSenaatintoriPreset();
  assert.deepEqual(
    scene.crystals.map(c => [c.id, c.position]),
    [
      ["crystal:blue", [3, 10.5, 5]],
      ["crystal:gold", [15, 6.2, 11]],
      ["crystal:violet", [-16, 47.9, -72]],
    ],
  );
  for (const crystal of scene.crystals) {
    const part = scene.parts.find(p => p.sourceId === crystal.sourceId);
    assert.ok(part, `crystal part ${crystal.sourceId} exists`);
    assert.equal(part.kind, "crystal");
    assert.equal(part.chunk, "always");
    assert.equal(part.emissive, true);
    assert.equal(crystal.collectRadius, 2.5);
  }
  // Kristallit eivät ole törmäysesteitä: ne kerätään läheisyydestä lentäen.
  assert.ok(scene.colliders.every(c => !c.id.startsWith("crystal:")));
});

test("the west street asphalt matches the Space model (157 m, z -36..121)", () => {
  const scene = buildSenaatintoriPreset();
  const west = scene.parts.find(p => p.sourceId === "senatintori:street:west");
  const zs = west.points.map(p => p[2]);
  assert.equal(Math.max(...zs) - Math.min(...zs), 157);
  assert.equal(Math.min(...zs), -36);
  assert.equal(Math.max(...zs), 121);
  const union = scene.parts.find(p => p.sourceId === "senatintori:street:unioninkatu");
  const uzs = union.points.map(p => p[2]);
  assert.equal(Math.max(...uzs) - Math.min(...uzs), 157);
});

test("fill blocks follow the Space model: 43 blocks, roofs ridged along local x", () => {
  const scene = buildSenaatintoriPreset();
  const bodies = scene.parts.filter(p => p.sourceId.startsWith("senatintori:city:fill:") && p.sourceId.endsWith(":body"));
  assert.equal(bodies.length, 43);
  assert.ok(bodies.every(p => p.kind === "fill-block"));
  // Ensimmäinen kortteli: Space (-141, -59), 44 x 14, korkeus 12, rotY 0.
  const first = scene.parts.find(p => p.sourceId === "senatintori:city:fill:0:body");
  const xs = first.points.map(p => p[0]), zs = first.points.map(p => p[2]);
  assert.equal(Math.min(...xs), -163);
  assert.equal(Math.max(...xs), -119);
  assert.equal(Math.min(...zs), 52);
  assert.equal(Math.max(...zs), 66);
  // Katon harja kulkee x-suunnassa: kaksi ylintä pistettä eroavat x:ssä.
  const roof = scene.parts.find(p => p.sourceId === "senatintori:city:fill:0:roof");
  const top = Math.max(...roof.points.map(p => p[1]));
  const apex = roof.points.filter(p => p[1] === top);
  assert.equal(apex.length, 2);
  assert.equal(Math.abs(apex[0][0] - apex[1][0]).toFixed(1), "44.4");
  assert.equal(apex[0][2], apex[1][2]);
  // Jokaisessa korttelissa on runko, räystäs, katto ja 2 savupiippua.
  assert.equal(scene.parts.filter(p => p.sourceId.startsWith("senatintori:city:fill:")).length, 43 * 5);
  assert.ok(scene.colliders.some(c => c.id === "city:fill:0:body"));
});

test("every chunk's bounds contain all of its parts (LOD must not hide nearby blocks)", () => {
  const scene = buildSenaatintoriPreset();
  for (const chunk of scene.chunks) {
    for (const part of scene.parts.filter(p => p.chunk === chunk.id)) {
      for (const point of part.points) {
        for (let k = 0; k < 3; k++) {
          assert.ok(point[k] >= chunk.bounds.min[k] - 1e-9 && point[k] <= chunk.bounds.max[k] + 1e-9,
            `${part.sourceId} point ${point} escapes chunk ${chunk.id} bounds`);
        }
      }
    }
  }
});

test("streets and tram tracks do not run through buildings", () => {
  const scene = buildSenaatintoriPreset();
  // Maanpinnan jalanjäljet: rungot + podium/terassi/sokkelit.
  // Katot, räystäät ja savupiiput ylittävät katua ylhäältä, eivät ole esteitä.
  const ground = scene.mapFeatures.filter(f =>
    (f.kind === "building" || f.kind === "fill-block") &&
    (f.id.endsWith(":body") || f.id === "cathedral:podium" || f.id === "cathedral:terrace" || f.id.endsWith(":plinth")));
  const streets = scene.mapFeatures.filter(f =>
    ["street", "tram-track", "tram-bed", "tram-curve-bed", "tram-curve-rail"].includes(f.kind)
    // Kaarrealustat pois AABB-testistä: neljännesrengassektorin
    // rajauslaatikko antaa väärän positiivisen (0,2 m) — todellinen
    // leikkaus tarkistetaan erillisessä testissä alla.
    && f.kind !== "tram-curve-bed");
  assert.ok(streets.length > 0);
  const overlap = (a, b) => [
    Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX),
    Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ),
  ];
  // Dokumentoidut poikkeamat, kaikki Space-mallin geometriasta:
  // - Aleksanterinkadun pohjoinen jalkakäytävä kulkee itä/länsirivin
  //   eteläpäiden alta 3 m (v1 + Space).
  // - Kirkkokadun eteläinen jalkakäytävä koskettaa terassilaatan
  //   reunaa 0,5 m (terassi ulottuu Space-mallissa z=86,5 asti).
  // (Kiskokaarteen 0,2 m AABB-leikkaus ei ole enää poikkeama:
  // todellinen rengassektori ei leikkaa rakennusta, ks. testi alla.)
  const allowed = new Set([
    "street:aleksanterinkatu:walk-north|city:east:north:body",
    "street:aleksanterinkatu:walk-north|city:west:north:body",
    "street:walk:kirkkokatu:south:2|cathedral:terrace",
  ]);
  for (const street of streets) {
    for (const building of ground) {
      const [ox, oz] = overlap(street, building);
      if (ox <= 0 || oz <= 0) continue;
      assert.ok(allowed.has(`${street.id}|${building.id}`),
        `${street.id} overlaps ${building.id} by ${ox.toFixed(2)} x ${oz.toFixed(2)} m`);
    }
  }
});

test("catenary poles stand clear of buildings (incl. the two relocated north-row poles)", () => {
  const scene = buildSenaatintoriPreset();
  const ground = scene.mapFeatures.filter(f =>
    (f.kind === "building" || f.kind === "fill-block") &&
    (f.id.endsWith(":body") || f.id === "cathedral:podium" || f.id === "cathedral:terrace" || f.id.endsWith(":plinth")));
  const poles = scene.mapFeatures.filter(f => f.kind === "catenary-pole");
  assert.equal(new Set(poles.map(p => p.id.split(":").slice(0, 3).join(":"))).size, 40);
  for (const pole of poles) {
    for (const building of ground) {
      const ox = Math.min(pole.maxX, building.maxX) - Math.max(pole.minX, building.minX);
      const oz = Math.min(pole.maxZ, building.maxZ) - Math.max(pole.minZ, building.minZ);
      assert.ok(ox <= 0 || oz <= 0, `${pole.id} stands inside ${building.id}`);
    }
  }
  // Siirretyt pylväät: x=±75, z=36,5 (eivät enää z=33,8 talojen sisällä).
  const masts = scene.parts.filter(p => p.sourceId.endsWith(":mast") && p.kind === "catenary-pole");
  for (const sx of [-75, 75]) {
    const atX = masts.filter(p => {
      const xs = p.points.map(q => q[0]);
      return Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - sx) < 0.01;
    });
    assert.equal(atX.length, 1, `one catenary mast at x=${sx}`);
    const zs = atX[0].points.map(q => q[2]);
    assert.equal(((Math.min(...zs) + Math.max(...zs)) / 2).toFixed(1), "36.5");
    // Varren kärki yhä kaukaisemman johtimen päällä z=44,3.
    const poleIdx = masts.indexOf(atX[0]);
    const arm = scene.parts.find(p => p.sourceId === `senatintori:street:catenary:${poleIdx}:arm`);
    assert.ok(arm, `arm exists for pole x=${sx}`);
    const azs = arm.points.map(q => q[2]);
    assert.equal(Math.max(...azs).toFixed(1), "44.3");
  }
  for (const pole of poles) {
    for (const building of ground) {
      const ox = Math.min(pole.maxX, building.maxX) - Math.max(pole.minX, building.minX);
      const oz = Math.min(pole.maxZ, building.maxZ) - Math.max(pole.minZ, building.minZ);
      assert.ok(ox <= 0 || oz <= 0, `${pole.id} stands inside ${building.id}`);
    }
  }
  // Ajojohtimet kulkevat raiteiden päällä, y=6,2.
  const wires = scene.parts.filter(p => p.kind === "catenary-wire");
  assert.equal(wires.length, 8);
  assert.ok(wires.every(w => {
    const ys = w.points.map(pt => pt[1]);
    return Math.min(...ys) >= 6.18 && Math.max(...ys) <= 6.22;
  }));
});

test("the tram curves are ring-sector beds with two rails beside the centreline", () => {
  const scene = buildSenaatintoriPreset();
  const bed = scene.parts.find(p => p.sourceId === "senatintori:street:tram-curve:union-south-0:bed");
  const rail = scene.parts.find(p => p.sourceId === "senatintori:street:tram-curve:union-south-0:rail");
  assert.ok(bed && rail);
  // Kaarrekeskipiste Astral (56,9, 43,6), säde 10, alusta r 8,9..11,1.
  for (const [x, , z] of bed.points) {
    const r = Math.hypot(x - 56.9, z - 43.6);
    assert.ok(r >= 8.9 - 1e-9 && r <= 11.1 + 1e-9, `bed point radius ${r}`);
  }
  // Kaksi kiskoa r 10±0,725, kuten Space-mallin suorat raiteet; palkin
  // kulmat ulottuvat puoli leveyttä (0,06 m) keskilinjan yli.
  const radii = rail.points.map(([x, , z]) => Math.hypot(x - 56.9, z - 43.6));
  assert.ok(Math.min(...radii) >= 9.215 - 1e-9 && Math.max(...radii) <= 10.785 + 1e-9, "rail radii are 10±0.725±0.06");
  assert.ok(radii.some(r => r >= 9.21 && r <= 9.34), "inner rail is present");
  assert.ok(radii.some(r => r >= 10.66 && r <= 10.79), "outer rail is present");
  assert.equal(bed.color, "#2e3237", "curve bed is dark, not asphalt");
  assert.equal(rail.color, "#9aa0a6", "curve rails are silver");
  assert.equal(scene.parts.filter(p => p.kind === "tram-curve-bed").length, 6);
  assert.equal(scene.parts.filter(p => p.kind === "tram-curve-rail").length, 6);
});

test("tram curve beds do not truly intersect buildings (the 0.2 m AABB overlap was an artifact)", () => {
  const scene = buildSenaatintoriPreset();
  const bed = scene.parts.find(p => p.sourceId === "senatintori:street:tram-curve:union-south-0:bed");
  const building = scene.parts.find(p => p.sourceId === "senatintori:city:south:east:body");
  assert.ok(bed && building);
  // AABB:t leikkaavat 0,2 m x-suunnassa, mutta se on neljännesrengas-
  // sektorin rajauslaatikon tyhjä kulmaneliö: sektorin (keskipiste
  // (56,9, 43,6), r 8,9..11,1, kulmat a ∈ [π, 3π/2], Astral-piste
  // (cx + R cos a, cz − R sin a)) yksikään piste ei ole rakennuksen
  // suorakulmion (x ≤ 46, z ≥ 52) sisällä. Todistus: x ≤ 46 vaatii
  // cos a ≤ −10,9/11,1 eli a−π ≤ 0,19, kun taas z ≥ 52 vaatii
  // −sin a ≥ 8,4/11,1 eli a−π ≥ 0,86 — ristiriita. Sama rakenne on
  // Space-mallissakin (RingGeometry r±1,1), joten geometriaa ei
  // siirretty: siirto vääristäisi kiskoliitoksen Unioninkadulle
  // (keskipiste x=56,9) tai poikkeaisi Space-mallin 28 m leveydestä.
  const inBuilding = ([x, , z]) => x >= 18 && x <= 46 && z >= 52 && z <= 66;
  assert.ok(bed.points.every(p => !inBuilding(p)), "no bed vertex inside the building");
  for (let i = 0; i <= 200; i++) {
    const a = Math.PI + (Math.PI / 2) * i / 200;
    for (const r of [8.9, 10, 11.1]) {
      const pt = [56.9 + r * Math.cos(a), 0, 43.6 - r * Math.sin(a)];
      assert.ok(!inBuilding(pt), `sector sample r=${r} a=${a.toFixed(2)} inside the building`);
    }
  }
  // Rakennuksen kulmat eivät ole sektorin sisällä (kulma-alue täsmää
  // yhdellä kulmalla, mutta säde 13,76 > 11,1).
  for (const [x, z] of [[18, 52], [46, 52], [18, 66], [46, 66]]) {
    const r = Math.hypot(x - 56.9, z - 43.6);
    assert.ok(r < 8.9 || r > 11.1, `building corner (${x}, ${z}) inside the annulus (r=${r.toFixed(2)})`);
  }
});

test("main buildings follow the Space model: 13 roofs ridged along local x", () => {
  const scene = buildSenaatintoriPreset();
  // Harja Space-mallin gableRoofin tapaan paikallista x-akselia
  // (leveys w) pitkin; v1:ssä harja kulki z-akselia pitkin (90° virhe).
  // Paikallinen x on maailmassa x, kun rotY on 0 tai π, ja z, kun
  // rotY on ±π/2. Huippusärmän pituus on w.
  // Sederholmin talo (city:east:north) ei ole tässä: sillä on
  // mansardikatto (v6), ei harjakattoa — ks. mansardi-testi alla.
  const expected = {
    "city:south:west": ["x", 32], "city:south:middle": ["x", 28], "city:south:east": ["x", 28],
    "city:east:south": ["z", 20], "city:east:middle": ["z", 20],
    "city:west:south": ["z", 17], "city:west:middle": ["z", 16.5], "city:west:north": ["z", 23],
    "city:north:west": ["x", 46], "city:north:east": ["x", 46],
    "city:far-north:west": ["x", 32], "city:far-north:middle": ["x", 46], "city:far-north:east": ["x", 32],
  };
  const roofs = scene.parts.filter(p => /^senatintori:city:[^:]+:[^:]+:roof$/.test(p.sourceId)
    && Object.keys(expected).some(id => p.sourceId === `senatintori:${id}:roof`));
  assert.equal(roofs.length, 13);
  for (const roof of roofs) {
    const id = roof.sourceId.replace("senatintori:", "").replace(":roof", "");
    const [axis, w] = expected[id];
    const top = Math.max(...roof.points.map(p => p[1]));
    const apex = roof.points.filter(p => p[1] === top);
    assert.equal(apex.length, 2, `${id} apex`);
    const dx = Math.abs(apex[0][0] - apex[1][0]), dz = Math.abs(apex[0][2] - apex[1][2]);
    if (axis === "x") {
      assert.equal(dx.toFixed(2), w.toFixed(2), `${id} ridge length`);
      assert.equal(dz.toFixed(2), "0.00", `${id} ridge is along x`);
    } else {
      assert.equal(dz.toFixed(2), w.toFixed(2), `${id} ridge length`);
      assert.equal(dx.toFixed(2), "0.00", `${id} ridge is along z`);
    }
    // Jalanjälki ennallaan: katon x/z-laajuus vastaa runkoa.
    const body = scene.parts.find(p => p.sourceId === `senatintori:${id}:body`);
    for (const k of [0, 2]) {
      const rxs = roof.points.map(p => p[k]), bxs = body.points.map(p => p[k]);
      assert.equal(Math.min(...rxs).toFixed(2), Math.min(...bxs).toFixed(2), `${id} roof footprint min[${k}]`);
      assert.equal(Math.max(...rxs).toFixed(2), Math.max(...bxs).toFixed(2), `${id} roof footprint max[${k}]`);
    }
  }
});

test("v6 supplement: BAR sign, crosswalks, eaves, statue ring, cafe planks, Sederholm mansard", () => {
  const scene = buildSenaatintoriPreset();
  const byId = id => scene.parts.find(p => p.sourceId === `senatintori:${id}`);
  const span = (part, k) => {
    const vs = part.points.map(p => p[k]);
    return [Math.min(...vs), Math.max(...vs)];
  };

  // BAR-kyltti: 2 tasoa + 2 BAR-tekstiä + 2 kehystä, portaiden juurella.
  const barParts = scene.parts.filter(p => p.sourceId.includes("square:bar-sign:"));
  assert.equal(barParts.length, 6);
  assert.ok(barParts.every(p => p.kind === "bar-sign"));
  const panel0 = byId("square:bar-sign:0:panel");
  assert.equal(panel0.color, "#f4f1ea");
  assert.deepEqual(span(panel0, 1).map(v => v.toFixed(2)), ["-0.00", "1.24"]);
  // Tasot nojaavat toisiinsa: jalan väli z -31,1..-29,9, huippu z -30,5.
  assert.deepEqual(span(panel0, 2).map(v => v.toFixed(2)), ["-30.75", "-29.90"]);
  assert.deepEqual(span(byId("square:bar-sign:1:panel"), 2).map(v => v.toFixed(2)), ["-31.10", "-30.25"]);
  // BAR-teksti: 14 palkkivetoa / puoli (6+6 tahkoa/veto), kehys 4 vetoa.
  for (const side of ["0", "1"]) {
    assert.equal(byId(`square:bar-sign:${side}:letters`).skin.faces.length, 14 * 6);
    assert.equal(byId(`square:bar-sign:${side}:letters`).color, "#33302a");
    assert.equal(byId(`square:bar-sign:${side}:frame`).skin.faces.length, 4 * 6);
    assert.equal(byId(`square:bar-sign:${side}:frame`).color, "#8a8578");
  }
  // Vain tasot ovat törmäysesteitä; teksti/kehys ovat pinnan kuvioita.
  assert.ok(scene.colliders.some(c => c.id === "square:bar-sign:0:panel"));
  assert.ok(!scene.colliders.some(c => c.id === "square:bar-sign:0:letters"));

  // Suojatiet: tasanteen ylitys (7 raitaa) + 6 zebraa (8/8/7/7/8/8 raitaa).
  const walks = scene.parts.filter(p => p.kind === "crosswalk");
  assert.equal(walks.length, 7);
  // Osilla ei ole collidable-kenttää; se on mapFeatures-kohteessa.
  const feature = id => scene.mapFeatures.find(f => f.id === id);
  assert.ok(walks.every(p => feature(p.sourceId.replace("senatintori:", "")).collidable === false));
  const apron = byId("street:crosswalk:apron");
  assert.equal(apron.skin.faces.length, 7 * 6);
  assert.deepEqual(span(apron, 0).map(v => v.toFixed(2)), ["-26.32", "-16.38"]);
  assert.deepEqual(span(apron, 1).map(v => v.toFixed(2)), ["0.06", "0.10"]);
  assert.deepEqual(span(apron, 2).map(v => v.toFixed(2)), ["-23.10", "-17.90"]);
  assert.equal(byId("street:crosswalk:union-aleks").skin.faces.length, 8 * 6);
  assert.equal(byId("street:crosswalk:maria-aleks").skin.faces.length, 7 * 6);
  assert.equal(byId("street:crosswalk:union-esplanadi").skin.faces.length, 8 * 6);
  const zebra = byId("street:crosswalk:union-aleks");
  assert.equal(((span(zebra, 1)[0] + span(zebra, 1)[1]) / 2).toFixed(2), "0.07");
  assert.equal((span(zebra, 1)[1] - span(zebra, 1)[0]).toFixed(2), "0.06");

  // Räystäslistat: 14 päärakennusta + 2 porttirakennusta.
  const cornices = scene.parts.filter(p => p.kind === "cornice");
  assert.equal(cornices.length, 16);
  assert.ok(cornices.every(p => feature(p.sourceId.replace("senatintori:", "")).collidable === false));
  const southCornice = byId("city:south:west:cornice");
  assert.equal((span(southCornice, 0)[1] - span(southCornice, 0)[0]).toFixed(1), "32.7");
  assert.equal(((span(southCornice, 1)[0] + span(southCornice, 1)[1]) / 2).toFixed(1), "17.2");
  const gateCornice = byId("city:gate:west:cornice");
  assert.equal((span(gateCornice, 0)[1] - span(gateCornice, 0)[0]).toFixed(1), "9.1");
  assert.equal(((span(gateCornice, 1)[0] + span(gateCornice, 1)[1]) / 2).toFixed(2), "7.35");

  // Patsaan medaljonki + rengas: kiekko r 6,25, rengas r 5,9..6,25.
  const disc = byId("square:statue-medallion");
  assert.ok(disc);
  const discR = disc.points.map(([x, , z]) => Math.hypot(x - 3, z - 5));
  assert.ok(Math.max(...discR) <= 6.25 + 1e-9);
  assert.equal(((span(disc, 1)[0] + span(disc, 1)[1]) / 2).toFixed(2), "0.07");
  const ring = byId("square:statue-ring");
  assert.ok(ring);
  const ringR = ring.points.map(([x, , z]) => Math.hypot(x - 3, z - 5));
  assert.ok(Math.min(...ringR) >= 5.9 - 1e-9 && Math.max(...ringR) <= 6.25 + 1e-9);
  assert.equal(((span(ring, 1)[0] + span(ring, 1)[1]) / 2).toFixed(2), "0.09");

  // Kahvilaterassin lankut: 12 kpl, yläpinta 0,84, vuorotellen 2 sävyä.
  const planks = scene.parts.filter(p => p.kind === "deck-plank");
  assert.equal(planks.length, 12);
  assert.ok(planks.every(p => feature(p.sourceId.replace("senatintori:", "")).collidable === false));
  assert.deepEqual(span(planks[0], 1).map(v => v.toFixed(2)), ["0.80", "0.84"]);
  assert.equal(new Set(planks.map(p => p.color)).size, 2);

  // Sederholmin talo: siniharmaa runko, mansardikatto, 6 kattolyhtyä.
  assert.equal(byId("city:east:north:body").color, "#8fa3b0");
  const mansard = byId("city:east:north:roof");
  assert.equal(mansard.kind, "mansard-roof");
  assert.deepEqual(span(mansard, 1).map(v => v.toFixed(2)), ["11.45", "14.45"]);
  // Tasainen laki: 4 kärkeä huipulla, 15,1 (z) x 6,1 (x) — rotY π/2.
  const top = Math.max(...mansard.points.map(p => p[1]));
  const apex = mansard.points.filter(p => p[1] === top);
  assert.equal(apex.length, 4);
  assert.equal((Math.max(...apex.map(p => p[0])) - Math.min(...apex.map(p => p[0]))).toFixed(1), "6.1");
  assert.equal((Math.max(...apex.map(p => p[2])) - Math.min(...apex.map(p => p[2]))).toFixed(1), "15.1");
  const dormers = scene.parts.filter(p => p.sourceId.includes("city:east:north:dormer:"));
  assert.equal(dormers.length, 12);
  assert.equal(dormers.filter(p => p.kind === "dormer").length, 6);
  assert.equal(byId("city:east:north:chimney:0").color, "#9a9288");
});

test("straight tram tracks have a dark bed and two silver rails (Space construction)", () => {
  const scene = buildSenaatintoriPreset();
  const byId = id => scene.parts.find(p => p.sourceId === `senatintori:${id}`);
  // Mariankadun haara 1 (x=108,4, z -86..42): alusta 2,2 m leveä.
  const bed = byId("street:tram-track-branch:0:bed");
  assert.equal(bed.kind, "tram-bed");
  assert.equal(bed.color, "#2e3237");
  const bedXs = bed.points.map(p => p[0]);
  assert.equal((Math.max(...bedXs) - Math.min(...bedXs)).toFixed(1), "2.2");
  for (const j of [0, 1]) {
    const rail = byId(`street:tram-track-branch:0:rail:${j}`);
    assert.equal(rail.kind, "tram-track");
    assert.equal(rail.color, "#9aa0a6");
    const xs = rail.points.map(p => p[0]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    assert.ok(Math.abs(Math.abs(cx - 108.4) - 0.725) < 0.01, `rail ${j} sits ±0.725 m from the track centre`);
    assert.equal((Math.max(...xs) - Math.min(...xs)).toFixed(2), "0.12");
  }
  // Aleksanterinkadun ja Unioninkadun raiteet rakennetaan samoin.
  assert.equal(scene.parts.filter(p => p.kind === "tram-bed").length, 8);
  assert.equal(byId("street:tram-track-aleks:0:bed").color, "#2e3237");
  assert.equal(byId("street:tram-track-union:0:rail:0").color, "#9aa0a6");
  // Kadunnimet Space-mallin mukaan: Mariankatu x +110, Snellmaninkatu x -110.
  const maria = byId("street:mariankatu");
  const mariaXs = maria.points.map(p => p[0]);
  assert.equal((Math.min(...mariaXs) + Math.max(...mariaXs)) / 2, 110);
  const snellman = byId("street:snellmaninkatu");
  const snellmanXs = snellman.points.map(p => p[0]);
  assert.equal((Math.min(...snellmanXs) + Math.max(...snellmanXs)) / 2, -110);
});

test("the 57 people are placed in the documented ranges, not inside the statue", () => {
  const scene = buildSenaatintoriPreset();
  const people = scene.parts.filter(p => p.kind === "person");
  assert.equal(new Set(people.map(p => p.sourceId.split(":").slice(0, 4).join(":"))).size, 57);
  assert.ok(people.every(p => !scene.colliders.some(c => c.id === p.sourceId.slice("senatintori:".length))));
  const bodies = scene.mapFeatures.filter(f => f.kind === "person" && f.id.endsWith(":body"));
  assert.equal(bodies.length, 57);
  for (const body of bodies) {
    const cx = (body.minX + body.maxX) / 2, cz = (body.minZ + body.maxZ) / 2;
    assert.ok(Math.hypot(cx - 3, cz - 5) >= 5.6 - 0.3, `person ${body.id} is inside the statue plinth`);
  }
  const heights = bodies.map(body => {
    const part = scene.parts.find(p => p.sourceId === `senatintori:${body.id}`);
    return Math.max(...part.points.map(pt => pt[1])) - Math.min(...part.points.map(pt => pt[1]));
  });
  assert.ok(heights.every(h => h >= 1.62 * 0.62 - 1e-9 && h <= 1.86 * 0.62 + 1e-9), "person heights are 1.62..1.86 m");
  // 7 ihmistä portailla/terassilla tarkoilla paikoilla (indeksit 50..56).
  const stepPeople = bodies.filter(f => Number(f.id.split(":")[2]) >= 50);
  assert.equal(stepPeople.length, 7);
  const centres = stepPeople.map(f => [(f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2]);
  assert.ok(centres.some(([x, z]) => Math.abs(x + 24) < 0.01 && Math.abs(z + 42) < 0.01));
  assert.ok(centres.some(([x, z]) => Math.abs(x + 18.5) < 0.01 && Math.abs(z + 60.6) < 0.01));
});

test("the crane, terrace chairs and park are transferred with Space dimensions", () => {
  const scene = buildSenaatintoriPreset();
  const mast = scene.parts.find(p => p.sourceId === "senatintori:square:crane:mast");
  assert.equal(Math.max(...mast.points.map(p => p[1])).toFixed(1), "30.0");
  const mastX = mast.points.map(p => p[0]);
  assert.ok(Math.min(...mastX) > 150 && Math.max(...mastX) < 154, "crane mast stands at x=152");
  // v4: paksu keltainen masto (r 1,2) erottuu korttelien välistä.
  assert.ok(Math.min(...mastX) >= 150.8 - 1e-9 && Math.max(...mastX) <= 153.2 + 1e-9, "crane mast is 2.4 m thick");
  assert.equal(mast.color, "#e8a91c", "crane mast is safety yellow");
  const jib = scene.parts.find(p => p.sourceId === "senatintori:square:crane:jib");
  assert.equal(jib.color, "#e8a91c");
  for (const id of ["square:crane:base", "square:crane:counterweight", "square:crane:hook"]) {
    assert.ok(scene.parts.some(p => p.sourceId === `senatintori:${id}`), `${id} exists`);
  }
  // v4: ohjaamo, vastapuomi ja kuorma — nosturissa on nyt 9 osaa (oli 6).
  for (const id of ["square:crane:cab", "square:crane:counter-jib", "square:crane:load"]) {
    assert.ok(scene.parts.some(p => p.sourceId === `senatintori:${id}`), `${id} exists`);
  }
  assert.equal(scene.parts.filter(p => p.sourceId.includes("square:crane:")).length, 9);
  const chairs = scene.parts.filter(p => p.kind === "chair");
  assert.equal(new Set(chairs.map(p => p.sourceId.split(":").slice(0, 6).join(":"))).size, 15);
  const lawn = scene.parts.find(p => p.sourceId === "senatintori:square:park:lawn");
  assert.equal(Math.max(...lawn.points.map(p => p[0])) - Math.min(...lawn.points.map(p => p[0])), 330);
  assert.equal(Math.max(...lawn.points.map(p => p[2])) - Math.min(...lawn.points.map(p => p[2])), 20);
  // v4: kirkkaampi nurmi ja suuremmat latvukset, jotta puisto erottuu.
  assert.equal(lawn.color, "#6fae4e");
  const canopy = scene.parts.find(p => p.sourceId === "senatintori:square:park-tree:0:canopy:0");
  const canopyXs = canopy.points.map(p => p[0]);
  assert.equal((Math.max(...canopyXs) - Math.min(...canopyXs)).toFixed(1), "8.4");
  // v4: pensasaita ja kukkapesät puiston reunoille ja keskelle.
  assert.equal(scene.parts.filter(p => p.sourceId.startsWith("senatintori:square:park:hedge:")).length, 6);
  assert.equal(scene.parts.filter(p => p.sourceId.startsWith("senatintori:square:park:flower:")).length, 6);
  const strings = scene.parts.filter(p => p.kind === "light-string");
  assert.equal(strings.length, 18);
  assert.ok(strings.every(s => s.emissive));
});

test("the default preset is daylight from Kit's model, not the night test image", () => {
  const scene = buildSenaatintoriPreset();
  assert.equal(scene.options.variant, "day");
  const byId = id => scene.parts.find(p => p.sourceId === `senatintori:${id}`);
  // Päivän paletti: vaalea maa/kivetys, valkoinen kirkko, keltaiset
  // rakennukset, vihreä kuusi. Yöpaletin tumma maa (#4a4540) ei saa vuotaa.
  // Maa on Space-mallin vaaleanharmaa mukulakivi (#828486), ei
  // ruskeanharmaa #8a7f72; jalkakäytävät ovat Space-mallin vaaleat.
  assert.equal(byId("terrain").color, "#828486");
  assert.equal(byId("ground").color, "#828486");
  assert.equal(byId("square:slab").color, "#828486");
  assert.equal(byId("square:apron").color, "#96948e");
  assert.equal(byId("street:aleksanterinkatu:walk-north").color, "#aeaa9f");
  assert.equal(byId("cathedral:body").color, "#e8e4da");
  assert.equal(byId("city:south:west:body").color, "#d8b45c");
  assert.equal(byId("market:tree:layer:1").color, "#39704f");
  // Yövariantti säilyy valittavana, mutta ei ole oletus.
  const night = buildSenaatintoriPreset({ variant: "night" });
  assert.equal(night.options.variant, "night");
  assert.equal(night.parts.find(p => p.sourceId === "senatintori:terrain").color, "#4a4540");
  assert.equal(night.counts.parts, scene.counts.parts, "lighting must not change the part count");
});

test("keeps the Helsinki preset choices configurable", () => {
  const scene = buildSenaatintoriPreset({
    variant: "day", treeLights: "none", statue: "none",
  });
  assert.equal(scene.options.variant, "day");
  assert.equal(scene.counts.stalls, 39);
  assert.equal(scene.mapFeatures.some(f => f.id === "square:statue-base:0"), false);
  assert.equal(scene.mapFeatures.some(f => f.id === "market:tree:light:0"), false);
  assert.equal(scene.mapFeatures.some(f => f.id === "square:statue-figure:head"), false);
  const pedestal = buildSenaatintoriPreset({ statue: "pedestal" });
  assert.equal(pedestal.mapFeatures.some(f => f.id === "square:statue-base:0"), true);
  assert.equal(pedestal.mapFeatures.some(f => f.id === "square:statue-figure:head"), false);
  assert.throws(() => buildSenaatintoriPreset({ variant: "dusk" }), /Unknown Senaatintori lighting variant/);
  assert.throws(() => buildSenaatintoriPreset({ statue: "full-figure-only" }), /Invalid statue option/);
});
