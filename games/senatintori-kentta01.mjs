// Taikurin Kaivurin muokattava kenttä pelisivulla (2026-12-31):
// koko aukion avoin maa on yksi korkeuskenttä — ei yhtä 8×8 m
// laikkua. Korkeudet alustetaan kirjaston maan korkeuksista
// (terrain / plaza-slab / street -lajit), ei tasaisena kenttänä:
// aukiolla on pieniä korkeuseroja (0–0,07 m) ja laattojen reunat.
// Kaivu on sallittu KAIKKIALLA kentällä — myös rakennusten,
// ratikkaradan, kojujen ja portaiden alta (Mika 2026-12-31 18:11:
// "jossain vaiheessa tullaan gravitaatioon" — romahdus-/
// painovoimafysiikka on myöhempi vaihe, tässä työssä kaivettu maa
// vain madaltuu myös niiden alta, eikä mitään tuentatarkistusta
// tehdä). Tässä moduulissa ei ole kaivurajoitusta eikä
// tukentamaskia lainkaan.
//
// Puhdas moduuli (ei Babylon-riippuvuutta): korkeuksien näytteistys
// kirjastodatasta, bilineaarinen korkeus, kaivun matematiikka ja
// nousutarkistus. Pelisivu (main-karttapohja-demo.mjs) rakentaa
// näistä Babylon-meshin ja kytkee ajoneuvon + ohjaimet.
//
// Kenttä: x -115..115, z -94..48 (230×142 m), 1 m ruudukko —
// 231×143 = 33 033 kärkeä (vertailu: hiekkalaatikon 100×100 m /
// 0,5 m ruudukko on 201×201 = 40 401 kärkeä). Ruudukko on 1 m,
// koska 0,5 m tekisi 461×285 = 131 385 kärkeä (3,3× hiekkalaatikko;
// normaalien uudelleenlasku joka kaivulla olisi liian hidas
// puhelimella). Etukauhan leikkaussäde on 1,30×0,78 m, joten
// 1 m ruudukko riittää: leikkaus koskettaa 3–6 kärkeä ja
// painotus (1-d)² tekee kuopasta liukuvan.
//
// Z-taistelu kirjaston maan kanssa: kentän alueelta piilotetaan
// kirjaston maanpinta (terrain / plaza-slab / street -lajien
// kasvot, joiden keskipiste on kentässä — adapterin
// excludedGroundRect) ja korkeuskenttä ON maanpinta siinä.
// Pohjalevy (laji "ground", y -0,18..-0,06) on piilotettu
// kentän alta 2027-01-02 lähtien (adapterin
// KARTTAPOHJA_KENTTA_GROUND_KINDS): ennen se jäi kuoppien
// pohjaksi ja rajoitti kaivun NÄKYVÄÄ syvyyttä ~0,12 metriin,
// nyt kuoppa näyttää todellisen syvyytensä (etukauha 0,88 m).
// Portaat, ratikkarata, kojut, rakennukset ja karuselli/patsas
// jäävät kirjastogeometriaksi korkeuskentän päälle.

