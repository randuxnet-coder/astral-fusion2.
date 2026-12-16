/**
 * Senaatintori-karttapohjan adapteri (vaihe 1).
 *
 * Kirjaston faces() -> renderöijälle valmiit väri- ja lohkoryhmitellyt
 * kolmioerät (positions/normals/indices). Puhdas moduuli: ei Babylon-,
 * DOM- tai WebGL-riippuvuutta — erät syöttävät minkä tahansa
 * renderöijän (tässä vaiheessa Babylon, myöhemmin päätettävä esitys).
 *
 * PR #99:n adapteripäätös (kirjattu, ei arvattu):
 * #99:n `createSenatintoriPupupeliAdapter` tekee saman perusasian
 * (väri­ryhmitellyt, enintään 60 000 kärjen Uint16-erät, kasvojen
 * normaalit laskettuna) mutta se on Chase/Pupupeli-pelilogiikkaa:
 * sen meshFactory on Pupupelin moottorille, se sijoittaa porkkanat
 * ja poistaa ±10 m liikerajoitteen — peliä, ei kartan näyttämistä —
 * eikä sitä voi tuoda sellaisenaan karttanäkymään (base on
 * integration-branch, ei main). Siksi erittely toteutetaan tässä
 * puhtaana, renderöijä­riippumattomana moduulina, ja #99:n rakenne
 * (väri­ryhmittely + 60 000 kärjen raja + flat-normaalit) otetaan
 * siitä malliksi. #99:ää ei mergetä eikä sen moduulia tuoda.
 *
 * Eräjako: avain = väri + maa-luokka + lohko. Maa-luokka erotetaan,
 * jotta maan osat saavat oman emissiivisen materiaalinsa
 * (SenaatintoriGroundLight, korjauskierros 2) ilman että samanväriset
 * ei-maa-osat kirkastuvat mukana. Lohko erotetaan, jotta lohkojen
 * näkyvyys (SenaatintoriChunks: full/reduced/hidden) voidaan
 * kytkeä eräkohtaisesti.
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { SENATINTORI_TEXTURE_TILES } from "./senatintori-textures01.mjs";

export const MAX_BUCKET_VERTICES = 60000;

// Karttapohjan näkymästä pois jätettävät lajit (korjauskierros
// 2026-12-15, kohta 3): kristallit ovat kirjaston dataa
// (world.crystals() jää), mutta näkymä ei asenna niitä —
// ei 3D:hen, ei 2D-karttaan eikä HUDiin. Dataan ei kosketa.
export const KARTTAPOHJA_EXCLUDED_KINDS = Object.freeze(new Set(["crystal"]));

/**
 * Tekstuurilaji kasvolle (senatintori-textures01.mjs).
 * - mukulakivi: maa (terrain/ground), laatta 4 m.
 * - ruudukkokiveys: torin laatta (plaza-slab), laatta 9,5×62/7 m.
 * - julkisivu: rakennusten pystyseinät (building/fill-block),
 *   laatta 16×8 m; katot ja muut pinnat jäävät litteiksi.
 * - kirkko (chunk "kirkko", korjauskierros 3): kupolit
 *   patinoitua kuparia, portaat graniittia, terassin
 *   vaakapinnat terassikiveystä, pystyseinät kirkon
 *   julkisivua (valkoinen rappaus, ei maalattua
 *   ikkunaruudukkoa — ikkunat ovat geometriaa).
 * Muut lajit: null (litteä väri, ei UV-kuviota).
 */
export function textureKindForFace(face, normal) {
  if (!face || typeof face.kind !== "string") return null;
  if (face.chunk === "kirkko") {
    if (face.kind === "dome") return "copper";
    if (face.kind === "step") return "granite";
    if (face.kind === "building" || face.kind === "fill-block") {
      if (Array.isArray(normal) && Math.abs(normal[1]) > 0.5) return "terrace";
      if (Array.isArray(normal) && Math.abs(normal[1]) < 0.5) return "church-facade";
    }
    return null;
  }
  if (face.kind === "terrain" || face.kind === "ground") return "cobble";
  if (face.kind === "plaza-slab") return "slab";
  if (face.kind === "building" || face.kind === "fill-block") {
    if (Array.isArray(normal) && Math.abs(normal[1]) < 0.5) return "facade";
  }
  return null;
}

/**
 * UV-koordinaatit kasvon kärjille (tasoprojektio maailman
 * koordinaateista, laatan mitat textures-moduulista).
 * Palauttaa [u0,v0,u1,v1,u2,v2] tai null, jos ei kuviota.
 */
