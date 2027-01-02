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
export const KARTTAPOHJA_EXCLUDED_KINDS = Object.freeze(new Set(["crystal", "clock-hand"]));

/**
 * Nosturin kääntyvä yläosa (Mika 2026-12-19: "se nostin pitäisi
 * saada kääntymään"): masto pysyy, mutta kaikki sen yläpuolella
 * oleva — ohjaamo (kehikko + lasit + ovi + sisustus), puomi,
 * vastapuomi, vastapaino, huippu + vetotangot, vaijerit, koukku,
 * kuorma ja puomin työvalo — kääntyy yhtenä kokonaisuutena
 * maston pystyakselin ympäri. Nämä osat jätetään värieristä
 * pois ja asennetaan omina mesheinään kääntyvän TransformNode-
 * solmun alle (demo); muuten ne sulautuisivat värieriin eikä
 * niitä voisi kääntää erikseen.
 * Kiinteät: masto, jalusta, kyltti, tikkaat + kiinnikkeet,
 * tasanne + tuet, maston työvalot (0, 1).
 */
export function isCraneTopSourceId(sourceId) {
  if (typeof sourceId !== "string") return false;
  const id = sourceId.replace(/^senatintori:/, "");
  return id === "square:crane:jib-truss"
    || id === "square:crane:counter-jib-truss"
    || id === "square:crane:counterweight"
    || id === "square:crane:apex"
    || id === "square:crane:cable" || id === "square:crane:cable-2" || id === "square:crane:cable-3"
    || id === "square:crane:trolley"
    || id === "square:crane:hook" || id === "square:crane:load"
    || /^square:crane:work-light:[2-9]$/.test(id) // puomin työvalot (0–1 ovat mastossa, kiinteät)
    || id.startsWith("square:crane:cab:");
}

export function craneTopSourceIds(world) {
  return world.objects().map((o) => o.sourceId).filter(isCraneTopSourceId);
}

/**
 * Karusellin pyörivä osa (kehityskierros 1, Mika 2026-12-23
 * 20:46: "karuselli herää henkiin" — jokainen palautettu
 * kristalli nopeuttaa pyörimistä): pylväät, hevoset, vanne ja
 * katto pyörivät keskiakselin (14,94, 10,94) ympäri; lava ja
 * keskipylväs pysyvät (kiinteä perusta). Nämä osat jätetään
 * värieristä pois ja asennetaan omina mesheinään pyörivän
 * TransformNode-solmun alle (demo), kuten nosturin yläosa.
 */
export function isCarouselSpinSourceId(sourceId) {
  if (typeof sourceId !== "string") return false;
  const id = sourceId.replace(/^senatintori:/, "");
  return id === "square:carousel:rim"
    || id === "square:carousel:roof"
    || /^square:carousel:pole:\d+$/.test(id)
    || /^square:carousel:horse:\d+$/.test(id);
}

export function carouselSpinSourceIds(world) {
  return world.objects().map((o) => o.sourceId).filter(isCarouselSpinSourceId);
}

/** Karusellin keskiakseli (pylväiden ympyrän keskipiste,
 *  johdettu datasta: pylväät x 11,94..17,94, z 7,94..13,94). */
export const SENATINTORI_KARUSELLI_KESKIPISTE = Object.freeze({ x: 14.94, z: 10.94 });

/**
 * Tekstuurilaji kasvolle (senatintori-textures01.mjs).
 * - mukulakivi: maa (terrain/ground), laatta 4 m.
 * - ruudukkokiveys: torin laatta (plaza-slab), laatta 9,5×62/7 m.
 * - julkisivu: rakennusten pystyseinät (building/fill-block),
 *   laatta 16×8 m; katot saavat oman kuvionsa (alla).
 * - katto: harjakatot/päädyt (pediment/mansard-roof/dormer),
 *   laatta 8×4 m, seisomasaumat — katot olivat aiemmin
 *   litteitä (korjauskierros 4).
 * - kirkko (chunk "kirkko", korjauskierros 3): kupolit
 *   patinoitua kuparia, portaat graniittia, terassin
 *   vaakapinnat terassikiveystä, pystyseinät kirkon
 *   julkisivua (valkoinen rappaus, ei maalattua
 *   ikkunaruudukkoa — ikkunat ovat geometriaa).
 * Muut lajit: null (litteä väri, ei UV-kuviota).
 */