// Kentän suorakaide (maailmakoordinaatit, x itä, z pohjoinen-
// etelä; z kasvaa etelään). Reunat on asetettu katujen
// jalkakäytävien väliin, jotta yksikään katukasvo ei jää
// osittain kentän päälle (mitattu kirjastodatasta 2026-12-31:
// Aleksanterinkadun eteläinen jalkakäytävä z 49..52, Marian/
// Snellmaninkadun jalkakäytävät x ±116..118 — kenttä päättyy
// z 48 ja x ±115, joten päällekkäisyyttä ei ole).
export const KAIVURI_KENTTA_RECT = Object.freeze({ x0: -115, x1: 115, z0: -94, z1: 48 });
export const KAIVURI_KENTTA_STEP_M = 1;
// Kentän nimelliskorkeus (WIZARD_GROUND_Y pelisivulla): paikalliset
// korkeudet tallennetaan tämän suhteen (0 = koskematon pinta).
export const KAIVURI_KENTTA_BASE_Y = 0.06;
// Maanpinnan lajit, joista kentän korkeus näytteistetään — samat
// lajit, jotka adapteri piilottaa kentän alueelta.
export const KAIVURI_KENTTA_GROUND_KINDS = Object.freeze(["terrain", "plaza-slab", "street"]);
// Koneen pysäköinti: aukion eteläosan avoin kenttä, keula
// pohjoiseen (yaw π, etukauha kohti torin keskustaa). Vapaat
// välit mitattu kirjastodatasta 2026-12-31: ratikkasilmukkaan
// 12 m, lähimpään kojuun 8 m, lähimpään kristalliin 40 m,
// taikurin aloituspisteeseen (20, 46) 82 m, karuselliin 78 m.
export const KAIVURI_PARK = Object.freeze({ x: -60, z: 28, yaw: Math.PI });
// Kauko-ohjauksen kantama (Mika 2026-12-31 18:55: "Ei
// ohjaamossa, vaan vieressä, se laite on kauko-ohjattava
// 30 metriä riittää että taikuri saa ohjaimet"): taikuri
// seisoo koneen vieressä jalassa, eikä mene ohjaamoon
// lainkaan — ohjaimet ovat käytössä 30 m säteellä koneesta.
export const KAIVURI_REMOTE_RANGE_M = 30;
// Maafysiikka (hiekkalaatikko / Raksa, etukauha): kapasiteetti,
// leikkaus ja kippauskulma sellaisenaan.
export const KAIVURI_SOIL_CAPACITY_FRONT_M3 = 7.8;
export const KAIVURI_SOIL_BITE_MAX_M = 0.055;
export const KAIVURI_SOIL_MAX_DEPTH_FRONT_M = 0.88;
export const KAIVURI_SOIL_BITE_WIDTH_FRONT_M = 2.46;
export const KAIVURI_SOIL_BITE_RADIUS_X_M = 1.3;
export const KAIVURI_SOIL_BITE_RADIUS_Z_M = 0.78;
export const KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD = 0.34;
// Maafysiikka (hiekkalaatikko / Raksa, takakauha): kapeampi
// kauha kuin etukauha (0,90 m leveä, 0,68 m syvä, täyttö 0,82;
// kippaus diggerBucket + rototiltTilt, raja 0,30 rad).
export const KAIVURI_SOIL_CAPACITY_REAR_M3 = 2.8;
export const KAIVURI_SOIL_MAX_DEPTH_REAR_M = 0.68;
export const KAIVURI_SOIL_BITE_WIDTH_REAR_M = 0.90;
export const KAIVURI_SOIL_BITE_RADIUS_X_REAR_M = 0.52;
export const KAIVURI_SOIL_BITE_RADIUS_Z_REAR_M = 0.48;
export const KAIVURI_SOIL_BITE_FILL_REAR = 0.82;
export const KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD = 0.30;
export const KAIVURI_SOIL_DUMP_MIN_M3 = 0.015;
// Kaivunapin askel (Raksan digPatchStep): 2,8 m säde, 0,18 m.
export const KAIVURI_DIG_BUTTON_RADIUS_M = 2.8;
export const KAIVURI_DIG_BUTTON_DEPTH_M = 0.18;

// Kentän maatekstuuri (laatoittamaton, yksi kangas koko
// kentälle): 2048x1264 px, 8,9 px/m — kivi 0,5 m on 4,5 px ja
// mukulakivi säilyy luettavana. 1024x640 tekisi kivestä
// 2,2 px (muussia), 4096 olisi 41 Mt ja WebGL-rajoilla.
// Kuvakerroin on kentän (230/142 = 1,62), joten pikselit
// ovat neliöitä. Tekstuurin päivitys kuristetaan demossa
// (KAIVURI_KENTTA_TEX_UPLOAD_MS), koska flush ajetaan
// joka freimi kaivun aikana.
export const KAIVURI_KENTTA_TEX = Object.freeze({ width: 2048, height: 1264 });
export const KAIVURI_KENTTA_TEX_UPLOAD_MS = 250;

export function kenttaDimensions(rect = KAIVURI_KENTTA_RECT, step = KAIVURI_KENTTA_STEP_M) {
  const width = rect.x1 - rect.x0;
  const height = rect.z1 - rect.z0;
  const nx = Math.round(width / step) + 1;
  const nz = Math.round(height / step) + 1;
  return Object.freeze({
    nx, nz, width, height,
    cx: (rect.x0 + rect.x1) / 2,
    cz: (rect.z0 + rect.z1) / 2,
    vertexCount: nx * nz,
  });
}