export function uvForFace(face, texture, normal) {
  if (!texture || !Array.isArray(face?.v) || face.v.length !== 3) return null;
  if (texture === "cobble") {
    const t = SENATINTORI_TEXTURE_TILES.cobble.tileMeters;
    return face.v.flatMap((p) => [p[0] / t, p[2] / t]);
  }
  if (texture === "slab") {
    const { tileMetersX, tileMetersZ } = SENATINTORI_TEXTURE_TILES.slab;
    return face.v.flatMap((p) => [p[0] / tileMetersX, p[2] / tileMetersZ]);
  }
  if (texture === "facade") {
    const { tileMetersX, tileMetersY } = SENATINTORI_TEXTURE_TILES.facade;
    const alongZ = Array.isArray(normal) && Math.abs(normal[0]) >= Math.abs(normal[2]);
    return face.v.flatMap((p) => [(alongZ ? p[2] : p[0]) / tileMetersX, p[1] / tileMetersY]);
  }
  if (texture === "church-facade") {
    const { tileMetersX, tileMetersY } = SENATINTORI_TEXTURE_TILES["church-facade"];
    const alongZ = Array.isArray(normal) && Math.abs(normal[0]) >= Math.abs(normal[2]);
    return face.v.flatMap((p) => [(alongZ ? p[2] : p[0]) / tileMetersX, p[1] / tileMetersY]);
  }
  if (texture === "terrace") {
    const t = SENATINTORI_TEXTURE_TILES.terrace.tileMeters;
    if (Array.isArray(normal) && Math.abs(normal[1]) > 0.5) {
      return face.v.flatMap((p) => [p[0] / t, p[2] / t]);
    }
    const alongZ = Array.isArray(normal) && Math.abs(normal[0]) >= Math.abs(normal[2]);
    return face.v.flatMap((p) => [(alongZ ? p[2] : p[0]) / t, p[1] / t]);
  }
  if (texture === "copper") {
    const t = SENATINTORI_TEXTURE_TILES.copper.tileMeters;
    return face.v.flatMap((p) => [p[0] / t, p[2] / t]);
  }
  if (texture === "granite") {
    const t = SENATINTORI_TEXTURE_TILES.granite.tileMeters;
    if (Array.isArray(normal) && Math.abs(normal[1]) > 0.5) {
      return face.v.flatMap((p) => [p[0] / t, p[2] / t]);
    }
    const alongZ = Array.isArray(normal) && Math.abs(normal[0]) >= Math.abs(normal[2]);
    return face.v.flatMap((p) => [(alongZ ? p[2] : p[0]) / t, p[1] / t]);
  }
  return null;
}

/**
 * Materiaalin esitystiedot erälle (demo käyttää tätä, ei arvaa).
 * backFaceCulling on aina false: kirjaston rungot ovat ulospäin
 * suunnattuja, mutta kamera pääsee kiertäessään rakennuksen
 * sisään/vastaan seinää (ArcRotate-säde 60 m), jolloin
 * yksipuolinen seinä katoaisi sisältä katsottuna — lähimmän
 * seinän on näkyttävä aina (korjauskierros kohta 5).
 */
export function karttapohjaMaterialSpec(bucket) {
  return Object.freeze({
    diffuseColor: bucket.color.slice(),
    colorHex: bucket.colorHex,
    specularColor: [0.18, 0.18, 0.18],
    specularPower: 36,
    backFaceCulling: false,
    texture: bucket.texture || null,
    ground: !!bucket.ground,
  });
}

// Maan osat (kirjaston GROUND_KINDS): näiden erät saavat
// emissiivisen pohjan; asfaltti jää tarkoituksella tummaksi,
// joten 'street' on mukana vain, kun sen väri on maan väri —
// käytännössä erottelu tehdään kindin, ei värin, perusteella.
export const KARTTAPOHJA_GROUND_KINDS = Object.freeze(new Set([
  "terrain", "ground", "plaza-slab", "park", "step",
]));

function normalOf(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return len === 0 ? null : [nx / len, ny / len, nz / len];
}

function colorKey(c) {
  return c.map((v) => Math.round(v * 255)).join(",");
}

function rgbToHex(c) {
  return "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
}

/**
 * Ryhmittele kirjaston kasvot eriksi.
 * @param {Array|object} facesOrWorld kasvotaulukko (faces()) tai maailma (createSenatintori()).
 * @param {object} options { detailKinds?: string[] } — LOD-lajit (kirjaston loading().detailKinds).
 */