const ROOF_KINDS = new Set(["mansard-roof", "dormer"]);
// Korjauskierros 7, kohta 2: "pediment" (päätykolmio / kirkon
// katot) EI saa kattotekstuuria — sen säännöllinen saumaverkko
// (0,5 m pysty- + 2 m vaakasaumat) luki ruudukkona päädyssä ja
// vihreällä katolla. Pediment jää tasaväriseksi, sileäksi
// pinnaksi (textureKindForFace palauttaa null).

export function textureKindForFace(face, normal) {
  if (!face || typeof face.kind !== "string") return null;
  if (ROOF_KINDS.has(face.kind)) return "roof";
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
  if (texture === "roof") {
    const { tileMetersX, tileMetersY } = SENATINTORI_TEXTURE_TILES.roof;
    const alongZ = Array.isArray(normal) && Math.abs(normal[0]) >= Math.abs(normal[2]);
    return face.v.flatMap((p) => [(alongZ ? p[2] : p[0]) / tileMetersX, p[1] / tileMetersY]);
  }
  return null;
}

/**
 * Materiaalin esitystiedot erälle (demo käyttää tätä, ei arvaa).
 * backFaceCulling on true VAIN maa-erillä: kirjaston rungot
 * ovat ulospäin suunnattuja, mutta kamera pääsee kiertäessään
 * rakennuksen sisään/vastaan seinää (ArcRotate-säde 60 m), jolloin
 * yksipuolinen seinä katoaisi sisältä katsottuna — lähimmän
 * seinän on näkyttävä aina (korjauskierros 6, kohta 6).
 * Maa-erät (maasto/maa/laatta/portaat: isoja, aina ylhäältä katsottuja
 * tasoja) ovat poikkeus (korjauskierros 4, FPS): kaksipuolinen
 * maa rasteroi jokaisen pikselin kahteen kertaan, ja torin
 * päällä on kolme päällekkäistä maakerrosta (maasto + maapohja
 * + laatta) — culling puolittaa maan täyttökustannuksen.
 * Kamera ei pääse maan alle (beta-raja 1,45), joten maan
 * takapinta ei koskaan näy.
 * VAROITUS: tässä oli kierroksella 6 käänteinen virhe
 * (`!bucket.ground`): maa oli kaksipuolinen (turhaa työtä)
 * ja kaikki seinät yksipuolisia (katosivat sisältä) — testi
 * lukitsee nyt oikean suunnan.
 */