// Barysentrinen painotus pisteelle (px, pz) kolmiossa a/b/c
// (kärjet [x, y, z]). Palauttaa [u, v, w] (painot a/b/c:lle)
// tai null, jos piste on kolmion ulkopuolella.
function barycentricWeights(px, pz, a, b, c) {
  const v0x = b[0] - a[0], v0z = b[2] - a[2];
  const v1x = c[0] - a[0], v1z = c[2] - a[2];
  const v2x = px - a[0], v2z = pz - a[2];
  const d00 = v0x * v0x + v0z * v0z;
  const d01 = v0x * v1x + v0z * v1z;
  const d11 = v1x * v1x + v1z * v1z;
  const d20 = v2x * v0x + v2z * v0z;
  const d21 = v2x * v1x + v2z * v1z;
  const den = d00 * d11 - d01 * d01;
  if (Math.abs(den) < 1e-12) return null;
  const v = (d11 * d20 - d01 * d21) / den;
  const w = (d00 * d21 - d01 * d20) / den;
  const u = 1 - v - w;
  if (u < -1e-6 || v < -1e-6 || w < -1e-6) return null;
  return [u, v, w];
}

// Näytteistä kentän korkeudet kirjaston maanpinnoista.
// Palauttaa { heights, dims, covered, coveredCount }: heights on
// Float32Array (nz riviä × nx, paikallinen korkeus
// KAIVURI_KENTTA_BASE_Y:n suhteen; 0 = koskematon pinta),
// covered on Uint8Array (1 = kohta löytyi oikeasta maanpinnasta,
// 0 = fallback 0,06 m — rakennuskorttelit/pihat, joissa kenttä
// on rakennusten alla piilossa). Korkeus on YLIN pinta kohdalla
// (laatta/katu terrain-levyn päällä). Kohta, jota yksikään
// maanpinta ei peitä, jää 0:aan.
export function sampleKenttaHeights(world, rect = KAIVURI_KENTTA_RECT, step = KAIVURI_KENTTA_STEP_M) {
  const dims = kenttaDimensions(rect, step);
  const heights = new Float32Array(dims.vertexCount);
  const covered = new Uint8Array(dims.vertexCount);
  let coveredCount = 0;
  const kinds = new Set(KAIVURI_KENTTA_GROUND_KINDS);
  const faces = world.faces().filter((f) => kinds.has(f.kind) && Array.isArray(f.v) && f.v.length >= 3);
  // Soluindeksi (4 m): isot katukaistaleet jaettaisiin muuten
  // joka kärjelle erikseen (9,424 terrain-laattaa + 248 katua
  // kentässä; ilman indeksiä ~10 000 kasvoa × 33 033 kärkeä).
  const cell = 4;
  const buckets = new Map();
  const cellKey = (cx, cz) => cx + "," + cz;
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of f.v) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[2] < z0) z0 = p[2];
      if (p[2] > z1) z1 = p[2];
    }
    const cx0 = Math.floor(x0 / cell), cx1 = Math.floor(x1 / cell);
    const cz0 = Math.floor(z0 / cell), cz1 = Math.floor(z1 / cell);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = cellKey(cx, cz);
        let list = buckets.get(k);
        if (!list) { list = []; buckets.set(k, list); }
        list.push(fi);
      }
    }
  }
  for (let iz = 0; iz < dims.nz; iz++) {
    const z = rect.z0 + iz * step;
    for (let ix = 0; ix < dims.nx; ix++) {
      const x = rect.x0 + ix * step;
      const list = buckets.get(cellKey(Math.floor(x / cell), Math.floor(z / cell)));
      if (!list) continue;
      let top = -Infinity;
      for (const fi of list) {
        const f = faces[fi];
        const w = barycentricWeights(x, z, f.v[0], f.v[1], f.v[2]);
        if (!w) continue;
        const y = w[0] * f.v[0][1] + w[1] * f.v[1][1] + w[2] * f.v[2][1];
        if (y > top) top = y;
      }
      if (top > -Infinity) {
        heights[iz * dims.nx + ix] = top - KAIVURI_KENTTA_BASE_Y;
        covered[iz * dims.nx + ix] = 1;
        coveredCount++;
      }
    }
  }
  return Object.freeze({ heights, dims, covered, coveredCount });
}