export function batchLibraryFaces(facesOrWorld, options = {}) {
  const faces = Array.isArray(facesOrWorld) ? facesOrWorld : facesOrWorld.faces();
  const detailKinds = new Set(options.detailKinds || []);
  const excludedKinds = new Set(options.excludedKinds || KARTTAPOHJA_EXCLUDED_KINDS);
  const buckets = new Map();
  const bucketList = [];
  let skippedDegenerate = 0;
  let skippedExcluded = 0;
  let triangleCount = 0;

  function bucketFor(face, isGround, texture) {
    const key = `${colorKey(face.c)}|${isGround ? "ground" : "surface"}|${face.chunk || "always"}|${texture || "flat"}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.vertexCount + 3 > MAX_BUCKET_VERTICES) {
      bucket = {
        key,
        color: face.c.slice(),
        colorHex: rgbToHex(face.c),
        ground: isGround,
        chunk: face.chunk || "always",
        texture: texture || null,
        positions: [],
        normals: [],
        uvs: [],
        indices: [],
        vertexCount: 0,
        triangleCount: 0,
        kinds: new Set(),
        detailOnly: true,
      };
      buckets.set(key, bucket);
      bucketList.push(bucket);
    }
    return bucket;
  }

  for (const face of faces) {
    // Näkymästä pois jätetyt lajit (esim. kristallit): data jää
    // kirjastoon, mutta näkymään ei asenneta yhtään niiden kasvoa.
    if (excludedKinds.has(face.kind)) { skippedExcluded++; continue; }
    const n = normalOf(face.v[0], face.v[1], face.v[2]);
    if (n === null) { skippedDegenerate++; continue; }
    const isGround = KARTTAPOHJA_GROUND_KINDS.has(face.kind);
    const texture = textureKindForFace(face, n);
    const bucket = bucketFor(face, isGround, texture);
    const base = bucket.vertexCount;
    const uv = uvForFace(face, texture, n);
    for (let i = 0; i < face.v.length; i++) {
      const p = face.v[i];
      bucket.positions.push(p[0], p[1], p[2]);
      bucket.normals.push(n[0], n[1], n[2]);
      if (uv) bucket.uvs.push(uv[i * 2], uv[i * 2 + 1]);
      else bucket.uvs.push(0, 0);
    }
    bucket.indices.push(base, base + 1, base + 2);
    bucket.vertexCount += 3;
    bucket.triangleCount++;
    bucket.kinds.add(face.kind);
    if (!detailKinds.has(face.kind)) bucket.detailOnly = false;
    triangleCount++;
  }

  const list = bucketList.map((b) => Object.freeze({
    ...b,
    kinds: Object.freeze([...b.kinds].sort()),
    positions: Object.freeze(b.positions),
    normals: Object.freeze(b.normals),
    uvs: Object.freeze(b.uvs),
    indices: Object.freeze(b.indices),
  }));
  return Object.freeze({
    buckets: list,
    triangleCount,
    skippedDegenerate,
    skippedExcluded,
    vertexCount: list.reduce((n, b) => n + b.vertexCount, 0),
  });
}

/** Yhteenveto eristä (status-riviä ja testejä varten). */
export function describeBatches(batched) {
  const byChunk = {};
  for (const b of batched.buckets) {
    byChunk[b.chunk] = (byChunk[b.chunk] || 0) + 1;
  }
  return Object.freeze({
    meshCount: batched.buckets.length,
    triangleCount: batched.triangleCount,
    vertexCount: batched.vertexCount,
    skippedDegenerate: batched.skippedDegenerate,
    skippedExcluded: batched.skippedExcluded || 0,
    groundMeshCount: batched.buckets.filter((b) => b.ground).length,
    detailOnlyMeshCount: batched.buckets.filter((b) => b.detailOnly).length,
    texturedMeshCount: batched.buckets.filter((b) => b.texture).length,
    bucketsByChunk: Object.freeze(byChunk),
    maxVerticesPerMesh: Math.max(0, ...batched.buckets.map((b) => b.vertexCount)),
  });
}

/**
 * Babylon ArcRotateCamera -parametrit (alpha/beta/radius) kameran
 * paikasta + kohteesta. Puhdas matematiikka, testattavissa Nodessa.
 * Babylon: pos = target + r*(cos(alpha)*sin(beta), cos(beta), sin(alpha)*sin(beta)).
 */
export function cameraArcParams(position, target) {
  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];
  const radius = Math.hypot(dx, dy, dz);
  if (radius === 0) throw new TypeError("cameraArcParams: camera position must differ from target");
  return Object.freeze({
    alpha: Math.atan2(dz, dx),
    beta: Math.acos(Math.max(-1, Math.min(1, dy / radius))),
    radius,
    target: target.slice(),
  });
}

export function createKarttapohjaBatches(options) {
  const world = createSenatintori(options);
  const batched = batchLibraryFaces(world, { detailKinds: world.loading().detailKinds });
  return Object.freeze({ world, batched, summary: describeBatches(batched) });
}