export function karttapohjaMaterialSpec(bucket) {
  // Lasi (ohjaamon ikkunat, Mika 2026-12-18): erä on lasia vain,
  // jos JOKAINEN sen laji on "glass" — sama puhtausvaatimus kuin
  // yöllä hehkuvilla valoerillä; sekaisin oleva erä ei saa
  // läpinäkyvyyttä. Lasi on kiiltävämpää kuin muut pinnat.
  const glass = (bucket.kinds || []).length > 0 && (bucket.kinds || []).every((k) => k === "glass");
  // Märkä kivi (Mika 2026-12-19, yökuvat: märkä mukulakivi
  // heijastaa valoa): kivipintainen maa (mukulakivi, torin
  // laatta, graniittiportaat) on kiiltävä — aurinko/kuuvalo
  // tekee siihen kiillon. Nurmikko (park) jää mattapintaiseksi.
  const wetGround = !!bucket.ground && (bucket.kinds || []).length > 0
    && (bucket.kinds || []).every((k) => k === "terrain" || k === "ground" || k === "plaza-slab" || k === "step");
  const glossy = glass || wetGround;
  return Object.freeze({
    diffuseColor: bucket.color.slice(),
    colorHex: bucket.colorHex,
    specularColor: glossy ? [0.5, 0.5, 0.5] : [0.18, 0.18, 0.18],
    specularPower: glossy ? 64 : 36,
    alpha: glass ? 0.3 : 1,
    backFaceCulling: !!bucket.ground,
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

// Maanpinnan lajit, jotka Kaivurin muokattava kenttä korvaa
// pelisivulla (games/senatintori-kentta01.mjs): näiden kasvot
// jätetään eristä pois kentän suorakaiteen alueelta, jotta
// korkeuskenttä ON maanpinta siinä eikä z-taistele kirjaston
// kanssa. Portaat ("step") ja puisto ("park") EIVÄT kuulu
// tähän: portaat ovat 3D-rakenne kentän päällä. Pohjalevy
// ("ground") KUULUU tähän 2027-01-02 lähtien (Mika: kuopan
// täytyy näyttää kuopalta): ennen levy jäi kuoppien pohjaksi
// ja rajoitti näkyvän syvyyden 0,12 metriin, vaikka data
// kaivautuu 0,88 metriin — nyt kuoppa näyttää todellisen
// syvyytensä. (Näytteistys games/senatintori-kentta01.mjs:ssä
// ei ota levyä mukaan: sen alla kenttä pysyy 0,06 m:ssä.)
export const KARTTAPOHJA_KENTTA_GROUND_KINDS = Object.freeze(new Set([
  "terrain", "plaza-slab", "street", "ground",
]));

function normalOf(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return len === 0 ? null : [nx / len, ny / len, nz / len];
}

// Kaarevat lajit, joiden kärkinormaalit tasoitetaan (korjauskierros 5,
// kohta 7): litteä kasvonormaali teki 24-lohkoisesta pylväästäkin
// tasaisen suorakaiteen — jokainen sivutahko sai yhden normaalin,
// eikä valo liukunut pinnan yli lainkaan. Tasoitettu normaali on
// pinnan säteen suunta kärjen kohdalla, joten sylinteri/kupoli/
// pallo varjostuu liukuvasti ja lukee pyöreänä.
// - Lieriölajit ("column", "drum"): säde xz-tasossa, vain
//   sivukasvoille (|n.y| < 0,5) — kannet pysyvät litteinä.
// - Pallolajit ("dome", "sphere", "park-tree", "tree-canopy",
//   "light-sphere", "tree-glow"): säde osan keskipisteestä;
//   kupolilla keskipiste on alareunassa (pallon keskipiste),
//   muilla rajojen keskellä. Neliölieröt (patsaan 4-lohkoinen
//   pylväs, kind "statue-plinth") ja kartiot jätetään litteiksi.
// partBounds: Map sourceId -> { bounds: { min, max } } (maailman
// objects():sta); ilman sitä palautetaan null (litteä käytös).
export const SMOOTH_NORMAL_CYLINDER_KINDS = Object.freeze(new Set(["column", "drum"]));
export const SMOOTH_NORMAL_SPHERE_KINDS = Object.freeze(new Set([
  "dome", "sphere", "park-tree", "tree-canopy", "light-sphere", "tree-glow",
]));

export function smoothVertexNormals(face, flatNormal, partBounds) {
  if (!face || !Array.isArray(face.v) || face.v.length !== 3 || !partBounds) return null;
  const part = partBounds.get?.(face.sourceId);
  if (!part?.bounds?.min || !part?.bounds?.max) return null;
  const { min, max } = part.bounds;
  const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
  const unit = (d, fallback) => {
    const len = Math.hypot(d[0], d[1], d[2]);
    return len < 1e-9 ? fallback : [d[0] / len, d[1] / len, d[2] / len];
  };
  if (SMOOTH_NORMAL_CYLINDER_KINDS.has(face.kind)) {
    if (!Array.isArray(flatNormal) || Math.abs(flatNormal[1]) >= 0.5) return null;
    // Korjauskierros 7, kohta 3: säilytä tasaisen normaalin
    // y-komponentti (frustumin — kapiteelin/jalustan — kallistus):
    // puhtaasti vaakasuora sileä normaali vääristi kaltevat
    // pinnat ja söi pyöreyden. n = [rx·k, ny, rz·k], missä
    // (rx,rz) on yksikkösäteissuunta ja k = sqrt(1−ny²).
    const ny = flatNormal[1];
    const k = Math.sqrt(Math.max(0, 1 - ny * ny));
    return face.v.map((p) => {
      const rx = p[0] - cx, rz = p[2] - cz;
      const rl = Math.hypot(rx, rz);
      if (rl < 1e-9) return flatNormal;
      return [rx / rl * k, ny, rz / rl * k];
    });
  }
  if (SMOOTH_NORMAL_SPHERE_KINDS.has(face.kind)) {
    const cy0 = face.kind === "dome" ? min[1] : (min[1] + max[1]) / 2;
    return face.v.map((p) => unit([p[0] - cx, p[1] - cy0, p[2] - cz], flatNormal));
  }
  return null;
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
  // Kaivurin kenttä: maanpinnan kasvot pois kentän suorakaiteen
  // alueelta (keskipisteen mukaan — kentän reunat on mitattu
  // katujen väliin, joten yksikään kasvo ei jää osittain päälle;
  // ks. senatintori-kentta01.mjs). Muut lajit (rakennukset,
  // rata, kojut, portaat) jäävät kentän päälle.
  const excludedGroundRect = options.excludedGroundRect || null;
  let skippedGroundRect = 0;
  // Osien rajat tasaisille normaaleille (korjauskierros 5, kohta 7):
  // Kääntyvän nosturin yläosan kasvot (isCraneTopSourceId): ne
  // asennetaan omina mesheinään (demo), eivät värieriin.
  const excludedSourceIds = new Set(options.excludedSourceIds || []);
  let skippedSourceIds = 0;
  // Osien rajat tasaisille normaaleille (korjauskierros 5, kohta 7):
  // maailmasta (objects()) tai suoraan options.partBoundsina.
  // Pelkällä kasvotaulukolla ei ole osatietoa -> litteät normaalit.
  let partBounds = options.partBounds || null;
  if (!partBounds && facesOrWorld && typeof facesOrWorld.objects === "function") {
    partBounds = new Map(facesOrWorld.objects().map((o) => [o.sourceId, o]));
  }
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
    if (excludedSourceIds.has(face.sourceId)) { skippedSourceIds++; continue; }
    if (excludedGroundRect && KARTTAPOHJA_KENTTA_GROUND_KINDS.has(face.kind)) {
      let cx = 0, cz = 0;
      for (const p of face.v) { cx += p[0]; cz += p[2]; }
      cx /= face.v.length; cz /= face.v.length;
      if (cx >= excludedGroundRect.x0 && cx <= excludedGroundRect.x1
        && cz >= excludedGroundRect.z0 && cz <= excludedGroundRect.z1) {
        skippedGroundRect++;
        continue;
      }
    }
    const n = normalOf(face.v[0], face.v[1], face.v[2]);
    if (n === null) { skippedDegenerate++; continue; }
    const isGround = KARTTAPOHJA_GROUND_KINDS.has(face.kind);
    const texture = textureKindForFace(face, n);
    const bucket = bucketFor(face, isGround, texture);
    const base = bucket.vertexCount;
    const uv = uvForFace(face, texture, n);
    // Kaarevilla lajeilla kärkinormaalit tasoitetaan (pylväs/
    // kupoli/pallo varjostuu liukuvasti); muuten litteä
    // kasvonormaali joka kärjelle, kuten ennenkin.
    const smooth = smoothVertexNormals(face, n, partBounds);
    for (let i = 0; i < face.v.length; i++) {
      const p = face.v[i];
      bucket.positions.push(p[0], p[1], p[2]);
      const vn = smooth ? smooth[i] : n;
      bucket.normals.push(vn[0], vn[1], vn[2]);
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
    skippedSourceIds,
    skippedGroundRect,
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
    skippedSourceIds: batched.skippedSourceIds || 0,
    groundMeshCount: batched.buckets.filter((b) => b.ground).length,
    detailOnlyMeshCount: batched.buckets.filter((b) => b.detailOnly).length,
    texturedMeshCount: batched.buckets.filter((b) => b.texture).length,
    bucketsByChunk: Object.freeze(byChunk),
    maxVerticesPerMesh: Math.max(0, ...batched.buckets.map((b) => b.vertexCount)),
  });
}

/**
 * Tuomiokirkon kellon viisarit (korjauskierros 6, kohta 5).
 * Viisarit seuraavat KOHTAUKSEN kellonaikaa (day-night hour),
 * eivät seinäkelloa: kohtauksen aurinko/taivas seuraavat
 * samaa tuntia, joten kellotaulun on näytettävä samaa aikaa
 * kuin valaistus — muuten kello (esim. 08:54) ja keskipäivän
 * aurinko olisivat eri mieltä. Liukusäädin asettaa ajan,
 * kierto liikuttaa viisareita sen mukana.
 * Kulmat mitataan myötäpäivään 12:sta (radiaaneina),
 * katsottuna taulun edestä (etelästä): 12 = +y, 3 = +x.
 * Suunta (x, y) taulun tasossa = (sin kulma, cos kulma).
 * Babylonissa +y-osoittavan viisarin kierto z-akselin
 * ympäri on -kulma (positiivinen z-kierto on
 * vastapäivään edestä katsottuna).
 * Mitat vastaavat presetin staattista 10:10-asentoa
 * (tuntiviisari 0,78 m, minuuttiviisari 1,21 m), jotta
 * taulu ei muutu kun viisarit alkavat liikkua.
 */
export const SENATINTORI_CLOCK_HANDS = Object.freeze({
  hour: Object.freeze({ length: 0.78, width: 0.14 }),
  minute: Object.freeze({ length: 1.21, width: 0.1 }),
  depth: 0.06,
});

export function clockHandAngles(hour) {
  if (!Number.isFinite(hour)) throw new TypeError("clockHandAngles: hour must be finite");
  // Korjauskierros 7, kohta 4: selkeä kanoninen muoto (tunti +
  // minuutti/60, nollakohta 12 ylhäällä, myötäpäivään):
  // h=24 → 0 ja negatiiviset hoidetaan oikealla modulolla.
  const h = ((hour % 24) + 24) % 24;
  const minute = (h % 1) * 60;
  const hour12 = Math.floor(h) % 12;
  const minuteAngle = (minute / 60) * Math.PI * 2;
  const hourAngle = ((hour12 + minute / 60) / 12) * Math.PI * 2;
  return Object.freeze({ hourAngle, minuteAngle });
}

export function clockHandDirection(angle) {
  return Object.freeze([Math.sin(angle), Math.cos(angle)]);
}

export function clockHandRotationZ(angle) {
  return -angle;
}

/**
 * Kellotaulun kehys ulospäin osoittavasta (vaakasuorasta)
 * normaalista. right = up × n on taulun "oikea" ulkopuolelta
 * katsottuna (ei peilikuva), yaw = atan2(nx, nz) on Babylonin
 * RotationYawPitchRoll-kulma, joka kääntää paikallisen +z:n
 * normaaliksi. Korjauskierros 7, kohta 6: neljä taulua.
 */
export function clockFaceFrame(normal) {
  const [nx, , nz] = normal;
  const len = Math.hypot(nx, nz);
  if (len < 1e-9) throw new TypeError("clockFaceFrame: normal must be horizontal");
  const n = Object.freeze([nx / len, 0, nz / len]);
  // up × n = (nz, 0, −nx): etelä +x, itä −z, pohjoinen −x, länsi +z.
  // +0 siivoaa −0:n (deepEqual erottaa −0:n ja 0:n).
  return Object.freeze({
    normal: n,
    right: Object.freeze([n[2] + 0, 0, -n[0] + 0]),
    yaw: Math.atan2(n[0], n[2]),
  });
}

/**
 * Viisarin suunta maailmassa taulun kehyksessä:
 * right·sin(kulma) + up·cos(kulma) (12 = ylös, 3 = oikealle).
 */
export function clockHandWorldDirection(angle, normal) {
  const { right } = clockFaceFrame(normal);
  return Object.freeze([
    right[0] * Math.sin(angle), Math.cos(angle), right[2] * Math.sin(angle),
  ]);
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

/**
 * Palauta ArcRotate-kamera ensilatauksen poseen TÄYSIN
 * (korjauskierros 4, kohta 4): pelkkä alpha/beta/radius/target
 * -asetus ei riittänyt — Babylonin _checkInputs lisää joka
 * ruudulla inertia-offsetit (inertialAlpha/Beta/RadiusOffset,
 * inertialPanningX/Y) asetettujen arvojen päälle, ja kesken
 * oleva interpolaatio (_isInterpolating) kirjoittaa ne yhä
 * takaisin kohti vanhaa maaliaan. Hitaalla FPS:llä (5–6)
 * inertia vaimenee vasta kymmenissä ruuduissa, joten kamera
 * näytti jäävän vanhaan näkymään vielä 5 s jälkeenkin.
 * Tämä nollaa inertian + pysäyttää interpolaation ENNEN
 * posen asetusta, ja kohde muokataan paikallaan (target on
 * Babylonissa Vector3, jonka muut lukijat jakavat — uuden
 * olion sijoitus rikkoisi sen). Puhdas apuri: kamera on
 * ankka-tyyppinen (alpha/beta/radius/target + valinnaiset
 * stopInterpolation/setTarget), joten se on testattavissa
 * Nodessa vale-kameralla.
 */
export function resetKarttapohjaCamera(camera, position, target) {
  if (!camera || typeof camera !== "object") throw new TypeError("resetKarttapohjaCamera: camera required");
  const params = cameraArcParams(position, target);
  if (typeof camera.stopInterpolation === "function") camera.stopInterpolation();
  camera.inertialAlphaOffset = 0;
  camera.inertialBetaOffset = 0;
  camera.inertialRadiusOffset = 0;
  camera.inertialPanningX = 0;
  camera.inertialPanningY = 0;
  camera.alpha = params.alpha;
  camera.beta = params.beta;
  camera.radius = params.radius;
  if (camera.target && typeof camera.target === "object") {
    camera.target.x = params.target[0];
    camera.target.y = params.target[1];
    camera.target.z = params.target[2];
  } else {
    camera.target = { x: params.target[0], y: params.target[1], z: params.target[2] };
  }
  // setTarget samoilla arvoilla (allowSamePosition + cloneAlphaBetaRadius):
  // EI saa kutsua ilman cloneAlphaBetaRadiusia — setTarget kutsuisi
  // rebuildAnglesAndRadiusia, joka laskisi alpha/beta/radiusin VANHASTA
  // kameran paikasta + uudesta kohteesta ja kumoaisi juuri asetetun
  // posen (sama ansa kuin vanhassa setCameraTo-koodissa, jossa
  // target asetettiin ensin ja kulmat vasta sen jälkeen — järjestys
  // pelasti sen siellä, tässä ei pelastaisi).
  if (typeof camera.setTarget === "function") camera.setTarget(camera.target, false, true, true);
  return Object.freeze({
    alpha: params.alpha, beta: params.beta, radius: params.radius,
    target: params.target.slice(),
  });
}

export function createKarttapohjaBatches(options) {
  const world = createSenatintori(options);
  // excludeCraneTop: kääntyvän nosturin yläosan kasvot pois
  // värieristä (demo asentaa ne omina mesheinään). Palautetaan
  // myös yläosan osien id:t, jotta demo löytää niiden kasvot.
  const craneTopIds = options?.excludeCraneTop ? craneTopSourceIds(world) : [];
  // excludeCarousel (kehityskierros 1): karusellin pyörivän
  // osan kasvot pois värieristä (demo asentaa ne pyörivän
  // solmun alle); lava + keskipylväs jäävät värieriin.
  const carouselIds = options?.excludeCarousel ? carouselSpinSourceIds(world) : [];
  const batched = batchLibraryFaces(world, {
    detailKinds: world.loading().detailKinds,
    excludedSourceIds: [...craneTopIds, ...carouselIds],
    excludedGroundRect: options?.excludedGroundRect || null,
  });
  return Object.freeze({ world, batched, summary: describeBatches(batched), craneTopIds, carouselIds });
}