// Kentän korkeus (maailman y) kohdassa (x, z), bilineaarisesti.
// Palauttaa null kentän ulkopuolella.
export function kenttaHeightAt(heights, dims, rect, x, z) {
  const step = (rect.x1 - rect.x0) / (dims.nx - 1);
  const gx = (x - rect.x0) / step;
  const gz = (z - rect.z0) / step;
  if (gx < 0 || gz < 0 || gx > dims.nx - 1 || gz > dims.nz - 1) return null;
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const x1 = Math.min(dims.nx - 1, x0 + 1), z1 = Math.min(dims.nz - 1, z0 + 1);
  const tx = gx - x0, tz = gz - z0;
  const h = (ix, iz) => heights[iz * dims.nx + ix];
  const a = h(x0, z0) * (1 - tx) + h(x1, z0) * tx;
  const b = h(x0, z1) * (1 - tx) + h(x1, z1) * tx;
  return KAIVURI_KENTTA_BASE_Y + a * (1 - tz) + b * tz;
}

// Kaiva (tai täytä, delta > 0) korkeuskenttää kohdassa (x, z):
// sama painotus ja rajaus kuin Raksan alterTerrain
// (paino (1-d)², paikallinen korkeus rajataan [-3,5, 2,2]).
// EI rajoitusta kaivupaikalle: rakennusten, radan, kojujen ja
// portaiden alta kaivetaan samalla tavalla (Mika 2026-12-31
// 18:11) — tässä ei ole maskia, eikä sitä saa lisätä ilman
// Mikan päätöstä.
export function alterKenttaHeights(heights, dims, rect, x, z, radiusX, delta, radiusZ = radiusX) {
  const step = (rect.x1 - rect.x0) / (dims.nx - 1);
  let changed = false;
  const ix0 = Math.max(0, Math.floor((x - radiusX - rect.x0) / step));
  const ix1 = Math.min(dims.nx - 1, Math.ceil((x + radiusX - rect.x0) / step));
  const iz0 = Math.max(0, Math.floor((z - radiusZ - rect.z0) / step));
  const iz1 = Math.min(dims.nz - 1, Math.ceil((z + radiusZ - rect.z0) / step));
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) {
      const vx = rect.x0 + ix * step;
      const vz = rect.z0 + iz * step;
      const dx = (vx - x) / radiusX;
      const dz = (vz - z) / radiusZ;
      const d = Math.hypot(dx, dz);
      if (d >= 1) continue;
      const weight = 1 - d;
      const i = iz * dims.nx + ix;
      const next = Math.max(-3.5, Math.min(2.2, heights[i] + delta * weight * weight));
      if (Math.abs(next - heights[i]) > 0.00001) {
        heights[i] = next;
        changed = true;
      }
    }
  }
  return changed;
}

// Kentän UV: 0..1 kentän yli (laatoittamaton tekstuuri).
// u = länsi -> itä, v = pohjoinen (z0) -> etelä (z1).
export function kenttaUvAt(x, z, rect = KAIVURI_KENTTA_RECT) {
  return [
    (x - rect.x0) / (rect.x1 - rect.x0),
    (z - rect.z0) / (rect.z1 - rect.z0),
  ];
}

// Maailmakoordinaatti -> kenttätekstuurin kankaan pikseli.
// Babylon-DynamicTexture on invertY (oletus): kankaan
// yläreuna (py=0) on kentän eteläreuna (v=1), alareuna
// pohjoisreuna (v=0) — sama kääntö kuin UV:ssa, jotta
// maalattu multa osuu kaivetun kohdan päälle.
export function kenttaTexturePx(x, z, texW = KAIVURI_KENTTA_TEX.width, texH = KAIVURI_KENTTA_TEX.height, rect = KAIVURI_KENTTA_RECT) {
  return [
    ((x - rect.x0) / (rect.x1 - rect.x0)) * texW,
    ((rect.z1 - z) / (rect.z1 - rect.z0)) * texH,
  ];
}

// Kaivun peittämä ruudukkoalue (sama kaava kuin
// alterKenttaHeights): tekstuurin likainen suorakaide.
export function kenttaDigRect(dims, rect, x, z, radiusX, radiusZ = radiusX) {
  const step = (rect.x1 - rect.x0) / (dims.nx - 1);
  return {
    ix0: Math.max(0, Math.floor((x - radiusX - rect.x0) / step)),
    ix1: Math.min(dims.nx - 1, Math.ceil((x + radiusX - rect.x0) / step)),
    iz0: Math.max(0, Math.floor((z - radiusZ - rect.z0) / step)),
    iz1: Math.min(dims.nz - 1, Math.ceil((z + radiusZ - rect.z0) / step)),
  };
}

// Kaivetun kohdan mullan peitto 0..1: syvyys / 0,9 m.
// 0 = koskematon (mukulakivi näkyy), 1 = täysi multa.
// Nostettu maa ja täytetty kuoppa palaavat 0:aan.
export function kenttaSoilDepthF(originalLocal, currentLocal) {
  const depth = Math.max(0, originalLocal - currentLocal);
  return Math.min(1, depth / 0.9);
}

// Kipattu maakasat (2027-01-02, Mika: "maakasat pitäisi saada
// reagoimaan renkaisiin — jos kasaa ei työnnetä puskulevyllä
// tai työkalulla, kone nousee sen päälle"):
// Kasa on ellipsoidi, jonka huippu on h metriä kentän pinnan
// yläpuolella; muoto seuraa kippauksen palloa (depositKaivuriSoil
// demossa: halkaisija 1, skaala 0,62+0,34*cbrt(V) sivuille ja
// 0,24+0,22*cbrt(V) pystyyn, keskus pinta+0,18). Kasan korkeus
// on suhteessa NYKYISEEN kenttään, joten kasa painuu kentän
// mukana jos sen alta kaivetaan, eikä leiju ilmassa.
export function kaivuriMoundShape(volume) {
  const vs = Math.cbrt(Math.max(0.08, volume));
  const rx = 0.5 * (0.62 + 0.34 * vs);
  const ry = 0.5 * (0.24 + 0.22 * vs);
  return { rx, rz: rx, ry, h: 0.18 + ry };
}

// Kasan pinta kohdassa (x, z): maan korkeus (kenttä tai portaat)
// + kasan profiili, tai null jos kohtaa ei peitä mikään kasa.
// Kasa on suhteessa NYKYISEEN maahan, joten se painuu kentän
// mukana jos sen alta kaivetaan, eikä leiju ilmassa; portaiden
// päällä kipattu kasa on portaiden päällä.
export function kaivuriMoundHeightAt(mounds, groundYAt, x, z) {
  const base = groundYAt(x, z);
  if (base === null || base === undefined) return null;
  let top = null;
  for (const m of mounds) {
    const dx = (x - m.x) / m.rx, dz = (z - m.z) / m.rz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= 1) continue;
    const y = base + m.h * Math.sqrt(1 - d2);
    if (top === null || y > top) top = y;
  }
  return top;
}

// Koneen maan korkeus kohdassa (x, z): korkein pinta, joka
// koneen alla voi olla — kaivettu kenttä, kirkon portaat/
// terassi tai kipattu kasa. null vain jos mikään pinta ei
// kata kohtaa (kentän ulkopuolella).
export function kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, x, z) {
  const groundAt = (px, pz) => {
    const field = fieldYAt(px, pz);
    const steps = stepsYAt(px, pz);
    if (field === null || field === undefined) return steps ?? null;
    if (steps === null || steps === undefined) return field;
    return Math.max(field, steps);
  };
  const ground = groundAt(x, z);
  const mound = kaivuriMoundHeightAt(mounds, groundAt, x, z);
  if (ground === null || ground === undefined) return mound ?? null;
  if (mound === null || mound === undefined) return ground;
  return Math.max(ground, mound);
}

// Kauko-ohjauksen kantamatarkistus (Mika 2026-12-31 18:55):
// taikuri kävelee jalassa (mode walk) ja on enintään 30 m
// koneesta — silloin koneen ohjaimet (ajo, työtikku, Kaiva,
// KIPPAÄ MAA) ovat käytössä. Koneella ei ole vauhtia (ei
// momenttia), joten nopeustarkistusta ei tarvita. Raja on
// <= (30 m on yhä kantamalla, 31 m ei).
export function kaivuriInRemoteRange(vehicleRoot, wiz, radius = KAIVURI_REMOTE_RANGE_M) {
  if (!wiz || wiz.mode !== "walk") return false;
  if (!vehicleRoot || !Number.isFinite(vehicleRoot.x) || !Number.isFinite(vehicleRoot.z)) return false;
  return Math.hypot(wiz.x - vehicleRoot.x, wiz.z - vehicleRoot.z) <= radius;
}
