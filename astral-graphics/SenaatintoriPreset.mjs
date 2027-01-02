/**
 * Senaatintori Seikan ensimmäiseksi kentäksi, Chase-testiversio.
 *
 * Lähde: Space-malli ~/workspace/ts-spaces/senaatintori-3d/index.html (v6)
 * ja kenttäraportti ~/workspace/senaatintori-seikka-kenttatiedot-2026-12-12.md.
 * Kaikki mitat on koodattu uudelleen Astralin omin XYZ-primitiivein;
 * Three.js-tekstuurit, valoefektit ja satunnaishajonta eivät siirry.
 *
 * KOORDINAATIT: Space z+ = pohjoinen, Astral z+ = etelä, joten
 * Astral z = -Space z ja Astral rotY = -Space rotY (x ja y ennallaan).
 * 1 yksikkö = 1 m. Torin laatta 76 x 62 m, keskipiste Astral (0, 0, 1).
 *
 * KIRKKO: Space-mallin risti on 48,10 m, mutta kentän sovittu korkeus on
 * n. 54 m torin pinnasta (oikea kirkko 74-77 m). Kirkon terassin
 * yläpuoliset osat on siksi skaalattu pystysuunnassa kertoimella
 * KY = (54 - 7,25) / (48,10 - 7,25) = 1,1444; portaat ja terassi (y<=7,25)
 * ovat skaalaamattomia. Kupolin huippu on skaalattuna 47,04 m.
 *
 * KIRKON TARKENNUS (karttapohja korjauskierros 3, 2026-12-15):
 * pylväiden kapiteelit + jalustat (pää-, sivu- ja rumpupylväät),
 * apostolit jalustoineen + päineen (12 kpl), ikkunoiden kehykset +
 * kynnykset + kaaret, kellotaulu (kehys + taulu + viisarit),
 * ristit poikkipuineen, terassin reunakivet + 2 lisälyhtyä,
 * portaiden nokkalistat + kaltevat kaiteet, kupolit patinoituneen
 * kuparin vihreinä (p.copper, ei enää katon harmaanvihreä p.roof)
 * ja portaat harmaata graniittia (p.granite). Kaikki uudet osat
 * ovat koristeita (collidable: false) korkealla tai seinissä —
 * törmäyslaatikot (619; aiemmin 631 — katon apostolit eivät
 * ole enää törmäyslaatikoita, mikä on oikein 20 m korkeudessa)
 * kristallipaikat ja kupolin huippu
 * (47,04 m) / ristin huippu (54 m) eivät muutu, joten
 * aloituskehystys ja LOD säilyvät.
 *
 * LOHKOT: kenttä on jaettu kuuteen lohkoon (plaza, kirkko, ita, lansi,
 * etela, pohjoinen). Jokainen osa kantaa chunk-tunnisteen; maasto,
 * maapohja ja kristallit ovat aina ladattuna ("always"). Näkymärajaus
 * ja LOD-kevennys ovat SenaatintoriChunks.mjs:ssä.
 *
 * YKSINKERTAISTUKSET v1:ssä (dokumentoitu, ei arvattu tarkaksi):
 * - kojujen, puiden ja ihmisten satunnaishajonta on jätetty pois;
 *   kojut ovat perusruudukossa, puut kiinteissä paikoissa, ihmiset puuttuvat.
 * - täytekorttelit (43 kpl), nosturi, kahvilaterassin tuolit, kojujen
 *   valonauhat ja kiskokaarteet puuttuvat.
 * - kupolit ovat puolipalloja (Space-mallin skaalaY 1,14 on pyöristetty pois).
 * - kristallien kokoa ei ole määritelty koodissa; oktaedri r 0,8 / korkeus 2,8.
 *
 * TÄYDENNYKSET v2:ssä (SEIKKA-SENATINTORI-CHASE01, 2026-12-12):
 * - 43 täytekorttelia, 5 uutta katua jalkakäytävineen, Esplanadin puisto
 *   (nurmi, käytävät, 33 puistorivin puuta + 16 katupuuta),
 *   raitiovaunun sivuhaarat Mariankadulle/Snellmaninkadulle + 6
 *   kiskokaarretta, ajojohtimet + 40 pylvästä, 57 ihmistä, nosturi,
 *   15 terassituolia, 18 valonauhaa (14 kojukäytävillä + 4 terassilla).
 * - ajojohtimen pylväitä on 40, kuten Space-mallissa: pohjoisrivin
 *   pylväät x=±75 on siirretty z=33,8 -> 36,5, jotta ne eivät ole
 *   yliopistorivin / Sederholmin talon sisällä (v5, ks. yllä).
 * - ihmiset, puistopuut ja tuolit ovat deterministisessä sijoittelussa:
 *   Space-mallin satunnaishajonta (LCG-siemen 20261212) vaatisi koko
 *   Three.js-skriptin ajon, joten Astralissa paikat arvotaan samoista
 *   väleistä mulberry32-generaattorilla (sama siemen); tuolit ovat
 *   kiinteissä 120° kulmissa, puut ruudukossa ilman hajontaa.
 * - länsikadun asfaltti korjattu Space-mitan mukaiseksi (157 m,
 *   keskipiste z=42,5); v1:ssä se oli virheellisesti 120 m, z=0.
 * - täytekorttelien kattoharjat kulkevat Space-mallin tapaan paikallista
 *   x-akselia pitkin (trianglePrism rotY + π/2). Päärakennusten
 *   katot korjattiin samaan suuntaan v5:ssä (ks. yllä); sitä ennen
 *   ne olivat v1:n mukaisesti 90° kääntyneinä Space-malliin nähden.
 * - kiskokaarteen alusta ei todellisuudessa leikkaa eteläisen
 *   itärakennuksen kulmaa: 0,2 m oli AABB-mittausartefakti
 *   (v5, ks. yllä); itse kiskot eivät leikkaa rakennuksia.
 * - ajojohtimen roikottimet (droppers, r 0,02 m) jätetty pois:
 *   näkymättömiä normaalietäisyydeltä, 80 ylimääräistä osaa.
 * - lohkojen rajat on laajennettu kattamaan kaikkien osien todelliset
 *   rajaukset (ks. SenaatintoriChunks.mjs), jotta uudet korttelit
 *   eivät katoa LOD-rajauksessa silloin kun niiden pitäisi näkyä.
 *
 * KORJAUKSET v3:ssa (SEIKKA-SENATINTORI-CHASE01, 2026-12-12, pilvitesti
 * 14:08–14:14 EET): LOD ei piilottanut mitään — kaikki neljä kohdetta
 * olivat geometrialtaan paikallaan, mutta eivät erottuneet:
 * - puisto: nurmi oli Space-mallin tumma oliivi (#55703f) ja latvukset
 *   harvassa, joten 20 m kaistale ei erottunut kaukaa. Nurmi kirkastettu
 *   (#648f45) ja latvukset suurennettu (r 2,5->3,0 / 1,7->2,0).
 * - raitiovaunun haarat: yksi 0,35 m harmaa nauha asfaltilla ei erotu
 *   kaukaa, eikä kaarrealusta erottunut asfaltista (sama väri).
 *   Kaikki suorat raiteet rakennetaan nyt Space-mallin tapaan: tumma
 *   2,2 m alusta + kaksi hopeista 0,12 m kiskoa (±0,725 m); kaarteiden
 *   alusta on tumma ja kiskoja on kaksi (r±0,725).
 * - nosturi: 0,7 m harmaa masto kahden 14 m korttelin 6 m raossa ei
 *   erotu. Masto paksunnettu (r 0,6), puomi 0,9 m, väri nosturinkeltainen
 *   (#e8a91c, poikkeama Space-mallin harmaasta), lisäksi betonijalusta,
 *   vastapaino ja koukku. Paikka (152, 69,5) ja korkeus 26 m ennallaan.
 * - maa: päivän maa oli ruskeanharmaa #8a7f72, kun Space-mallin
 *   mukulakivi on vaaleanharmaa #828486; jalkakäytävät olivat samaa
 *   väriä kuin maa, kun Spacessa ne ovat vaaleat #aeaa9f. Päivän maa
 *   #828486, jalkakäytävät #aeaa9f, portainen eteen Space-mallin vaalea
 *   tasanne #96948e. Yöpaletti ennallaan.
 * - katunimien korjaus: Space-mallissa Mariankatu on x +102..118 ja
 *   Snellmaninkatu x -118..-102; presetissä asfalttilaatikoiden
 *   tunnisteet olivat väärin päin (kiskot, kaarteet ja jalkakäytävät
 *   olivat jo oikein). Tunnisteet vaihdettu, geometria ennallaan.
 *
 * KORJAUKSET v5:ssä (kirjasto-täydennys, 2026-12-12):
 * - 14 päärakennuksen kattoharja käännetty oikein päin: Space-mallin
 *   gableRoof-harja kulkee rakennuksen paikallista x-akselia (leveys)
 *   pitkin, mutta buildBuildingin trianglePrism-harja kulki
 *   paikallista z-akselia (syvyys) pitkin — 90° virhe v1:stä asti.
 *   Korjaus: katto rakennetaan leveys/syvyys vaihdettuina ja rotY + π/2,
 *   sama kaava kuin täytekortteleilla (jotka olivat jo oikein).
 *   Jalanjälki, korkeus ja kolmiomäärä ennallaan; savupiiput ovat
 *   nyt harjalla (ennen ne olivat lappeella). Tuomiokirkon ristikatto
 *   (roof-x/roof-z) oli jo oikein, sitä ei muutettu.
 * - ajojohtimen pohjoisrivin 2 puuttuvaa pylvästä (x = ±75, z = 33,8)
 *   lisätty: ne siirrettiin etelään z = 36,5:een (Space z −36,5),
 *   jalkakäytävän (päättyy z = 35) ja kiskon alustan (alkaa z = 39,3)
 *   väliin jäävälle asfalttikaistaleelle, varsi lyhennetty 10,5 -> 7,8
 *   m niin että varren kärki on yhä kaukaisemman johtimen päällä
 *   (z = 44,3). Pylväitä on nyt 40, kuten Space-mallissa.
 * - kiskokaarteen "0,2 m leikkaus" eteläisen itärakennuksen kulmaan
 *   on AABB-mittausartefakti, ei todellinen leikkaus: neljännesrengas-
 *   sektorin (r 8,9..11,1, keskipiste (56,9, 43,6)) yksikään piste ei
 *   ole rakennuksen suorakulmion (x <= 46, z >= 52) sisällä —
 *   kulmaehdot ovat ristiriidassa (tarkka todistus testissä).
 *   Geometriaa ei siirretty (siirto vääristäisi kiskoliitoksen
 *   Unioninkadulle tai poikkeaisi Space-mallin 28 m leveydestä);
 *   testi mittaa nyt todellisen leikkauksen, ei AABB:tä.
 * - Sederholmin talo (city:east:north) varmistettu Space-mallin
 *   omaksi building()-kutsukseen (v6, Aleksanterinkatu 16,
 *   22 x 11 x 13 m, 9 x 3 ikkunaa); se ei puutu Space-mallista.
 *   Todellisen talon mitat tarkistettu netistä (1757, 2 kerrosta,
 *   478 m², mansardikatto, siniharmaa julkisivu) — geometria
 *   säilytetty Space-mittojen mukaisena; poikkeamat (harjakatto
 *   mansardin sijaan, yleiskeltainen julkisivuväri) on kirjattu
 *   kirjaston dokumentaatioon, ei arvattu uusia mittoja.
 *
 * KORJAUKSET v4:ssä (korjauskierros 2, 2026-12-12, pilvitesti
 * 14:32–14:36 EET): puisto ei erottunut, nosturi oli ohut viiva ja
 * maa näytti yhä tummalta, vaikka paletti/valot olivat oikein:
 * - puisto: nurmi kirkastettu (#648f45 -> #6fae4e, poikkeama
 *   Space-mallista), puurivit 9 m välein + kolmas rivi (Astral z 111),
 *   latvukset r 4,2/2,8, lisäksi pensasaita (z 101,8) ja 6 kukkapesää.
 * - nosturi: masto r 1,2 / korkeus 30 m, puomi 1,8 m, ohjaamo,
 *   vastapuomi ja kuorma; paikka (152, 69,5) ennallaan.
 * - maa: emissiivinen pohja maaluokan materiaaleille
 *   (SenaatintoriGroundLight.mjs, kerroin 0,30) + hemi 1,50, koska
 *   tummuuden perimmäinen syy (varjo-acne / vanha bundle /
 *   ohjelmisto-WebGL) ei selvinnyt lukemalla; tilapäinen
 *   window.AstralSenaatintoriDiag() todistaa syyn selaimessa.
 * - kamera: kohde (0,6,10), säde 165, beta-rajat 0,05..1,45.
 * - kaupungin viivameshit pois (citySkipLines) suorituskyvyn vuoksi.
 *
 * TÄYDENNYS v6:ssa (SEIKKA-SENATINTORI-CHASE01, 2026-12-12, Mika):
 * loput yksityiskohdat, jotka edellisessä täydennyksessä jäivät
 * puuttumaan (kirjaston dokumentaation "Yhä puuttuu" -lista):
 * - BAR-kyltti geometriana: A-kyltti (2 tasoa 0,95 x 1,3 m,
 *   Astral (2,5, 0,62, -30,5), rotY +0,5, kallistukset ±0,32)
 *   + "BAR"-teksti viivakirjaimina Astralin palkkiprimitiivillä
 *   (ei kuvaa). Pienet rivit "HOT COCKTAIL" / "· glögi ·" jäävät
 *   tekstuurimääritykseksi (3 cm kapiteelikorkeus, 18 glyyfiä).
 * - Sederholmin talo: uusi mansardikatto-primitiivi (jyrkkä
 *   alalape + loiva ylälappe + tasainen laki, 3 kattolyhtyä /
 *   pitkä sivu) + siniharmaa julkisivu (#8fa3b0, valittu sävy).
 *   Katon mittasuhteet ja lyhtyjen määrä ovat likiarvoja.
 * - Kahvilaterassin kansi puuna Mikan päätöksellä: 12 lankkua
 *   kannen päällä (Space-mallissa mukulakivi, ks. textures.md).
 * - Räystäslistat 14 päärakennukseen + 2 porttirakennukseen
 *   (Space: runkoa 0,7 m isompi lista, y h+0,2).
 * - Suojatiet: tasanteen 7 raitaa + 6 zebra-ylitystä
 *   (Aleksanterinkatu x Unioninkatu/länsikatu/Mariankatu/
 *   Snellmaninkatu, Pohjoisesplanadi x Unioninkatu/länsikatu).
 * - Patsaan medaljonki (kiekko r 6,25) + rengas (r 5,9..6,25).
 *
 * KORJAUKSET v7:ssä (karttapohja korjauskierros 5, 2026-12-16):
 * - Kierroksen 4 datamuutokset portattu presetille (data ja preset
 *   erosivat kierroksella 4 — generaattorin --check epäonnistui):
 *   pylväät 16->24 / rummun pylväät 10->16 lohkoa, keskus­rumpu
 *   kupolin alareunaan asti, rummun pylväät kupolin alle,
 *   kulmatornien lyhdyt kupolin huipulle + ristit perään,
 *   ristin pallo + Kupolirakennuksen kultapallo kupolien huipuille.
 * - Sivukupolit: kulmatornin rumpu alkaa tornin päältä (27, ei
 *   27,6 — välissä oli 0,69 m taivasta) + rumpukate (r 2,8)
 *   sulkee kupolin ja rummun liitoksen.
 * - Pääkupolin renkaat: umpilieriöt -> katkaistut kartiot, jotka
 *   seuraavat kupolin pintaa (+0,04 m), tummempi kupari.
 * - Apostolit: vartalo kahtena osana (kaapu + torso), jotta hahmo
 *   erottuu eikä lue valkoisena nappulana.
 */
const LIBRARY = "astral-senatintori-xyz-v1";
const PLAZA_WIDTH = 76;
const PLAZA_DEPTH = 62;
const PLAZA_CENTER = [0, 0, 1];
const GRID_X = 77;
const GRID_Z = 63;
const GRID_X0 = -38;
const GRID_Z0 = -30;
// Kirkon pystyskaala terassin (y=7,25) yläpuolella: risti 48,10 m -> 54 m.
const TERRACE_Y = 7.25;
const KY = (54 - TERRACE_Y) / (48.10 - TERRACE_Y);
const CRYSTAL_COLORS = Object.freeze({ blue: "#35c8ff", gold: "#ffd23e", violet: "#b45cff" });

const CHUNKS = Object.freeze([
  Object.freeze({ id: "plaza", label: "Tori", bounds: Object.freeze({ min: [-52, -0.1, -33.5], max: [44, 24, 34] }) }),
  Object.freeze({ id: "kirkko", label: "Portaat ja Tuomiokirkko", bounds: Object.freeze({ min: [-52, -0.1, -91], max: [49, 54, -30] }) }),
  Object.freeze({ id: "ita", label: "Itäpuoli ja Unioninkatu", bounds: Object.freeze({ min: [36, -0.1, -129], max: [165, 20, 121] }) }),
  Object.freeze({ id: "lansi", label: "Länsipuoli", bounds: Object.freeze({ min: [-165, -0.1, -129], max: [-38, 21, 121] }) }),
  Object.freeze({ id: "etela", label: "Eteläpuoli ja Aleksanterinkatu", bounds: Object.freeze({ min: [-165, -0.1, -36], max: [168, 30, 136] }) }),
  Object.freeze({ id: "pohjoinen", label: "Pohjoispuoli", bounds: Object.freeze({ min: [-165, -0.1, -152], max: [165, 20, -88] }) }),
]);

export const SENAATINTORI_CHUNKS = CHUNKS;

const PALETTES = Object.freeze({
  night: {
    ground: "#4a4540", stone: "#e8e4da", shadow: "#777b83",
    roof: "#7a8a6a", gold: "#c9a227", window: "#f5dca0",
    copper: "#4a6b58", granite: "#8a857c",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#285b43", darkTree: "#183e31", light: "#ffe6a1",
    lamp: "#ffd88b", pedestal: "#827b72",
    building: "#d8b45c", buildingRoof: "#5a6b52", asphalt: "#3a3a3e",
    steel: "#565b62", tramGreen: "#2e6b4f", tramCream: "#e8ddc0",
    car: "#7a3b2e", foliage: "#2f6b46",
    lawn: "#3d5230", path: "#6f6a5e",
    sidewalk: "#4a4540", rail: "#9aa0a6", trackBed: "#2e3237",
    crane: "#e8a91c", apron: "#4a4540",
    glass: "#a8d8e8",
    fillRoofA: "#4c4f52", fillRoofB: "#5a5148", fillRoofC: "#45484c",
    skin: "#c9a186", garland: "#223626",
  },
  day: {
    ground: "#828486", stone: "#e8e4da", shadow: "#9a9288",
    roof: "#7a8a6a", gold: "#c9a227", window: "#d9c99c",
    copper: "#5e8a72", copperDark: "#476b58", granite: "#b3ada1",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#39704f", darkTree: "#24563c", light: "#f5e5bb",
    lamp: "#fff0c8", pedestal: "#827b72",
    building: "#d8b45c", buildingRoof: "#5a6b52", asphalt: "#4a4a4e",
    steel: "#6a7078", tramGreen: "#2e6b4f", tramCream: "#e8ddc0",
    car: "#7a3b2e", foliage: "#3a7a4e",
    lawn: "#6fae4e", path: "#b8a888",
    sidewalk: "#aeaa9f", rail: "#9aa0a6", trackBed: "#2e3237",
    crane: "#e8a91c", apron: "#96948e",
    glass: "#a8d8e8",
    fillRoofA: "#4c4f52", fillRoofB: "#5a5148", fillRoofC: "#45484c",
    skin: "#c9a186", garland: "#2e4a33",
  },
});

function boundsFromPoints(points) {
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  return { min, max };
}

function rotatePointY([x, y, z], [cx, cz], angle) {
  const dx = x - cx, dz = z - cz;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [cx + dx * cos + dz * sin, y, cz - dx * sin + dz * cos];
}

/** Kirkon korkeus terassin yläpuolella, skaalattuna ristin 54 metriin. */
function cy(y) {
  return y <= TERRACE_Y ? y : TERRACE_Y + (y - TERRACE_Y) * KY;
}
function cySpan(y0, y1) {
  const a = cy(y0), b = cy(y1);
  return [(a + b) / 2, b - a];
}
/** cy():n käänteisfunktio: skaalattu korkeus takaisin Space-korkeudeksi. */
function cyInv(y) {
  return y <= TERRACE_Y ? y : TERRACE_Y + (y - TERRACE_Y) / KY;
}

/** Täytekorttelien seinävärit Space-mallin fillWalls-taulukosta. */
const FILL_WALLS = Object.freeze(["#d8c49c", "#cdbb98", "#e0cfa8", "#c6b28e"]);
/** Ihmisten takkivärit Space-mallin coats-taulukosta. */
const COAT_COLORS = Object.freeze(["#23262c", "#2e2a33", "#3a3230", "#26303a", "#4a3436", "#2c3a30", "#1f2126", "#5a4a3a"]);

/** Deterministinen satunnaislukugeneraattori (mulberry32) hajotettujen
 *  sijoittelujen toistettavuuteen; Space-mallin LCG-siemen on 20261212. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOX_FACES = Object.freeze([
  [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1],
  [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2],
]);
const BOX_EDGES = Object.freeze([
  [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7],
]);

/** Laatikon geometria: kulmat järjestyksessä kuten box()-osassa. */
function boxGeometry(center, size, rotY = 0) {
  const [x, y, z] = center, [sx, sy, sz] = size;
  const x0 = x - sx / 2, x1 = x + sx / 2;
  const y0 = y - sy / 2, y1 = y + sy / 2;
  const z0 = z - sz / 2, z1 = z + sz / 2;
  let points = [
    [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
    [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
  ];
  if (rotY) points = points.map(p => rotatePointY(p, [x, z], rotY));
  return { points, faces: BOX_FACES.map(f => f.slice()), edges: BOX_EDGES.map(e => e.slice()) };
}

/**
 * Suunnattu palkki kahden 3D-pisteen välillä (poikkileikkaus w x h).
 * Akselit (d, right, up2) muodostavat oikeakätisen kannan, joten
 * tahkojen kierto vastaa boxGeometryn kiertoa.
 */
function beamGeometry(p0, p1, w, h) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-9) throw new Error("beamGeometry needs two distinct points");
  const d = [dx / len, dy / len, dz / len];
  const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const right = norm(cross(up, d));
  const up2 = cross(d, right);
  const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
  const hl = len / 2, hw = w / 2, hh = h / 2;
  const corner = (a, b, e) => [
    c[0] + d[0] * a + right[0] * b + up2[0] * e,
    c[1] + d[1] * a + right[1] * b + up2[1] * e,
    c[2] + d[2] * a + right[2] * b + up2[2] * e,
  ];
  return {
    points: [
      corner(-hl, -hw, -hh), corner(hl, -hw, -hh), corner(hl, hw, -hh), corner(-hl, hw, -hh),
      corner(-hl, -hw, hh), corner(hl, -hw, hh), corner(hl, hw, hh), corner(-hl, hw, hh),
    ],
    faces: BOX_FACES.map(f => f.slice()),
    edges: BOX_EDGES.map(e => e.slice()),
  };
}

/** Pieni oktaedri (valonauhan lamppu): 6 pistettä, 8 kolmiota. */
function octaGeometry(center, r) {
  const [x, y, z] = center;
  return {
    points: [[x, y + r, z], [x, y - r, z], [x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]],
    faces: [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]],
    edges: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4], [4, 5], [5, 2]],
  };
}

/**
 * Rengassektorin muotoinen litteä prisma (kiskokaarteen alusta).
 * Kulma a on Space-mallin tasokulma (0 = itä, kasvaa kohti pohjoista);
 * Astral-piste on (cx + R cos a, cz - R sin a), cz on jo käännetty.
 */
function ringSectorGeometry(cx, cz, rInner, rOuter, a0, a1, y0, y1, steps) {
  const points = [];
  const at = (r, a) => [cx + r * Math.cos(a), cz - r * Math.sin(a)];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps;
    const [ix, iz] = at(rInner, a), [ox, oz] = at(rOuter, a);
    points.push([ix, y1, iz], [ox, y1, oz], [ix, y0, iz], [ox, y0, oz]);
  }
  const faces = [], edges = [];
  for (let i = 0; i < steps; i++) {
    const s = i * 4, n = (i + 1) * 4;
    faces.push([s, n, n + 1, s + 1]);       // yläpinta (+y)
    faces.push([s + 2, s + 3, n + 3, n + 2]); // alapinta (-y)
    faces.push([s, s + 2, n + 2, n]);       // sisäreuna
    faces.push([s + 1, n + 1, n + 3, s + 3]); // ulkoreuna
    edges.push([s, n], [s + 1, n + 1], [s, s + 1], [n, n + 1]);
  }
  return { points, faces, edges };
}

/**
 * Mansardikatto (uusi primitiivi, Sederholmin talo): jyrkkä alalape
 * + loiva ylälappe + tasainen laki. Pohja on räystään kokoinen
 * (w/d + 2*overhang) korkeudella y0; alalape nousee lowerH verran
 * ja vetäytyy sisään 1,2 m, ylälappe nousee upperH verran ja
 * vetäytyy 2,6 m lisää. 12 kärkeä (pohja/taite/laki), 8
 * puolisuunnikasta + lakilaatta. Tahkot on suunnattu ulospäin
 * kuten boxGeometryn sivut (vastapäivään ulkopuolelta katsottuna).
 */
function mansardRoofGeometry(center, w, d, lowerH, upperH, overhang, rotY = 0) {
  const [cx, y0, cz] = center;
  const W0 = w + 2 * overhang, D0 = d + 2 * overhang;
  const lowerRun = 1.2, upperRun = 2.6;
  const y1 = y0 + lowerH, y2 = y1 + upperH;
  const W1 = W0 - 2 * lowerRun, D1 = D0 - 2 * lowerRun;
  const W2 = W1 - 2 * upperRun, D2 = D1 - 2 * upperRun;
  const rect = (W, D, y) => [
    [-W / 2, y, -D / 2], [W / 2, y, -D / 2], [W / 2, y, D / 2], [-W / 2, y, D / 2],
  ];
  let points = [...rect(W0, D0, y0), ...rect(W1, D1, y1), ...rect(W2, D2, y2)]
    .map(([x, y, z]) => [cx + x, y, cz + z]);
  if (rotY) points = points.map(p => rotatePointY(p, [cx, cz], rotY));
  const faces = [
    [0, 1, 5, 4], [3, 2, 6, 7], [2, 1, 5, 6], [0, 3, 7, 4],
    [4, 5, 9, 8], [7, 6, 10, 11], [6, 5, 9, 10], [4, 7, 11, 8],
    [8, 11, 10, 9],
  ];
  const edges = [];
  for (const base of [0, 4, 8]) {
    for (let i = 0; i < 4; i++) edges.push([base + i, base + (i + 1) % 4]);
  }
  for (let i = 0; i < 4; i++) edges.push([i, i + 4], [i + 4, i + 8]);
  return { points, faces, edges };
}

/** Yhdistää geometriat yhdeksi osaksi (indeksit siirretään). */
function mergeGeometries(geometries) {
  const points = [], faces = [], edges = [];
  for (const g of geometries) {
    const off = points.length;
    points.push(...g.points);
    faces.push(...g.faces.map(f => f.map(i => i + off)));
    edges.push(...g.edges.map(e => e.map(i => i + off)));
  }
  return { points, faces, edges };
}

/** Lohko pisteen sijainnin mukaan; rakennuskohtaiset lohkot ohittavat tämän. */
export function chunkForPoint(x, z) {
  if (z < -88) return "pohjoinen";
  if (z < -30 && x >= -45 && x <= 44) return "kirkko";
  if (z > 32) return "etela";
  if (x > 38) return "ita";
  if (x < -38) return "lansi";
  return "plaza";
}

function createBuilder() {
  const parts = [];
  const objects = [];
  const colliders = [];

  function addPart(id, label, kind, points, faces, edges, color, opts = {}) {
    const { collidable = true, chunk = "plaza", emissive = false } = opts;
    if (parts.some(p => p.sourceId === `senatintori:${id}`)) {
      throw new Error(`Duplicate Senaatintori part id: ${id}`);
    }
    const bounds = boundsFromPoints(points);
    const center = bounds.min.map((v, i) => (v + bounds.max[i]) / 2);
    const part = {
      sourceId: `senatintori:${id}`,
      libraryModel: LIBRARY,
      name: label,
      kind,
      shape: "polyline",
      color,
      emissive: emissive || kind === "window" || kind === "light-sphere" || kind === "tree-glow" || kind === "crystal",
      width: 0.003,
      points,
      edges,
      skin: { kind: "solid", layout: "faces", faces },
      chunk,
    };
    parts.push(part);
    const object = {
      id,
      label,
      kind,
      position: center,
      bounds,
      color,
      collidable,
      chunkId: chunk,
      sourceId: part.sourceId,
    };
    objects.push(object);
    if (collidable) colliders.push({ id, min: bounds.min.slice(), max: bounds.max.slice(), kind });
    return part;
  }

  function box(id, label, kind, center, size, color, opts = {}) {
    const { rotY = 0 } = opts;
    const { points, faces, edges } = boxGeometry(center, size, rotY);
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  /** Yksi suunnattu palkki osana (ajojohtimen varret, nosturin puomi). */
  function beam(id, label, kind, p0, p1, w, h, color, opts = {}) {
    const { points, faces, edges } = beamGeometry(p0, p1, w, h);
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  /** Yksi osa useasta geometriasta (kiskokaarteet, valonauhat). */
  function multi(id, label, kind, geometries, color, opts = {}) {
    const { points, faces, edges } = mergeGeometries(geometries);
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function cylinder(id, label, kind, center, radius, height, color, segments = 16, opts = {}) {
    const { phase = 0, rotX = 0, rotZ = 0 } = opts;
    const [x, y, z] = center, bottom = y - height / 2, top = y + height / 2;
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments + phase;
      points.push([x + radius * Math.cos(a), bottom, z + radius * Math.sin(a)]);
    }
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments + phase;
      points.push([x + radius * Math.cos(a), top, z + radius * Math.sin(a)]);
    }
    const bottomCenter = points.length; points.push([x, bottom, z]);
    const topCenter = points.length; points.push([x, top, z]);
    // rotX: käännä lieriö X-akselin ympäri keskipisteensä kautta
    // (kellotaulun pystyyn nouseva kiekko: rotX = π/2, akseli z).
    // Kasvot ovat indeksipohjaisia, joten kääntö ei koske niihin.
    if (rotX) {
      const c = Math.cos(rotX), s = Math.sin(rotX);
      for (const p of points) {
        const dy = p[1] - y, dz = p[2] - z;
        p[1] = y + dy * c - dz * s;
        p[2] = z + dy * s + dz * c;
      }
    }
    // rotZ: käännä lieriö Z-akselin ympäri keskipisteensä kautta
    // (korjauskierros 7, kohta 6: itä/länsi-kellotaulun kiekko,
    // rotZ = π/2, akseli x).
    if (rotZ) {
      const c = Math.cos(rotZ), s = Math.sin(rotZ);
      for (const p of points) {
        const dx = p[0] - x, dy = p[1] - y;
        p[0] = x + dx * c - dy * s;
        p[1] = y + dx * s + dy * c;
      }
    }
    const faces = [[bottomCenter, ...Array.from({ length: segments }, (_, i) => i)]];
    faces.push([topCenter, ...Array.from({ length: segments }, (_, i) => segments + (segments - 1 - i))]);
    const edges = [];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([i, segments + i, segments + n, n]);
      edges.push([i, n], [segments + i, segments + n], [i, segments + i]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  /** Katkaistu kartio (kupolin rengas): alasäde rBottom, yläsäde
   * rTop, korkeus height. Kuten cylinder, mutta ylä- ja alareuna
   * eri säteillä — kupolin kaltevuutta seuraava riba, ei litteä
   * levy (korjauskierros 5). */
  function frustum(id, label, kind, center, rBottom, rTop, height, color, segments = 24, opts = {}) {
    const [x, y, z] = center, bottom = y - height / 2, top = y + height / 2;
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments;
      points.push([x + rBottom * Math.cos(a), bottom, z + rBottom * Math.sin(a)]);
    }
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments;
      points.push([x + rTop * Math.cos(a), top, z + rTop * Math.sin(a)]);
    }
    const bottomCenter = points.length; points.push([x, bottom, z]);
    const topCenter = points.length; points.push([x, top, z]);
    const faces = [[bottomCenter, ...Array.from({ length: segments }, (_, i) => i)]];
    faces.push([topCenter, ...Array.from({ length: segments }, (_, i) => segments + (segments - 1 - i))]);
    const edges = [];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([i, segments + i, segments + n, n]);
      edges.push([i, n], [segments + i, segments + n], [i, segments + i]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function cone(id, label, kind, center, radius, height, color, segments = 20, opts = {}) {
    const [x, y, z] = center, base = y - height / 2, top = y + height / 2;
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments;
      points.push([x + radius * Math.cos(a), base, z + radius * Math.sin(a)]);
    }
    const apex = points.length; points.push([x, top, z]);
    const bottomCenter = points.length; points.push([x, base, z]);
    const faces = [[bottomCenter, ...Array.from({ length: segments }, (_, i) => i)]];
    const edges = [];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([i, apex, n]);
      edges.push([i, n], [i, apex]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function dome(id, label, center, radius, color, segments = 20, levels = 6, opts = {}) {
    const [x, y, z] = center, points = [], rings = [];
    for (let j = 0; j < levels; j++) {
      const theta = (Math.PI / 2) * j / levels;
      const r = radius * Math.cos(theta), h = radius * Math.sin(theta);
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments;
        ring.push(points.length);
        points.push([x + r * Math.cos(a), y + h, z + r * Math.sin(a)]);
      }
      rings.push(ring);
    }
    const apex = points.length; points.push([x, y + radius, z]);
    const faces = [];
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < segments; i++) {
        const n = (i + 1) % segments;
        faces.push([rings[j][i], rings[j + 1][i], rings[j + 1][n], rings[j][n]]);
      }
    }
    const last = rings[rings.length - 1];
    for (let i = 0; i < segments; i++) faces.push([last[i], apex, last[(i + 1) % segments]]);
    const edges = [];
    for (const ring of rings) for (let i = 0; i < segments; i++) edges.push([ring[i], ring[(i + 1) % segments]]);
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < segments; i++) edges.push([rings[j][i], rings[j + 1][i]]);
    for (let i = 0; i < segments; i++) edges.push([last[i], apex]);
    return addPart(id, label, "dome", points, faces, edges, color, opts);
  }

  function sphere(id, label, kind, center, radius, color, segments = 10, levels = 6, opts = {}) {
    const [x, y, z] = center, points = [[x, y + radius, z]], rings = [];
    for (let j = 1; j < levels; j++) {
      const theta = Math.PI * j / levels, r = radius * Math.sin(theta), h = radius * Math.cos(theta);
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments;
        ring.push(points.length);
        points.push([x + r * Math.cos(a), y + h, z + r * Math.sin(a)]);
      }
      rings.push(ring);
    }
    const bottom = points.length; points.push([x, y - radius, z]);
    const faces = [], edges = [];
    const first = rings[0];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([0, first[n], first[i]]);
      edges.push([0, first[i]]);
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < segments; i++) {
        const n = (i + 1) % segments;
        faces.push([rings[j][i], rings[j + 1][i], rings[j + 1][n], rings[j][n]]);
        edges.push([rings[j][i], rings[j + 1][i]]);
      }
    }
    const last = rings[rings.length - 1];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([last[i], last[n], bottom]);
      edges.push([last[i], bottom], [last[i], last[n]]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function trianglePrism(id, label, center, width, height, depth, color, opts = {}) {
    const { rotY = 0 } = opts;
    const [x, y, z] = center, x0 = x - width / 2, x1 = x + width / 2, z0 = z - depth / 2, z1 = z + depth / 2;
    let points = [
      [x0, y - height / 2, z0], [x1, y - height / 2, z0], [x, y + height / 2, z0],
      [x0, y - height / 2, z1], [x1, y - height / 2, z1], [x, y + height / 2, z1],
    ];
    if (rotY) points = points.map(p => rotatePointY(p, [x, z], rotY));
    const faces = [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [0, 3, 5, 2], [1, 2, 5, 4]];
    const edges = [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]];
    return addPart(id, label, "pediment", points, faces, edges, color, opts);
  }

  function crystal(id, label, center, color) {
    const [x, y, z] = center, r = 0.8, h = 1.4;
    const points = [
      [x, y + h, z], [x, y - h, z],
      [x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r],
    ];
    const faces = [
      [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2],
      [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5],
    ];
    const edges = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4], [4, 5], [5, 2]];
    return addPart(id, label, "crystal", points, faces, edges, color, { collidable: false, chunk: "always", emissive: true });
  }

  return { parts, objects, colliders, box, beam, multi, cylinder, frustum, cone, dome, sphere, trianglePrism, crystal };
}

function buildTerrain(b, p) {
  const points = [];
  for (let iz = 0; iz < GRID_Z; iz++) {
    const z = GRID_Z0 + iz;
    for (let ix = 0; ix < GRID_X; ix++) points.push([GRID_X0 + ix, 0, z]);
  }
  const faces = [];
  for (let iz = 0; iz < GRID_Z - 1; iz++) for (let ix = 0; ix < GRID_X - 1; ix++) {
    const a = iz * GRID_X + ix, c = a + 1, d = (iz + 1) * GRID_X + ix, e = d + 1;
    faces.push([a, d, e], [a, e, c]);
  }
  b.parts.push({
    sourceId: "senatintori:terrain",
    libraryModel: LIBRARY,
    name: "Senaatintori · aukio",
    shape: "polyline",
    color: p.ground,
    width: 0.003,
    points,
    edges: [],
    skin: { kind: "solid", layout: "faces", faces },
    chunk: "always",
  });
  const bounds = { min: [GRID_X0, 0, GRID_Z0], max: [GRID_X0 + GRID_X - 1, 0, GRID_Z0 + GRID_Z - 1] };
  b.objects.push({
    id: "terrain", label: "Senaatintori · aukio", kind: "terrain",
    position: [0, 0, 1], bounds, color: p.ground, collidable: true, chunkId: "always", sourceId: "senatintori:terrain",
  });
  b.colliders.push({ id: "terrain", min: bounds.min.slice(), max: bounds.max.slice(), kind: "terrain" });
  // Kaupungin maapohja torin ulkopuolella (Space 330 x 290, keskipiste (0, 0, -6)).
  b.box("ground", "Helsingin keskusta · maapohja", "ground", [0, -0.12, -6], [330, 0.12, 290], p.ground, { chunk: "always" });
  // Torin kivilaatta 76 x 62, yläpinta y=0,06, keskipiste Astral (0, 0, 1).
  b.box("square:slab", "Tori · kivilaatta 76x62", "plaza-slab", [0, 0, 1], [76, 0.12, 62], p.ground, { chunk: "plaza" });
  // Vaalea tasanne portaiden edessä (Space 96 x 13, keskipiste (-4, 0,03, 27)
  // -> Astral (-4, -27)); yläpinta y=0,07 eli 1 cm laatan yläpuolella,
  // jotta pinnat eivät ole samassa tasossa.
  b.box("square:apron", "Tori · vaalea tasanne portaiden edessä", "plaza-slab", [-4, 0.05, -27], [96, 0.04, 13], p.apron, { chunk: "plaza", collidable: false });
}

function buildCathedral(b, p) {
  const C = "kirkko";
  b.box("cathedral:podium", "Tuomiokirkko · podium", "building", [-16, 3.5, -70.8], [54, 7, 30.4], p.stone, { chunk: C });
  b.box("cathedral:terrace", "Tuomiokirkko · terassilaatta", "building", [-16, 7.0, -70.8], [55, 0.5, 31.4], p.stone, { chunk: C });
  // Terassin reunamuuri, edestä auki portaiden kohdalla (x -39,6...7,6).
  b.box("cathedral:terrace-wall-left", "Tuomiokirkko · terassimuuri vasen", "building", [-41.55, 7.7, -55.1], [3.9, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-right", "Tuomiokirkko · terassimuuri oikea", "building", [9.55, 7.7, -55.1], [3.9, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-back", "Tuomiokirkko · terassimuuri taka", "building", [-16, 7.7, -86.5], [55, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-west", "Tuomiokirkko · terassimuuri länsi", "building", [-43.5, 7.7, -70.8], [0.6, 0.9, 31.4], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-east", "Tuomiokirkko · terassimuuri itä", "building", [11.5, 7.7, -70.8], [0.6, 0.9, 31.4], p.stone, { chunk: C });
  // Terassin reunakivet: muurien päällä kulkeva tummempi kate
  // (korjauskierros 3) — muuri + kate lukee kaiteena, ei
  // litteänä laatana. Kate on koriste (collidable: false):
  // kävely on terassin pinnalla, ei muurin päällä.
  b.box("cathedral:terrace-cap-left", "Tuomiokirkko · terassin kate vasen", "building", [-41.55, 8.21, -55.1], [4.1, 0.12, 0.8], p.shadow, { chunk: C, collidable: false });
  b.box("cathedral:terrace-cap-right", "Tuomiokirkko · terassin kate oikea", "building", [9.55, 8.21, -55.1], [4.1, 0.12, 0.8], p.shadow, { chunk: C, collidable: false });
  b.box("cathedral:terrace-cap-back", "Tuomiokirkko · terassin kate taka", "building", [-16, 8.21, -86.5], [55.2, 0.12, 0.8], p.shadow, { chunk: C, collidable: false });
  b.box("cathedral:terrace-cap-west", "Tuomiokirkko · terassin kate länsi", "building", [-43.5, 8.21, -70.8], [0.8, 0.12, 31.6], p.shadow, { chunk: C, collidable: false });
  b.box("cathedral:terrace-cap-east", "Tuomiokirkko · terassin kate itä", "building", [11.5, 8.21, -70.8], [0.8, 0.12, 31.6], p.shadow, { chunk: C, collidable: false });
  const [bodyY, bodyH] = cySpan(7.25, 20.75);
  b.box("cathedral:body", "Tuomiokirkko · runko", "building", [-16, bodyY, -72], [36, bodyH, 19], p.stone, { chunk: C });
  const [plinthY, plinthH] = cySpan(7.25, 8.55);
  b.box("cathedral:plinth", "Tuomiokirkko · sokkeli", "building", [-16, plinthY, -72], [37.4, plinthH, 20.4], p.shadow, { chunk: C });
  const [friezeY, friezeH] = cySpan(20.2, 21.58);
  b.box("cathedral:frieze", "Tuomiokirkko · friisi ja räystäs", "building", [-16, friezeY, -72], [37.4, friezeH, 20.4], p.stone, { chunk: C });
  const [roofY, roofH] = cySpan(21.55, 24.65);
  b.trianglePrism("cathedral:roof-x", "Tuomiokirkko · harjakatto x", [-16, roofY, -72], 20.4, roofH, 37.4, p.roof, { chunk: C, rotY: Math.PI / 2 });
  b.trianglePrism("cathedral:roof-z", "Tuomiokirkko · harjakatto z", [-16, roofY, -72], 20.4, roofH, 17, p.roof, { chunk: C });
  const [rearY, rearH] = cySpan(7.25, 19.25);
  b.box("cathedral:rear", "Tuomiokirkko · takaosa", "building", [-16, rearY, -83.4], [16, rearH, 4.2], p.stone, { chunk: C });
  const [rearRoofY, rearRoofH] = cySpan(19.25, 20.5);
  b.trianglePrism("cathedral:rear-roof", "Tuomiokirkko · takaosan katto", [-16, rearRoofY, -83.4], 16, rearRoofH, 4.2, p.roof, { chunk: C });
  // Pääportiikki.
  const [portY, portH] = cySpan(7.25, 8.0);
  b.box("cathedral:portico-platform", "Tuomiokirkko · pääportiikin taso", "building", [-16, portY, -59.9], [24.5, portH, 5.6], p.stone, { chunk: C });
  const [colY, colH] = cySpan(8.0, 18.3);
  const colTop = cy(18.3), colBottom = cy(8.0);
  for (let i = 0; i < 6; i++) {
    const x = -26 + i * 4;
    b.cylinder(`cathedral:column:${i}`, `Tuomiokirkko · pylväs ${i + 1}`, "column", [x, colY, -58.1], 0.55, colH, p.stone, 24, { chunk: C });
    // Kapiteeli + abakus + jalusta (korjauskierros 3): aiemmin
    // pelkkä sileä lieriö. Kapiteeli on pylvään yläpäässä,
    // abakus sen päällä palkistoa kohti, jalusta alapäässä.
    // Kaikki koristeita (collidable: false).
    // Korjauskierros 6, kohta 4: kapiteeli ja jalusta ovat
    // katkaistuja kartioita (frustum), eivät suoria lieriöitä
    // — suora lieriö luki selaimessa litteänä levynä, kun
    // taas levenevä kapiteeli/jalusta lukee pyöreänä
    // muotona; mitat (ala-/yläsäde) ennallaan.
    b.frustum(`cathedral:column:${i}:base`, `Tuomiokirkko · pylvään jalusta ${i + 1}`, "column", [x, colBottom + 0.2, -58.1], 0.72, 0.55, 0.4, p.stone, 24, { chunk: C, collidable: false });
    b.frustum(`cathedral:column:${i}:capital`, `Tuomiokirkko · pylvään kapiteeli ${i + 1}`, "column", [x, colTop - 0.275, -58.1], 0.55, 0.75, 0.55, p.stone, 24, { chunk: C, collidable: false });
    b.box(`cathedral:column:${i}:abacus`, `Tuomiokirkko · pylvään abakus ${i + 1}`, "column", [x, colTop + 0.15, -58.1], [1.7, 0.3, 1.7], p.stone, { chunk: C, collidable: false });
  }
  const [entY, entH] = cySpan(19.2, 20.25);
  b.box("cathedral:portico-entablature", "Tuomiokirkko · pääportiikin palkisto", "building", [-16, entY, -59.9], [25.6, entH, 5.6], p.stone, { chunk: C });
  const [pedY, pedH] = cySpan(20.25, 23.55);
  b.trianglePrism("cathedral:pediment", "Tuomiokirkko · frontoni", [-16, pedY, -59.9], 25.6, pedH, 1.2, p.stone, { chunk: C });
  b.box("cathedral:door", "Tuomiokirkko · pääovi", "door", [-16, cy(10.3), -62.44], [2.9, 5.5, 0.2], p.wood, { chunk: C, collidable: false });
  for (const [i, x] of [-30.8, -20.4, -11.6, -1.2].entries()) {
    b.box(`cathedral:window-front:${i}`, `Tuomiokirkko · etuikkuna ${i + 1}`, "window", [x, cy(13.9), -62.44], [1.7, 5.8, 0.12], p.window, { chunk: C, collidable: false });
    // Ikkunan kehys + kynnys + kaari (korjauskierros 3): aiemmin
    // pelkkä litteä lasilaatta. Kehys on lasia leveämpi/korkeampi
    // ja 0,02 m sen takana, joten se lukee kehyksenä; kynnys
    // työntyy seinästä ulos, kaari (frontoni) istuu päällä.
    b.box(`cathedral:window-front:${i}:frame`, `Tuomiokirkko · etuikkunan kehys ${i + 1}`, "window-frame", [x, cy(13.9), -62.44], [2.1, 6.2, 0.08], p.shadow, { chunk: C, collidable: false });
    b.box(`cathedral:window-front:${i}:sill`, `Tuomiokirkko · etuikkunan kynnys ${i + 1}`, "window-frame", [x, cy(13.9) - 3.025, -62.35], [2.3, 0.25, 0.35], p.stone, { chunk: C, collidable: false });
    b.trianglePrism(`cathedral:window-front:${i}:arch`, `Tuomiokirkko · etuikkunan kaari ${i + 1}`, [x, cy(13.9) + 3.45, -62.44], 2.1, 1.1, 0.14, p.stone, { chunk: C, collidable: false });
  }
  // Sivuportiikit.
  for (const [side, x] of [["west", -35.6], ["east", 3.6]]) {
    b.box(`cathedral:side-portico-${side}`, `Tuomiokirkko · sivuportiikin taso ${side}`, "building", [x, portY, -72], [3.6, portH, 13.5], p.stone, { chunk: C });
    const sColTop = cy(17.3), sColBottom = cy(8.0);
    for (let i = 0; i < 4; i++) {
      const z = -72 + [-4.5, -1.5, 1.5, 4.5][i];
      const [sColY, sColH] = cySpan(8.0, 17.3);
      b.cylinder(`cathedral:side-column-${side}:${i}`, `Tuomiokirkko · sivupylväs ${side} ${i + 1}`, "column", [x, sColY, z], 0.5, sColH, p.stone, 24, { chunk: C });
      // Kapiteeli + abakus + jalusta, kuten pääportiikissa
      // (korjauskierros 6, kohta 4: frustum, ei suora lieriö).
      b.frustum(`cathedral:side-column-${side}:${i}:base`, `Tuomiokirkko · sivupylvään jalusta ${side} ${i + 1}`, "column", [x, sColBottom + 0.2, z], 0.65, 0.5, 0.4, p.stone, 24, { chunk: C, collidable: false });
      b.frustum(`cathedral:side-column-${side}:${i}:capital`, `Tuomiokirkko · sivupylvään kapiteeli ${side} ${i + 1}`, "column", [x, sColTop - 0.25, z], 0.5, 0.68, 0.5, p.stone, 24, { chunk: C, collidable: false });
      b.box(`cathedral:side-column-${side}:${i}:abacus`, `Tuomiokirkko · sivupylvään abakus ${side} ${i + 1}`, "column", [x, sColTop + 0.15, z], [1.5, 0.3, 1.5], p.stone, { chunk: C, collidable: false });
    }
    const [sPedY, sPedH] = cySpan(19.22, 21.92);
    b.trianglePrism(`cathedral:side-pediment-${side}`, `Tuomiokirkko · sivupääty ${side}`, [x, sPedY, -72], 13.5, sPedH, 3.6, p.stone, { chunk: C, rotY: Math.PI / 2 });
    b.box(`cathedral:side-door-${side}`, `Tuomiokirkko · sivuovi ${side}`, "door", [side === "west" ? -34.08 : 2.08, cy(9.75), -72], [0.2, 5.0, 2.6], p.wood, { chunk: C, collidable: false });
  }
  for (const [i, x, y, z] of [[0, -29.5, 13.9, -81.56], [1, -2.5, 13.9, -81.56], [2, -20.5, 13.4, -85.56], [3, -11.5, 13.4, -85.56]]) {
    b.box(`cathedral:window-rear:${i}`, `Tuomiokirkko · takaikkuna ${i + 1}`, "window", [x, cy(y), z], [1.7, 5.8, 0.12], p.window, { chunk: C, collidable: false });
    // Kehys + kynnys + kaari, kuten edessä (kynnys ulospäin -z).
    b.box(`cathedral:window-rear:${i}:frame`, `Tuomiokirkko · takaikkunan kehys ${i + 1}`, "window-frame", [x, cy(y), z], [2.1, 6.2, 0.08], p.shadow, { chunk: C, collidable: false });
    b.box(`cathedral:window-rear:${i}:sill`, `Tuomiokirkko · takaikkunan kynnys ${i + 1}`, "window-frame", [x, cy(y) - 3.025, z - 0.09], [2.3, 0.25, 0.35], p.stone, { chunk: C, collidable: false });
    b.trianglePrism(`cathedral:window-rear:${i}:arch`, `Tuomiokirkko · takaikkunan kaari ${i + 1}`, [x, cy(y) + 3.45, z], 2.1, 1.1, 0.14, p.stone, { chunk: C, collidable: false });
  }
  // 4 kulmatornia.
  for (let i = 0; i < 4; i++) {
    const x = i % 2 === 0 ? -30 : -2, z = i < 2 ? -66 : -78;
    const [tY, tH] = cySpan(18, 27);
    b.box(`cathedral:tower:${i}:body`, `Tuomiokirkko · kulmatorni ${i + 1}`, "building", [x, tY, z], [5.6, tH, 5.6], p.stone, { chunk: C });
    // Rumpu (korjauskierros 5, kohta 1): rumpu alkaa tornin
    // päältä (27), aiemmin 27,6 — välissä oli 0,69 m taivasta,
    // joten sivukupolit näyttivät leijuvan.
    const [dY, dH] = cySpan(27, 29.6);
    b.cylinder(`cathedral:tower:${i}:drum`, `Tuomiokirkko · kulmatornin rumpu ${i + 1}`, "drum", [x, dY, z], 2.4, dH, p.stone, 16, { chunk: C });
    // Rumpukate (korjauskierros 5, kohta 1): kupolin alareuna
    // (r 2,8) on rumpua (r 2,4) leveämpi — kate (r 2,8) sulkee
    // liitoksen, jotta kupoli ei näytä leijuvan rummun päällä.
    const [cornY, cornH] = cySpan(29.3, 29.6);
    b.cylinder(`cathedral:tower:${i}:cornice`, `Tuomiokirkko · kulmatornin rumpukate ${i + 1}`, "drum", [x, cornY, z], 2.8, cornH, p.stone, 16, { chunk: C, collidable: false });
    // Kupoli patinoitua kuparia (p.copper) ja sileämpi (20 lohkoa).
    b.dome(`cathedral:tower:${i}:dome`, `Tuomiokirkko · kulmatornin kupoli ${i + 1}`, [x, cy(29.6), z], 2.8, p.copper, 20, 5, { chunk: C });
    // Lyhty (korjauskierros 4, portattu presetille
    // kierroksella 5): lyhdyn ala on kupolin huipulla
    // (cy(29.6)+2,8 = 35,63), aiemmin 36,03 eli 0,4 m ilmassa.
    const towerDomeApexY = cy(29.6) + 2.8;
    const [lY, lH] = cySpan(cyInv(towerDomeApexY), cyInv(towerDomeApexY + 1.15));
    b.cylinder(`cathedral:tower:${i}:lantern`, `Tuomiokirkko · kulmatornin lyhty ${i + 1}`, "drum", [x, lY, z], 0.5, lH, p.stone, 10, { chunk: C });
    // Risti (korjauskierros 4, portattu presetille): risti
    // alkaa lyhdyn päältä, aiemmin 0,4 m ylempää.
    const [crY, crH] = cySpan(cyInv(towerDomeApexY + 1.15), cyInv(towerDomeApexY + 3.45));
    // Risti poikkipuineen: aiemmin yksi 0,6 m syvä laatta.
    b.box(`cathedral:tower:${i}:cross`, `Tuomiokirkko · kulmatornin risti ${i + 1}`, "cross", [x, crY, z], [0.15, crH, 0.15], p.gold, { chunk: C, collidable: false });
    b.box(`cathedral:tower:${i}:cross-bar`, `Tuomiokirkko · kulmatornin ristin poikkipuu ${i + 1}`, "cross", [x, crY + 0.45, z], [0.7, 0.15, 0.15], p.gold, { chunk: C, collidable: false });
  }
  // Keskusrumpu, pylväät ja keskikupoli (huippu skaalattuna 47,04 m).
  const DOME_BASE_Y = 47.04 - 6.95;
  const [drumBaseY, drumBaseH] = cySpan(22.1, 24.3);
  b.cylinder("cathedral:drum-base", "Tuomiokirkko · keskus­rummun jalusta", "drum", [-16, drumBaseY, -72], 8.7, drumBaseH, p.stone, 8, { chunk: C });
  // Rumpu (korjauskierros 4, portattu presetille
  // kierroksella 5): rumpu nousee kupolin alareunaan asti
  // (DOME_BASE_Y + 0,01, jotta liitoksessa ei ole rakoa),
  // aiemmin se päättyi 2,8 m kupolin alle.
  const [drumY, drumH] = cySpan(24.3, cyInv(DOME_BASE_Y + 0.01));
  b.cylinder("cathedral:drum", "Tuomiokirkko · keskus­rumpu", "drum", [-16, drumY, -72], 6.5, drumH, p.stone, 24, { chunk: C });
  // Rummun pylväät (korjauskierros 4, portattu presetille):
  // pylväät nousevat kupolin alareunan alle (DOME_BASE_Y -
  // 0,05), aiemmin ne päättyivät 3,1 m alle.
  const drumColTop = cyInv(DOME_BASE_Y - 0.05);
  for (let i = 0; i < 12; i++) {
    // Korjauskierros 7, kohta 6: kellotaulut ovat nyt neljällä
    // sivulla, joten myös muut ilmansuuntien pylväät (i = 0
    // itä, i = 6 länsi, i = 9 pohjoinen) jätetään pois — ne
    // leikkaisivat tauluja kuten etukeskimmäinen (i = 3)
    // aiemmin. Kolonnadissa on nyt 8 pylvästä, kellolle jää
    // aukko jokaiselle sivulle.
    if (i === 0 || i === 3 || i === 6 || i === 9) continue;
    const a = 2 * Math.PI * i / 12;
    const [cY, cH] = cySpan(24.8, drumColTop);
    const cx = -16 + 6.85 * Math.cos(a), cz = -72 + 6.85 * Math.sin(a);
    b.cylinder(`cathedral:drum-column:${i}`, `Tuomiokirkko · rummun pylväs ${i + 1}`, "column", [cx, cY, cz], 0.32, cH, p.stone, 24, { chunk: C });
    // Kapiteeli + jalusta rummun pylväille (korjauskierros 3;
    // korjauskierros 6, kohta 4: frustum + 24 lohkoa, kuten
    // pääportiikin pylväissä — suora 16-lohkoinen lieriö
    // luki kulmikkaana suorakaiteena).
    b.frustum(`cathedral:drum-column:${i}:base`, `Tuomiokirkko · rummun pylvään jalusta ${i + 1}`, "column", [cx, cy(24.8) + 0.175, cz], 0.45, 0.32, 0.35, p.stone, 24, { chunk: C, collidable: false });
    b.frustum(`cathedral:drum-column:${i}:capital`, `Tuomiokirkko · rummun pylvään kapiteeli ${i + 1}`, "column", [cx, cy(drumColTop) - 0.2, cz], 0.32, 0.45, 0.4, p.stone, 24, { chunk: C, collidable: false });
  }
  // Kupolin renkaat (korjauskierros 6, kohta 1): kierroksen 5
  // katkaistu kartio EI toiminut selaimessa — sen litteät
  // kansilevyt (ylä- ja alakansi, täysi kiekko) näkyivät
  // levyinä kupolin läpi, ja säde oli laskettu ideaalipallon
  // pinnasta, kun taas piirretty kupoli on 7-tasoinen
  // fasetti (jänne leikkaa palloa 0,05–0,09 m) — rengas
  // työntyi fasettien yli. Nyt kansiton helmi: avoin
  // nauha, jonka säde seuraa PIIRRETYN fasetin pintaa
  // (domeFacetR, jänteiden välinen suora) + kupera
  // helmiprofiili (0 reunoilla, +0,05 m keskellä) — ei
  // kantta, ei levyä, ei leikkausta; helmi nousee
  // kupolista ja painuu siihen takaisin reunoillaan.
  const DOME_LEVELS = 7, DOME_R = 6.95;
  const domeLevelR = (j) => DOME_R * Math.cos((Math.PI / 2) * j / DOME_LEVELS);
  const domeLevelH = (j) => DOME_R * Math.sin((Math.PI / 2) * j / DOME_LEVELS);
  const domeFacetR = (h) => {
    if (h <= 0) return DOME_R;
    for (let j = 0; j < DOME_LEVELS; j++) {
      const h0 = domeLevelH(j), h1 = domeLevelH(j + 1);
      if (h <= h1) {
        const r0 = domeLevelR(j), r1 = domeLevelR(j + 1);
        return r0 + (r1 - r0) * (h - h0) / (h1 - h0);
      }
    }
    return 0;
  };
  // Helmen sivut on suunnattu ulospäin kuten lieriön
  // (alarengas i, ylärengas i, ylärengas n, alarengas n);
  // kansia ei ole — nauhan reunat ovat kupolin pinnalla.
  const domeRingBeadGeometry = (yc, half) => {
    const segments = 24, steps = 6, points = [];
    for (let s = 0; s <= steps; s++) {
      const y = yc - half + (2 * half * s) / steps;
      const r = domeFacetR(y - DOME_BASE_Y) + 0.05 * Math.sin(Math.PI * s / steps);
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments;
        points.push([-16 + r * Math.cos(a), y, -72 + r * Math.sin(a)]);
      }
    }
    const faces = [], edges = [];
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < segments; i++) {
        const n = (i + 1) % segments;
        const a = s * segments + i, b = s * segments + n;
        const c = (s + 1) * segments + n, d = (s + 1) * segments + i;
        faces.push([a, d, c, b]);
        edges.push([a, b], [a, d]);
      }
    }
    return { points, faces, edges };
  };
  for (const [i, y] of [[0, 36.2], [1, 38.6], [2, 40.6]]) {
    const yc = cy(y), half = 0.09;
    b.multi(`cathedral:dome-ring:${i}`, `Tuomiokirkko · kupolin rengas ${i + 1}`, "drum",
      [domeRingBeadGeometry(yc, half)], p.copperDark, { chunk: C, collidable: false });
  }
  // Pääkupoli patinoitua kuparia (p.copper) ja sileämpi (32 lohkoa).
  // Huippu yhä 47,04 m — kristallipaikka ja kehystys eivät muutu.
  b.dome("cathedral:dome", "Tuomiokirkko · pääkupoli", [-16, DOME_BASE_Y, -72], 6.95, p.copper, 32, 7, { chunk: C });
  const [lantY, lantH] = cySpan(41.7, 43.7);
  b.cylinder("cathedral:lantern", "Tuomiokirkko · kupolin lyhty", "drum", [-16, lantY, -72], 1.15, lantH, p.stone, 12, { chunk: C });
  b.dome("cathedral:lantern-dome", "Tuomiokirkko · lyhdyn pikkukupoli", [-16, cy(43.7), -72], 1.28, p.copper, 16, 5, { chunk: C });
  // Ristin pallo (korjauskierros 4, portattu presetille
  // kierroksella 5): pallo istuu 0,09 m lyhdyn pikkukupolin
  // huipussa (cy(43.7)+1,28 = 50,24), aiemmin 0,61 m sen
  // yläpuolella ilmassa.
  b.sphere("cathedral:cross-ball", "Tuomiokirkko · ristin pallo", "cross", [-16, cy(43.7) + 1.28 + 0.34, -72], 0.43, p.gold, 10, 6, { chunk: C, collidable: false });
  const [crossY, crossH] = cySpan(45.35, 48.10);
  // Risti poikkipuineen: aiemmin yksi 0,7 m syvä laatta.
  b.box("cathedral:cross", "Tuomiokirkko · kultainen risti", "cross", [-16, crossY, -72], [0.18, crossH, 0.18], p.gold, { chunk: C, collidable: false });
  b.box("cathedral:cross-bar", "Tuomiokirkko · kultaisen ristin poikkipuu", "cross", [-16, crossY + 0.7, -72], [1.1, 0.18, 0.18], p.gold, { chunk: C, collidable: false });
  // Kellotaulut neljälle sivulle (korjauskierros 7, kohta 6):
  // aiemmin vain etelässä. Jokainen taulu on rummun pinnalla
  // (säde 6,5): etelä z=-65,5, pohjoinen z=-78,5, itä x=-9,5,
  // länsi x=-22,5; kehys 1,75 / taulu 1,6, taulu 0,06 m
  // kehyksen etupinnasta ulos. Itä/länsi-kiekot ovat
  // rotZ-käännettyjä lieriöitä (akseli x), pohjoinen rotX
  // kuten etelä (akseli z). Kehys + taulu ovat lajia "clock"
  // (LOD-detail); viisarit ovat lajia "clock-hand"
  // (korjauskierros 6, kohta 5): ne jätetään pois
  // staattisista eristä ja piirretään dynaamisina mesheinä,
  // jotka seuraavat kohtauksen kellonaikaa — staattinen
  // 10:10-viisari jäisi muuten taulun päälle väärään aikaan.
  // Staattiset viisarit ovat vain etelätaululla.
  const clockY = cy(31.9);
  b.cylinder("cathedral:clock-rim", "Tuomiokirkko · kellon kehys", "clock", [-16, clockY, -65.42], 1.75, 0.12, p.shadow, 16, { chunk: C, collidable: false, rotX: Math.PI / 2 });
  b.cylinder("cathedral:clock-face", "Tuomiokirkko · kellotaulu", "clock", [-16, clockY, -65.36], 1.6, 0.1, "#f5f2e8", 16, { chunk: C, collidable: false, rotX: Math.PI / 2 });
  b.cylinder("cathedral:clock-rim-north", "Tuomiokirkko · kellon kehys pohjoinen", "clock", [-16, clockY, -78.58], 1.75, 0.12, p.shadow, 16, { chunk: C, collidable: false, rotX: Math.PI / 2 });
  b.cylinder("cathedral:clock-face-north", "Tuomiokirkko · kellotaulu pohjoinen", "clock", [-16, clockY, -78.64], 1.6, 0.1, "#f5f2e8", 16, { chunk: C, collidable: false, rotX: Math.PI / 2 });
  b.cylinder("cathedral:clock-rim-east", "Tuomiokirkko · kellon kehys itä", "clock", [-9.42, clockY, -72], 1.75, 0.12, p.shadow, 16, { chunk: C, collidable: false, rotZ: Math.PI / 2 });
  b.cylinder("cathedral:clock-face-east", "Tuomiokirkko · kellotaulu itä", "clock", [-9.36, clockY, -72], 1.6, 0.1, "#f5f2e8", 16, { chunk: C, collidable: false, rotZ: Math.PI / 2 });
  b.cylinder("cathedral:clock-rim-west", "Tuomiokirkko · kellon kehys länsi", "clock", [-22.58, clockY, -72], 1.75, 0.12, p.shadow, 16, { chunk: C, collidable: false, rotZ: Math.PI / 2 });
  b.cylinder("cathedral:clock-face-west", "Tuomiokirkko · kellotaulu länsi", "clock", [-22.64, clockY, -72], 1.6, 0.1, "#f5f2e8", 16, { chunk: C, collidable: false, rotZ: Math.PI / 2 });
  b.beam("cathedral:clock-hour", "Tuomiokirkko · kellon tuntiviisari", "clock-hand", [-16, clockY, -65.3], [-16 - 0.55, clockY + 0.55, -65.3], 0.14, 0.06, "#23262c", { chunk: C, collidable: false });
  b.beam("cathedral:clock-minute", "Tuomiokirkko · kellon minuuttiviisari", "clock-hand", [-16, clockY, -65.3], [-16 + 0.75, clockY + 0.95, -65.3], 0.1, 0.06, "#23262c", { chunk: C, collidable: false });
  // 12 apostolia katolla (Space-paikat, z käännetty).
  const apostles = [
    [-27.9, 20.25, -58.1], [-16, 20.25, -58.1], [-4.1, 20.25, -58.1],
    [-33.6, 21.58, -62.8], [-24.8, 21.58, -62.8], [-16, 21.58, -62.8], [-7.2, 21.58, -62.8], [1.6, 21.58, -62.8],
    [-27.9, 21.58, -81.2], [-20, 21.58, -81.2], [-12, 21.58, -81.2], [-4.1, 21.58, -81.2],
  ];
  apostles.forEach(([x, y, z], i) => {
    // Apostoli jalustoineen + vartaloineen + päineen
    // (korjauskierros 3): aiemmin yksi 0,5×1,85 m laatikko.
    // Jalusta harmaata, vartalo + pää kiveä; korkeus yhä
    // ~1,9 m, paikka sama. Kaikki kind "apostle" (LOD-detail).
    const baseY = cy(y);
    b.box(`cathedral:apostle:${i}:pedestal`, `Tuomiokirkko · apostolin jalusta ${i + 1}`, "apostle", [x, baseY + 0.175, z], [0.7, 0.35, 0.7], p.shadow, { chunk: C, collidable: false });
    // Vartalo kahtena osana (korjauskierros 5, sivuhuomio):
    // leveämpi kaapu alaosassa + kapeampi torso — aiemmin yksi
    // suorakaide, joka luki pienenä valkoisena nappulana ilman
    // hahmoa. Korkeus yhä ~1,9 m, paikka sama.
    b.box(`cathedral:apostle:${i}:robe`, `Tuomiokirkko · apostolin kaapu ${i + 1}`, "apostle", [x, baseY + 0.725, z], [0.62, 0.75, 0.46], p.stone, { chunk: C, collidable: false });
    b.box(`cathedral:apostle:${i}`, `Tuomiokirkko · apostoli ${i + 1}`, "apostle", [x, baseY + 1.4, z], [0.46, 0.6, 0.36], p.stone, { chunk: C, collidable: false });
    b.sphere(`cathedral:apostle:${i}:head`, `Tuomiokirkko · apostolin pää ${i + 1}`, "apostle", [x, baseY + 1.74, z], 0.24, p.stone, 10, 6, { chunk: C, collidable: false });
  });
  // Terassilamput ja Suomen liput.
  for (const [i, x] of [[0, -30.5], [1, -1.5]]) {
    b.cylinder(`cathedral:terrace-lamp:${i}:post`, `Tuomiokirkko · terassilamppu ${i + 1}`, "lamp-post", [x, TERRACE_Y + 1.8, -56.4], 0.09, 3.6, p.shadow, 10, { chunk: C });
    b.sphere(`cathedral:terrace-lamp:${i}:globe`, `Tuomiokirkko · terassilampun pallo ${i + 1}`, "light-sphere", [x, TERRACE_Y + 3.85, -56.4], 0.3, p.lamp, 10, 6, { chunk: C, collidable: false });
  }
  // 2 lisälyhtyä terassin etukulmiin, portaiden aukon
  // molemmin puolin (korjauskierros 3). Uudet pylväät ovat
  // koristeita (collidable: false), jotta törmäyslaatikot
  // (619) eivät kasva eivätkä kehystyksen säteet katkea.
  for (const [i, x] of [[2, -38], [3, 6]]) {
    b.cylinder(`cathedral:terrace-lamp:${i}:post`, `Tuomiokirkko · terassilamppu ${i + 1}`, "lamp-post", [x, TERRACE_Y + 1.8, -56.4], 0.09, 3.6, p.shadow, 10, { chunk: C, collidable: false });
    b.sphere(`cathedral:terrace-lamp:${i}:globe`, `Tuomiokirkko · terassilampun pallo ${i + 1}`, "light-sphere", [x, TERRACE_Y + 3.85, -56.4], 0.3, p.lamp, 10, 6, { chunk: C, collidable: false });
  }
  for (const [i, x] of [[0, -36], [1, 4]]) {
    b.cylinder(`cathedral:flag:${i}:pole`, `Tuomiokirkko · lipputanko ${i + 1}`, "lamp-post", [x, TERRACE_Y + 4.5, -56.4], 0.06, 9, p.shadow, 8, { chunk: C });
    b.box(`cathedral:flag:${i}:cloth`, `Tuomiokirkko · Suomen lippu ${i + 1}`, "flag", [x, TERRACE_Y + 8.05, -56.4], [2.4, 1.5, 0.08], "#e8eef4", { chunk: C, collidable: false });
  }
}

function buildSteps(b, p) {
  const C = "kirkko";
  for (let i = 0; i < 9; i++) {
    const y = (i + 0.5) * 0.55, z = -(33.5 + i * 1.7);
    // Portaat harmaata graniittia (korjauskierros 3): aiemmin
    // sama vaalea kivi kuin julkisivu (p.stone).
    b.box(`cathedral:step:${i}`, `Tuomiokirkko · porras ${i + 1}`, "step", [-16, y, z], [46, 0.55, 1.85], p.granite, { chunk: C });
    // Nokkalista askelman etureunaan: tummempi 0,5 m korkea
    // lista nousee juuri askelman pintaan asti, joten se
    // lukee portaan rajana eikä muuta kävelykorkeutta.
    b.box(`cathedral:step:${i}:nosing`, `Tuomiokirkko · portaan nokkalista ${i + 1}`, "step", [-16, y, z + 0.935], [46, 0.5, 0.06], p.shadow, { chunk: C, collidable: false });
  }
  b.box("cathedral:landing", "Tuomiokirkko · porrastasanne", "step", [-16, 2.6, -49.5], [46, 5.2, 5], p.granite, { chunk: C });
  b.box("cathedral:step-upper:0", "Tuomiokirkko · jatkoaskelma 1", "step", [-16, 2.95, -52.9], [46, 5.9, 1.8], p.granite, { chunk: C });
  b.box("cathedral:step-upper:1", "Tuomiokirkko · jatkoaskelma 2", "step", [-16, 3.3, -54.7], [46, 6.6, 1.8], p.granite, { chunk: C });
  for (const x of [-39.6, 7.6]) {
    b.box(`cathedral:cheek:${x < 0 ? "west" : "east"}-low`, `Tuomiokirkko · poskikivi ala ${x < 0 ? "länsi" : "itä"}`, "step", [x, 1.5, -40.5], [0.9, 3.0, 15], p.stone, { chunk: C });
    b.box(`cathedral:cheek:${x < 0 ? "west" : "east"}-high`, `Tuomiokirkko · poskikivi ylä ${x < 0 ? "länsi" : "itä"}`, "step", [x, 1.8, -52.7], [1.5, 3.6, 3.6], p.stone, { chunk: C });
  }
  // Kaiteiden pylväät (kalteva kaide korvattu pylväillä v1:ssä).
  for (const x of [-30, -16, -2]) {
    for (let i = 0; i < 5; i++) {
      const z = -(34.5 + i * 3.2);
      const baseY = 0.55 + ((-z) - 33.5) * (4.4 / 13.6);
      b.cylinder(`cathedral:railing:${x}:${i}`, `Tuomiokirkko · kaidepylväs x=${x} ${i + 1}`, "lamp-post", [x, baseY + 0.5, z], 0.05, 1.0, p.shadow, 8, { chunk: C, collidable: false });
    }
    // Kalteva käsijohde pylväiden päiden kautta (korjauskierros 3):
    // beam-palkki ensimmäisen pylvään päästä viimeisen päähän.
    // Pylväiden päät: z=-34,5 -> y=1,87; z=-47,3 -> y=6,01.
    b.beam(`cathedral:railing:${x}:rail`, `Tuomiokirkko · kaide x=${x}`, "lamp-post", [x, 1.87, -34.5], [x, 6.01, -47.3], 0.12, 0.12, p.shadow, { chunk: C, collidable: false });
  }
}

function buildStatue(b, p, mode) {
  if (mode === "none") return;
  const C = "plaza", cx = 3, cz = 5;
  // Patsaan medaljonki + rengas (Space: kiekko r 6,25, väri #7d6252,
  // y 0,075; rengas r 5,9..6,25, väri #b3a28c, y 0,088). Astralissa
  // kiekko on 0,03 m paksu lieriö (yläpinta 0,085) ja rengas sen
  // päällä (0,085..0,095), jotta pinnat eivät ole samassa tasossa.
  b.cylinder("square:statue-medallion", "Aleksanteri II · medaljonki", "medallion", [cx, 0.07, cz], 6.25, 0.03, "#7d6252", 36, { chunk: C, collidable: false });
  b.multi("square:statue-ring", "Aleksanteri II · rengas", "statue-ring",
    [ringSectorGeometry(cx, cz, 5.9, 6.25, 0, Math.PI * 2, 0.085, 0.095, 36)], "#b3a28c", { chunk: C, collidable: false });
  b.cylinder("square:statue-base:0", "Aleksanteri II · jalusta ala", "statue-plinth", [cx, 0.25, cz], 4.8, 0.5, p.pedestal, 24, { chunk: C });
  b.cylinder("square:statue-base:1", "Aleksanteri II · jalusta ylä", "statue-plinth", [cx, 0.75, cz], 3.65, 0.55, p.pedestal, 24, { chunk: C });
  b.cylinder("square:statue-column", "Aleksanteri II · pylväs", "statue-plinth", [cx, 3.3, cz], 1.95, 4.6, p.pedestal, 4, { chunk: C, phase: Math.PI / 4 });
  b.box("square:statue-cap", "Aleksanteri II · kansi", "statue-plinth", [cx, 5.85, cz], [2.7, 0.5, 2.7], p.pedestal, { chunk: C });
  if (mode === "full") {
    b.box("square:statue-figure:legs", "Aleksanteri II · hahmo jalat", "statue-figure", [cx, 6.78, cz], [0.8, 1.37, 0.5], p.shadow, { chunk: C });
    b.box("square:statue-figure:torso", "Aleksanteri II · hahmo torso", "statue-figure", [cx, 8.2, cz], [1.1, 1.4, 0.7], p.shadow, { chunk: C });
    b.sphere("square:statue-figure:head", "Aleksanteri II · hahmo pää", "statue-figure", [cx, 9.25, cz], 0.32, p.stone, 10, 6, { chunk: C });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = cx + 2.55 * Math.cos(a), z = cz + 2.55 * Math.sin(a);
      b.cylinder(`square:statue-allegory:${i}`, `Aleksanteri II · allegoria ${i + 1}`, "statue-figure", [x, 1.96, z], 0.35, 1.9, p.stone, 10, { chunk: C });
      b.sphere(`square:statue-allegory:${i}:head`, `Aleksanteri II · allegorian pää ${i + 1}`, "statue-figure", [x, 2.85, z], 0.18, p.stone, 8, 5, { chunk: C, collidable: false });
    }
  }
}

function buildChristmasTree(b, p, lightMode) {
  const C = "plaza", x = -17, z = -3;
  b.cylinder("market:tree:trunk", "Joulukuusi · runko", "tree-trunk", [x, 0.8, z], 0.42, 1.6, p.wood, 12, { chunk: C });
  for (let i = 0; i < 9; i++) {
    const r = 4.85 - i * 0.495, y = 5.2 + i * 2.05;
    b.cone(`market:tree:layer:${i}`, `Joulukuusi · oksakerros ${i + 1}`, "tree-layer", [x, y, z], r, 4.4, i === 0 ? p.darkTree : p.tree, 20, { chunk: C });
  }
  b.sphere("market:tree:star", "Joulukuusi · tähti", "tree-glow", [x, 19.7, z], 0.5, p.gold, 10, 6, { chunk: C, collidable: false });
  if (lightMode === "spheres") {
    for (let i = 0; i < 20; i++) {
      const angle = 2 * Math.PI * i / 20, y = 3.2 + (i % 5) * 1.25, r = 2.6 - (i % 5) * 0.42;
      b.sphere(`market:tree:light:${i}`, `Joulukuusi · valo ${i + 1}`, "light-sphere", [x + r * Math.cos(angle), y, z + r * Math.sin(angle)], 0.12, p.light, 8, 5, { chunk: C, collidable: false });
    }
  } else if (lightMode === "cone") {
    b.cone("market:tree:glow", "Joulukuusi · yhtenäinen valo", "tree-glow", [x, 6.8, z], 2.7, 7.8, p.light, 24, { chunk: C, collidable: false });
  }
}

function buildMarket(b, p) {
  const stalls = [];
  for (let i = 0; i < 6; i++) stalls.push([14 + i * 5.6, -9, 0]);
  for (let i = 0; i < 6; i++) stalls.push([15.4 + i * 5.6, -15.5, 0]);
  for (let i = 0; i < 5; i++) stalls.push([14 + i * 5.6, -22, 0]);
  for (let i = 0; i < 5; i++) stalls.push([16 + i * 5.8, -2.5, -Math.PI]);
  for (let i = 0; i < 5; i++) stalls.push([18.5 + i * 5.8, 4, 0]);
  for (let i = 0; i < 6; i++) stalls.push([-41 + i * 5.7, 13.5, 0]);
  for (let i = 0; i < 4; i++) stalls.push([-38 + i * 5.7, 6.5, -Math.PI]);
  stalls.push([-9.5, -9.5, -0.92 * Math.PI]);
  stalls.push([-24, -12.5, -Math.PI]);
  stalls.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.box(`market:stall:${i}:body`, `Joulutori · koju ${i + 1} · runko`, "stall", [x, 1.175, z], [3.1, 2.35, 2.5], p.wood, { chunk, rotY });
    b.box(`market:stall:${i}:roof`, `Joulutori · koju ${i + 1} · katto`, "stall-roof", [x, 2.45, z], [3.6, 0.45, 2.9], p.roofWood, { chunk, rotY });
    const fx = x + 1.25 * Math.sin(rotY), fz = z + 1.25 * Math.cos(rotY);
    b.box(`market:stall:${i}:counter`, `Joulutori · koju ${i + 1} · tiski`, "stall-counter", [fx, 1.0, fz], [2.8, 0.8, 0.28], p.trim, { chunk, rotY });
  });
  return stalls.length;
}

function buildCarousel(b, p) {
  const C = "plaza", x = 15, z = 11;
  b.cylinder("square:carousel:platform", "Karuselli · alusta", "carousel", [x, 0.2, z], 3.5, 0.4, p.trim, 24, { chunk: C });
  b.cylinder("square:carousel:column", "Karuselli · keskipylväs", "carousel", [x, 2.0, z], 0.55, 3.4, p.gold, 12, { chunk: C });
  for (let i = 0; i < 8; i++) {
    const a = 2 * Math.PI * i / 8;
    const px = x + 3.0 * Math.cos(a), pz = z + 3.0 * Math.sin(a);
    b.cylinder(`square:carousel:pole:${i}`, `Karuselli · pylväs ${i + 1}`, "carousel", [px, 1.85, pz], 0.06, 2.9, p.gold, 8, { chunk: C, collidable: false });
    const hx = x + 2.55 * Math.cos(a), hz = z + 2.55 * Math.sin(a);
    b.box(`square:carousel:horse:${i}`, `Karuselli · hevonen ${i + 1}`, "carousel", [hx, i % 2 === 0 ? 1.15 : 1.5, hz], [0.85, 0.5, 0.3], p.roofWood, { chunk: C, rotY: -a, collidable: false });
  }
  b.cylinder("square:carousel:rim", "Karuselli · katon reunalista", "carousel", [x, 3.35, z], 3.55, 0.5, p.trim, 24, { chunk: C });
  b.cone("square:carousel:roof", "Karuselli · katto", "carousel", [x, 4.35, z], 4.1, 1.9, p.roof, 24, { chunk: C });
}

function buildBuilding(b, p, id, label, cx, cz, w, h, d, roofH, rotY, chunk, withPortico = 0) {
  b.box(`${id}:body`, `${label} · runko`, "building", [cx, h / 2, cz], [w, h, d], p.building, { chunk, rotY });
  // Räystäslista Space-mallin building()-funktion tapaan: runkoa
  // 0,7 m isompi laatikko, y h+0,2 (Space #f0ead8, presetissä kivi).
  // Kattokorkeudella oleva uloke, ei maan este: collidable false.
  b.box(`${id}:cornice`, `${label} · räystäs`, "cornice", [cx, h + 0.2, cz], [w + 0.7, 0.55, d + 0.7], p.stone, { chunk, rotY, collidable: false });
  // Harja kulkee Space-mallin gableRoofin tapaan paikallista x-akselia
  // (leveys) pitkin: trianglePrismin harja on paikallisen z-akselin
  // suuntainen, joten leveys/syvyys vaihdetaan ja käännetään π/2 lisää
  // (sama kaava kuin täytekortteleilla). Jalanjälki säilyy w x d.
  b.trianglePrism(`${id}:roof`, `${label} · katto`, [cx, h + 0.45 + roofH / 2, cz], d, roofH, w, p.buildingRoof, { chunk, rotY: rotY + Math.PI / 2 });
  const chimneys = Math.max(2, Math.floor(w / 14));
  for (let i = 0; i < chimneys; i++) {
    const along = -w / 4 + i * (w / 2 / Math.max(1, chimneys - 1));
    const ox = Math.cos(rotY) * along, oz = -Math.sin(rotY) * along;
    b.box(`${id}:chimney:${i}`, `${label} · savupiippu ${i + 1}`, "building", [cx + ox, h + 0.45 + roofH + 0.6, cz + oz], [1.1, 1.8, 1.1], p.shadow, { chunk, collidable: false });
  }
  if (withPortico > 0) {
    // Portiikki julkisivun puolelle (rotY 0 = pohjoinen/-z, -pi/2 = länsi/-x jne.).
    const fx = Math.sin(rotY), fz = Math.cos(rotY);
    const faceX = cx - fx * (d / 2), faceZ = cz - fz * (d / 2);
    b.box(`${id}:portico`, `${label} · portiikki`, "building", [faceX - fx * 1.5, 0.4, faceZ - fz * 1.5], [withPortico, 0.8, 3], p.stone, { chunk, rotY });
    for (let i = 0; i < 4; i++) {
      const along = -withPortico / 2 + 1.5 + i * ((withPortico - 3) / 3);
      const px = faceX - fx * 2.5 + Math.cos(rotY) * along;
      const pz = faceZ - fz * 2.5 - Math.sin(rotY) * along;
      b.cylinder(`${id}:portico-column:${i}`, `${label} · portiikin pylväs ${i + 1}`, "column", [px, 3.4, pz], 0.4, 6, p.stone, 12, { chunk });
    }
  }
}

const SEDERHOLM_WALL = "#8fa3b0"; // siniharmaa julkisivu (valittu sävy, ei mitattu valokuvasta)

/**
 * Sederholmin talo erikseen: runko siniharmaana, räystäs, mansardi-
 * katto (uusi primitiivi) + 3 kattolyhtyä / pitkä sivu. Mitat Space-
 * mallista (22 x 11 x 13 m); katon mittasuhteet (alalape 1,9 m /
 * 1,2 m, ylälappe 1,1 m / 2,6 m, laki 15,1 x 6,1 m) ja lyhtyjen
 * määrä (3+3) ovat likiarvoja — todellisesta katosta ei ole
 * mittoja lähteissä, vain "korkea mansardikatto" ja "kattolyhdyt".
 * Kokonaiskorkeus 14,45 m (Space-harjakatto 14,25 m).
 */
function buildSederholm(b, p, id, label, cx, cz, w, h, d, rotY, chunk) {
  b.box(`${id}:body`, `${label} · runko`, "building", [cx, h / 2, cz], [w, h, d], SEDERHOLM_WALL, { chunk, rotY });
  b.box(`${id}:cornice`, `${label} · räystäs`, "cornice", [cx, h + 0.2, cz], [w + 0.7, 0.55, d + 0.7], p.stone, { chunk, rotY, collidable: false });
  const baseY = h + 0.45;
  b.multi(`${id}:roof`, `${label} · mansardikatto`, "mansard-roof",
    [mansardRoofGeometry([cx, baseY, cz], w, d, 1.9, 1.1, 0.35, rotY)], p.buildingRoof, { chunk });
  // Kattolyhdyt alalappeella, 3 / pitkä sivu (paikallinen x -7/0/+7,
  // paikallinen z ±(d/2 - 0,7)); maailmakoordinaatit käännetään rotY:llä.
  for (const side of [-1, 1]) {
    for (const [k, lx] of [[0, -7], [1, 0], [2, 7]]) {
      const [wx, , wz] = rotatePointY([cx + lx, 0, cz + side * (d / 2 - 0.7)], [cx, cz], rotY);
      const wy = baseY + 1.55;
      const n = side < 0 ? k : 3 + k;
      b.box(`${id}:dormer:${n}:body`, `${label} · kattolyhty ${n + 1}`, "dormer",
        [wx, wy, wz], [1.1, 1.3, 0.9], SEDERHOLM_WALL, { chunk, rotY, collidable: false });
      b.trianglePrism(`${id}:dormer:${n}:roof`, `${label} · kattolyhdyn katto ${n + 1}`,
        [wx, wy + 0.9, wz], 1.1, 0.5, 1.3, p.buildingRoof, { chunk, collidable: false });
    }
  }
  // Savupiiput laen päällä (kuten buildBuilding: 2 kpl, harjalla).
  for (const [i, lx] of [[0, -5.5], [1, 5.5]]) {
    const [wx, , wz] = rotatePointY([cx + lx, 0, cz], [cx, cz], rotY);
    b.box(`${id}:chimney:${i}`, `${label} · savupiippu ${i + 1}`, "building",
      [wx, baseY + 3.0 + 0.6, wz], [1.1, 1.8, 1.1], p.shadow, { chunk, collidable: false });
  }
}

function buildBuildings(b, p) {
  let count = 0;
  const add = (...args) => { buildBuilding(b, p, ...args); count += 1; };
  add("city:south:west", "Valtioneuvoston linna", -32, 62.9, 32, 17, 15, 3.6, 0, "etela", 15);
  add("city:south:middle", "Etelärivi · keskimmäinen", 0, 62.4, 28, 13.5, 14, 3.0, 0, "etela", 11);
  add("city:south:east", "Etelärivi · itäinen", 32, 59, 28, 13, 14, 3.4, 0, "etela");
  add("city:east:south", "Valtioneuvoston linna · itä", 78.4, 0, 20, 13.5, 13, 3.0, Math.PI / 2, "ita", 12);
  add("city:east:middle", "Itärivi · keskimmäinen", 75, -20.5, 20, 14.5, 13, 3.2, Math.PI / 2, "ita");
  // Sederholmin talo: Space-mallin oma building()-kutsu v6:ssa
  // (Aleksanterinkatu 16, 22 x 11 x 13, 9 x 3 ikkunaa); todellinen
  // talo on mansardikattoinen ja siniharmaa (1757) — siksi oma
  // rakennusfunktio, ei yleinen buildBuilding (harjakatto + keltainen).
  buildSederholm(b, p, "city:east:north", "Sederholmin talo", 75, 24, 22, 11, 13, Math.PI / 2, "ita");
  count += 1;
  add("city:west:south", "Yliopiston päärakennus", -78.4, -0.5, 17, 13.5, 13, 3.0, -Math.PI / 2, "lansi", 12);
  add("city:west:middle", "Kupolirakennus", -75, -17.75, 16.5, 12, 13, 2.4, -Math.PI / 2, "lansi");
  b.cylinder("city:west:middle:dome-drum", "Kupolirakennus · rumpu", "drum", [-75, 15.55, -17.75], 2.95, 1.7, p.stone, 16, { chunk: "lansi" });
  b.dome("city:west:middle:dome", "Kupolirakennus · kupoli", [-75, 16.4, -17.75], 2.95, p.roof, 16, 5, { chunk: "lansi" });
  // Kultapallo (korjauskierros 4, portattu presetille
  // kierroksella 5): pallo istuu kupolin huipussa
  // (16,4+2,95 = 19,35) + 0,25 m, aiemmin 0,85 m ilmassa.
  b.sphere("city:west:middle:dome-ball", "Kupolirakennus · kultapallo", "cross", [-75, 16.4 + 2.95 + 0.25, -17.75], 0.3, p.gold, 8, 5, { chunk: "lansi", collidable: false });
  add("city:west:north", "Yliopistorivi · etelään", -75, 23.5, 23, 13.5, 13, 3.0, -Math.PI / 2, "lansi");
  add("city:north:west", "Pohjoinen keskilohko · länsi", -25, -104, 46, 13, 14, 3.0, -Math.PI, "pohjoinen");
  add("city:north:east", "Pohjoinen keskilohko · itä", 25, -104, 46, 14, 14, 3.0, -Math.PI, "pohjoinen");
  add("city:far-north:west", "Suomen Pankki", -85, -145.4, 32, 15, 10, 3.0, -Math.PI, "pohjoinen", 14);
  add("city:far-north:middle", "Säätytalo", 25, -145.4, 46, 14.5, 10, 3.0, -Math.PI, "pohjoinen", 14);
  add("city:far-north:east", "Ritarihuone", 85, -145.4, 32, 12.5, 10, 3.0, -Math.PI, "pohjoinen", 10);
  // Porttirakennukset portaiden sivuilla.
  for (const [side, x] of [["west", -44.8], ["east", 49.5]]) {
    b.box(`city:gate:${side}:plinth`, `Porttirakennus ${side} · sokkeli`, "building", [x, 0.35, -42], [9, 0.7, 9], p.stone, { chunk: side === "west" ? "kirkko" : "ita" });
    b.box(`city:gate:${side}:body`, `Porttirakennus ${side} · runko`, "building", [x, 3.9, -42], [8.4, 6.4, 8.4], p.building, { chunk: side === "west" ? "kirkko" : "ita" });
    // Räystäs Space-mallin gatehouse-funktion tapaan (9,1 x 0,55 x 9,1, y 7,35).
    b.box(`city:gate:${side}:cornice`, `Porttirakennus ${side} · räystäs`, "cornice", [x, 7.35, -42], [9.1, 0.55, 9.1], p.stone, { chunk: side === "west" ? "kirkko" : "ita", collidable: false });
    b.cone(`city:gate:${side}:roof`, `Porttirakennus ${side} · pyramidikatto`, "building", [x, 9.3, -42], 6.36, 3.4, p.buildingRoof, 4, { chunk: side === "west" ? "kirkko" : "ita" });
    b.sphere(`city:gate:${side}:ball`, `Porttirakennus ${side} · kultapallo`, "cross", [x, 11.85, -42], 0.3, p.gold, 8, 5, { chunk: side === "west" ? "kirkko" : "ita", collidable: false });
  }
  return count;
}

/**
 * Suora raitiovaunuraide Space-mallin tapaan: tumma 2,2 m alusta
 * (yläpinta y=0,09) + kaksi hopeista 0,12 m kiskoa ±0,725 m
 * (yläpinta y=0,125). Yksi 0,35 m nauha ei erottunut asfaltista.
 */
function straightTrack(b, p, id, label, cx, cz, length, alongX, chunk) {
  const bedSize = alongX ? [length, 0.02, 2.2] : [2.2, 0.02, length];
  b.box(`${id}:bed`, `${label} · alusta`, "tram-bed", [cx, 0.08, cz], bedSize, p.trackBed, { chunk, collidable: false });
  // Kiskoväli 1,0 m (todellinen Helsinki) — raiteet ±0,5 m keskilinjasta.
  // (Aiemmin ±0,725 m / 1,45 m; korjattu ratikkalinjan V1:ssä 2026-12-16.)
  for (const [j, off] of [[0, -0.5], [1, 0.5]]) {
    const center = alongX ? [cx, 0.10, cz + off] : [cx + off, 0.10, cz];
    const size = alongX ? [length, 0.05, 0.12] : [0.12, 0.05, length];
    b.box(`${id}:rail:${j}`, `${label} · kisko ${j + 1}`, "tram-track", center, size, p.rail, { chunk, collidable: false });
  }
}

function buildStreets(b, p) {
  b.box("street:aleksanterinkatu", "Aleksanterinkatu · asfaltti", "street", [0, 0.03, 42], [220, 0.06, 14], p.asphalt, { chunk: "etela", collidable: false });
  b.box("street:aleksanterinkatu:walk-north", "Aleksanterinkatu · pohjoinen jalkakäytävä", "street", [0, 0.025, 33.5], [220, 0.05, 3], p.sidewalk, { chunk: "etela", collidable: false });
  b.box("street:aleksanterinkatu:walk-south", "Aleksanterinkatu · eteläinen jalkakäytävä", "street", [0, 0.025, 50.5], [220, 0.05, 3], p.sidewalk, { chunk: "etela", collidable: false });
  b.box("street:unioninkatu", "Unioninkatu · asfaltti", "street", [58.5, 0.03, 42.5], [14, 0.06, 157], p.asphalt, { chunk: "ita", collidable: false });
  b.box("street:west", "Länsikatu · asfaltti", "street", [-58.5, 0.03, 42.5], [14, 0.06, 157], p.asphalt, { chunk: "lansi", collidable: false });
  for (const [i, z] of [[0, 40.4], [1, 43.6]]) {
    straightTrack(b, p, `street:tram-track-aleks:${i}`, `Raitiovaunukisko Aleksanterinkatu ${i + 1}`, 0, z, 220, true, "etela");
  }
  // Raitiolinjan silmukka (V2/V3, 2026-12-16): Kirkkokadun raiteet.
  // Läntinen (silmukka) z -93,1, itäinen (tuleva) z -89,9; väli 3,2 m.
  // Asfaltti z -95..-88, keskilinja -91,5.
  for (const [i, z] of [[0, -89.9], [1, -93.1]]) {
    straightTrack(b, p, `street:tram-track-kirkko:${i}`, `Raitiovaunukisko Kirkkokatu ${i + 1}`, 0, z, 216, true, "pohjoinen");
  }
  for (const [i, x] of [[0, 56.9], [1, 60.1]]) {
    straightTrack(b, p, `street:tram-track-union:${i}`, `Raitiovaunukisko Unioninkatu ${i + 1}`, x, 42.5, 157, false, "ita");
  }
  // Raitiovaunu Unioninkadun eteläpään pistokkeessa (56,9, 107) —
  // siirretty Aleksanterinkadun eteläiseltä raiteelta (-10, 43,6),
  // jossa se seisoi ratikkasilmukan tiellä (ratikkalinja V1 2026-12-16).
  // Vaunu on käännetty pohjois-etelä-suuntaan (rotY 90°).
  b.box("street:tram:body-low", "Raitiovaunu · runko ala", "tram", [56.9, 0.86, 107], [13, 1.6, 2.4], p.tramGreen, { chunk: "ita", rotY: Math.PI / 2 });
  b.box("street:tram:body-high", "Raitiovaunu · runko ylä", "tram", [56.9, 2.45, 107], [13, 1.58, 2.4], p.tramCream, { chunk: "ita", rotY: Math.PI / 2 });
  b.box("street:tram:roof", "Raitiovaunu · katto", "tram", [56.9, 3.25, 107], [12, 0.2, 2.2], p.steel, { chunk: "ita", collidable: false, rotY: Math.PI / 2 });
  b.box("street:tram:pantograph", "Raitiovaunu · virroitin", "tram", [56.9, 5.8, 107], [1.5, 0.5, 0.3], p.steel, { chunk: "ita", collidable: false, rotY: Math.PI / 2 });
  // Raitiovaunupysäkki "Senaatintori" (Space (20, -33,6) -> Astral (20, 33,6)).
  b.box("street:tram-stop:canopy", "Raitiovaunupysäkki · katos", "tram-stop", [20, 2.5, 33.6], [6.6, 0.25, 2.3], p.steel, { chunk: "etela" });
  b.cylinder("street:tram-stop:post:0", "Raitiovaunupysäkki · tolppa 1", "tram-stop", [17.2, 1.25, 33.6], 0.08, 2.5, p.steel, 8, { chunk: "etela" });
  b.cylinder("street:tram-stop:post:1", "Raitiovaunupysäkki · tolppa 2", "tram-stop", [22.8, 1.25, 33.6], 0.08, 2.5, p.steel, 8, { chunk: "etela" });
  b.box("street:tram-stop:bench", "Raitiovaunupysäkki · penkki", "tram-stop", [20, 0.55, 33.6], [4.5, 0.45, 0.5], p.wood, { chunk: "etela" });
  b.box("street:tram-stop:sign", "Raitiovaunupysäkki · nimikyltti", "tram-stop", [20, 2.42, 33.6], [3.4, 0.51, 0.1], p.tramGreen, { chunk: "etela", collidable: false });
  // Raitiolinjan V1 laiturit (ASTRAL-RATIKKA-SENATINTORI01, 2026-12-16):
  // H0405 itään (eteläinen raide z 43,6): laituri z 45,0–47,0, reuna
  // 1,4 m raiteen keskilinjasta; H0406 länteen (pohjoinen raide
  // z 40,4): laituri z 37,0–39,0. Korkeus 0,28 m, vaalea betoni.
  // H0405:n tieltä siirretyt autot ovat alempana (x 53/71/80).
  b.box("street:tram-platform:H0405", "Raitiovaunupysäkki H0405 · laituri", "tram-platform", [15, 0.14, 46], [30, 0.28, 2], p.sidewalk, { chunk: "etela", collidable: false });
  b.box("street:tram-platform:H0406", "Raitiovaunupysäkki H0406 · laituri", "tram-platform", [10, 0.14, 38], [30, 0.28, 2], p.sidewalk, { chunk: "etela", collidable: false });
  // Raitiolinjan silmukan uudet laiturit (V2/V3, 2026-12-16;
  // senatintori-ratikka-silmukka01.mjs LOOP_STOPS): kaikki 30 m,
  // korkeus 0,28 m, kulkusuunnan oikealla puolella.
  // Mariankatu (pohjoiseen): laituri x 113–115, z -35..-5.
  b.box("street:tram-platform:MARIANKATU", "Raitiovaunupysäkki Mariankatu · laituri", "tram-platform", [114, 0.14, -20], [2, 0.28, 30], p.sidewalk, { chunk: "ita", collidable: false });
  // Tuomiokirkko (pohjoiseen): laituri x 113–115, z -90..-60.
  b.box("street:tram-platform:TUOMIOKIRKKO", "Raitiovaunupysäkki Tuomiokirkko · laituri", "tram-platform", [114, 0.14, -75], [2, 0.28, 30], p.sidewalk, { chunk: "ita", collidable: false });
  // Kirkkokatu (länteen): laituri x -75..-45, z -96,5..-94,5.
  b.box("street:tram-platform:KIRKKOKATU", "Raitiovaunupysäkki Kirkkokatu · laituri", "tram-platform", [-60, 0.14, -95.5], [30, 0.28, 2], p.sidewalk, { chunk: "pohjoinen", collidable: false });
  // Snellmaninkatu (etelään): laituri x -115..-113, z -5..25.
  b.box("street:tram-platform:SNELLMANINKATU", "Raitiovaunupysäkki Snellmaninkatu · laituri", "tram-platform", [-114, 0.14, 10], [2, 0.28, 30], p.sidewalk, { chunk: "lansi", collidable: false });
  // Uusien pysäkkien katokset, penkit ja nimikyltit (kuten H0405).
  for (const [id, cx, cz, alongX] of [
    ["MARIANKATU", 114.5, -20, false],
    ["TUOMIOKIRKKO", 114.5, -75, false],
    ["KIRKKOKATU", -60, -96, true],
    ["SNELLMANINKATU", -114.5, 10, false],
  ]) {
    const canopySize = alongX ? [6.6, 0.25, 2.3] : [2.3, 0.25, 6.6];
    const benchSize = alongX ? [4.5, 0.45, 0.5] : [0.5, 0.45, 4.5];
    const signSize = alongX ? [3.4, 0.51, 0.1] : [0.1, 0.51, 3.4];
    const postDx = alongX ? 2.8 : 0, postDz = alongX ? 0 : 2.8;
    b.box(`street:tram-stop:${id}:canopy`, `Raitiovaunupysäkki ${id} · katos`, "tram-stop", [cx, 2.5, cz], canopySize, p.steel, { chunk: alongX ? "pohjoinen" : (cx > 0 ? "ita" : "lansi") });
    b.cylinder(`street:tram-stop:${id}:post:0`, `Raitiovaunupysäkki ${id} · tolppa 1`, "tram-stop", [cx - postDx, 1.25, cz - postDz], 0.08, 2.5, p.steel, 8, { chunk: alongX ? "pohjoinen" : (cx > 0 ? "ita" : "lansi") });
    b.cylinder(`street:tram-stop:${id}:post:1`, `Raitiovaunupysäkki ${id} · tolppa 2`, "tram-stop", [cx + postDx, 1.25, cz + postDz], 0.08, 2.5, p.steel, 8, { chunk: alongX ? "pohjoinen" : (cx > 0 ? "ita" : "lansi") });
    b.box(`street:tram-stop:${id}:bench`, `Raitiovaunupysäkki ${id} · penkki`, "tram-stop", [cx, 0.55, cz], benchSize, p.wood, { chunk: alongX ? "pohjoinen" : (cx > 0 ? "ita" : "lansi") });
    b.box(`street:tram-stop:${id}:sign`, `Raitiovaunupysäkki ${id} · nimikyltti`, "tram-stop", [cx, 2.42, cz], signSize, p.tramGreen, { chunk: alongX ? "pohjoinen" : (cx > 0 ? "ita" : "lansi"), collidable: false });
  }
  // Autot (14) ja pakettiautot (2), yksinkertaiset laatikot.
  // H0405-laiturin (x 0–30, z 45–47) tieltä siirretyt autot
  // street:car:4/5/6: (8/17/28, 47,3) -> (53/71/80, 47,3),
  // samaa pysäköintiriviä itään (ratikkalinja V1 2026-12-16).
  const carColors = ["#7a3b2e", "#2e4a6b", "#c8c8c8", "#3a3a3a", "#6b7a2e"];
  const cars = [
    [-42, 47.3], [-33, 47.3], [-20, 47.3], [-11, 47.3], [53, 47.3], [71, 47.3], [80, 47.3], [37, 47.3], [44, 47.3],
    [63.8, 4], [63.8, -8], [63.8, -20], [-63.8, 2], [-63.8, -10],
  ];
  cars.forEach(([x, z], i) => {
    b.box(`street:car:${i}`, `Auto ${i + 1}`, "car", [x, 0.72, z], [4.3, 1.43, 1.82], carColors[i % carColors.length], { chunk: chunkForPoint(x, z) });
  });
  b.box("street:van:0", "Pakettiauto 1", "car", [24, 1.24, -27.5], [6.4, 2.48, 1.95], "#c8c8c8", { chunk: "plaza" });
  b.box("street:van:1", "Pakettiauto 2", "car", [-44, 1.24, -17], [6.4, 2.48, 1.95], "#7a7a7a", { chunk: "lansi" });
}

function buildFillBlocks(b, p) {
  const blocks = [];
  let fillIdx = 0;
  const add = (x, zSpace, w, d, h, rotYSpace, roof) => {
    const z = -zSpace, rotY = -rotYSpace;
    const wall = FILL_WALLS[fillIdx++ % FILL_WALLS.length];
    const chunk = chunkForPoint(x, z);
    const n = blocks.length;
    const id = `city:fill:${n}`;
    b.box(`${id}:body`, `Täytekortteli ${n + 1} · runko`, "fill-block", [x, h / 2, z], [w, h, d], wall, { chunk, rotY });
    b.box(`${id}:cornice`, `Täytekortteli ${n + 1} · räystäs`, "fill-block", [x, h + 0.15, z], [w + 0.6, 0.5, d + 0.6], p.stone, { chunk, rotY });
    // Harjakatto: Space-mallin gableRoof-harja kulkee paikallista
    // x-akselia pitkin, joten trianglePrism käännetään π/2 lisää.
    b.trianglePrism(`${id}:roof`, `Täytekortteli ${n + 1} · katto`, [x, h + 0.4 + 1.5, z], d + 0.6, 3.0, w + 0.4, roof, { chunk, rotY: Math.PI / 2 + rotY });
    for (const s of [-1, 1]) {
      const along = s * w / 4;
      const ox = Math.cos(rotY) * along, oz = -Math.sin(rotY) * along;
      b.box(`${id}:chimney:${s < 0 ? 0 : 1}`, `Täytekortteli ${n + 1} · savupiippu ${s < 0 ? 1 : 2}`, "fill-block", [x + ox, h + 3.6, z + oz], [1.1, 1.7, 1.1], p.shadow, { chunk, collidable: false });
    }
    blocks.push(id);
  };
  const CELLS = [[-141, 44], [-85, 32], [-25, 46], [25, 46], [85, 32], [141, 44]];
  const cellRow = (z, d, hBase, rotY, skipCentre) => {
    CELLS.forEach((cell, i) => {
      if (skipCentre && Math.abs(cell[0]) === 25) return;
      add(cell[0], z, cell[1], d, hBase + (i % 3), rotY, i % 2 ? p.fillRoofA : p.fillRoofB);
    });
  };
  cellRow(-59, 14, 12, 0, true);
  cellRow(-79, 14, 12, Math.PI, false);
  cellRow(-128, 14, 13, 0, false);
  for (const sgn of [-1, 1]) {
    const rotY = sgn < 0 ? Math.PI / 2 : -Math.PI / 2;
    [[-17, 30, 14], [16, 30, 13], [58, 36, 15]].forEach((bb, i) => {
      add(sgn * 132, bb[0], bb[1], 14, bb[2], rotY, i % 2 ? p.fillRoofA : p.fillRoofB);
      add(sgn * 154, bb[0], bb[1], 13, bb[2] - 1, rotY, i % 2 ? p.fillRoofC : p.fillRoofB);
    });
    add(sgn * 75, 56, 36, 13, 14, rotY, p.fillRoofA);
  }
  cellRow(116, 10, 12, 0, false);
  cellRow(104, 14, 13, Math.PI, true);
  add(-141, 144, 44, 14, 14, Math.PI, p.fillRoofA);
  add(141, 144, 44, 14, 14, Math.PI, p.fillRoofB);
  add(-25, 144, 46, 14, 13, Math.PI, p.fillRoofC);
  return blocks.length;
}

function buildOuterStreets(b, p) {
  // Puuttuvat kadut: Pohjoisesplanadi, Kirkkokatu, Hallituskatu
  // (itä–länsi), Snellmaninkatu, Mariankatu (pohjoinen–etelä) sekä
  // Unioninkadun ja länsikadun pohjoiset jatkeet porttirakennusten
  // ohi. Kaikki mitat Space-mallista, Astral z = -Space z.
  b.box("street:esplanadi", "Pohjoisesplanadi · asfaltti", "street", [0, 0.03, 93.5], [330, 0.06, 9], p.asphalt, { chunk: "etela", collidable: false });
  b.box("street:kirkkokatu", "Kirkkokatu · asfaltti", "street", [0, 0.03, -91.5], [330, 0.06, 7], p.asphalt, { chunk: "pohjoinen", collidable: false });
  b.box("street:hallituskatu", "Hallituskatu · asfaltti", "street", [0, 0.03, -129], [330, 0.06, 10], p.asphalt, { chunk: "pohjoinen", collidable: false });
  // Space-mallissa Mariankatu on x +102..118 ja Snellmaninkatu
  // x -118..-102 (ks. preset-otsikon v3-korjaus).
  b.box("street:mariankatu", "Mariankatu · asfaltti", "street", [110, 0.03, -4], [12, 0.06, 250], p.asphalt, { chunk: "ita", collidable: false });
  b.box("street:snellmaninkatu", "Snellmaninkatu · asfaltti", "street", [-110, 0.03, -4], [12, 0.06, 250], p.asphalt, { chunk: "lansi", collidable: false });
  for (const x of [61, -61]) {
    b.box(`street:jog:${x > 0 ? "east" : "west"}`, `Katujatke ${x > 0 ? "itä" : "länsi"} · asfaltti`, "street", [x, 0.035, -82.5], [10, 0.06, 93], p.asphalt, { chunk: x > 0 ? "ita" : "lansi", collidable: false });
  }
  // Jalkakäytävät, katkaistu risteyksissä kuten Space-mallissa.
  const EW_SEGMENTS = [[-165, -118], [-102, -68.5], [-48.5, 48.5], [68.5, 102], [118, 165]];
  const sidewalkEW = (id, z0, z1) => {
    EW_SEGMENTS.forEach(([s0, s1], i) => {
      b.box(`${id}:${i}`, `Jalkakäytävä · ${id} ${i + 1}`, "street", [(s0 + s1) / 2, 0.025, (z0 + z1) / 2], [s1 - s0, 0.05, z1 - z0], p.sidewalk, { chunk: chunkForPoint((s0 + s1) / 2, (z0 + z1) / 2), collidable: false });
    });
  };
  sidewalkEW("street:walk:esplanadi:north", 86, 89);
  sidewalkEW("street:walk:esplanadi:south", 98, 101);
  sidewalkEW("street:walk:kirkkokatu:south", -88, -86);
  sidewalkEW("street:walk:kirkkokatu:north", -97, -95);
  sidewalkEW("street:walk:hallituskatu:south", -124, -121);
  sidewalkEW("street:walk:hallituskatu:north", -137, -134);
  // Astral-välit = Space-välit [[-121,-101],[-86,-52],[-32,86],[97,121]] käännettynä.
  const NS_SEGMENTS = [[101, 121], [52, 86], [-86, 32], [-121, -97]];
  const sidewalkNS = (id, x0, x1, segments = NS_SEGMENTS) => {
    segments.forEach(([s0, s1], i) => {
      b.box(`${id}:${i}`, `Jalkakäytävä · ${id} ${i + 1}`, "street", [(x0 + x1) / 2, 0.025, (s0 + s1) / 2], [x1 - x0, 0.05, s1 - s0], p.sidewalk, { chunk: chunkForPoint((x0 + x1) / 2, (s0 + s1) / 2), collidable: false });
    });
  };
  sidewalkNS("street:walk:union:west", 48.5, 51.5, [[101, 121], [52, 86], [-36, 32]]);
  sidewalkNS("street:walk:union:east", 65.5, 68.5, [[101, 121], [52, 86], [-36, 32]]);
  sidewalkNS("street:walk:union:jog-west", 54, 56, [[-86, -36], [-121, -97]]);
  sidewalkNS("street:walk:union:jog-east", 66, 68.5, [[-86, -36], [-121, -97]]);
  sidewalkNS("street:walk:west:east", -51.5, -48.5, [[101, 121], [52, 86], [-36, 32]]);
  sidewalkNS("street:walk:west:west", -68.5, -65.5, [[101, 121], [52, 86], [-36, 32]]);
  sidewalkNS("street:walk:west:jog-west", -56, -54, [[-86, -36], [-121, -97]]);
  sidewalkNS("street:walk:west:jog-east", -68.5, -66, [[-86, -36], [-121, -97]]);
  sidewalkNS("street:walk:maria:west", 102, 104);
  sidewalkNS("street:walk:maria:east", 116, 118);
  sidewalkNS("street:walk:snellman:east", -104, -102);
  sidewalkNS("street:walk:snellman:west", -118, -116);
}

function buildTramBranches(b, p) {
  // Raitiovaunun sivuhaarat Mariankadulle ja Snellmaninkadulle,
  // Space-mallin tapaan: tumma alusta + kaksi hopeista kiskoa.
  // (Mariankatu x +108,4/+111,6, Snellmaninkatu x -111,6/-108,4.)
  for (const [i, x] of [[0, 108.4], [1, 111.6], [2, -111.6], [3, -108.4]]) {
    // Pituus 129 m (z -87..42): luoteiskulman tangentti (-111,6, -86,1)
    // on 0,1 m vanhan pään (-86) pohjoispuolella (silmukka V2/V3).
    straightTrack(b, p, `street:tram-track-branch:${i}`,
      `Raitiovaunukisko ${i < 2 ? "Mariankatu" : "Snellmaninkatu"} ${i % 2 + 1}`,
      x, -22.5, 129, false, x > 0 ? "ita" : "lansi");
  }
  // Kiskokaarteet risteyksissä: rengassektorin muotoinen alusta
  // (uusi primitiivi) + monisegmenttinen kiskonauha keskilinjalla.
  // Kulmat ovat Space-mallin tasokulmia (0 = itä, kasvaa pohjoiseen);
  // Astral-piste on (cx + r cos a, cz - r sin a), cz on jo käännetty.
  // Tangenttijatkuvuus (ratikkalinja V1, 2026-12-16): kaarteen
  // päätepisteen on oltava suoraan keskipisteen pohjois/eteläpuolella
  // (Aleksanterinkadun raide, tangentti itä-länsi) tai itä/länsipuolella
  // (sivukadun raide, tangentti pohjoinen-etelä). Aiemmat kaarteet
  // olivat 90° pielessä (päätepisteet sivussa), joten vaunu ei voinut
  // ajaa niitä. Keskipisteet on laskettu tästä ehdosta:
  // keskus = (sivuraiteen x ∓ r, Aleksanterinkadun z − r).
  const curves = [
    { id: "union-south-0", cx: 46.9, czSpace: -53.6, r: 10, a0: 0, a1: Math.PI / 2, label: "Unioninkatu etelä 1" },
    { id: "union-south-1", cx: 50.1, czSpace: -50.4, r: 10, a0: 0, a1: Math.PI / 2, label: "Unioninkatu etelä 2" },
    { id: "maria-north-0", cx: 101.6, czSpace: -33.6, r: 10, a0: -Math.PI / 2, a1: 0, label: "Mariankatu pohjoinen 1" },
    { id: "maria-north-1", cx: 98.4, czSpace: -30.4, r: 10, a0: -Math.PI / 2, a1: 0, label: "Mariankatu pohjoinen 2" },
    { id: "snellman-north-0", cx: -104.6, czSpace: -36.6, r: 7, a0: -Math.PI, a1: -Math.PI / 2, label: "Snellmaninkatu pohjoinen 1" },
    { id: "snellman-north-1", cx: -101.4, czSpace: -33.4, r: 7, a0: -Math.PI, a1: -Math.PI / 2, label: "Snellmaninkatu pohjoinen 2" },
    // Raitiolinjan silmukan pohjoiskulmat (V2/V3, 2026-12-16;
    // senatintori-ratikka-silmukka01.mjs). Keskipisteet tangenttiehdosta:
    // koilliskulma (101,6, -83,1) r 10, luoteiskulma (-104,6, -86,1) r 7.
    // Vain silmukan raiteet kaartuvat; rinnakkaiset raiteet päättyvät
    // risteykseen (tulevan itä/länsi-palvelun varaus, ei kaarretta vielä).
    { id: "kirkko-north-0", cx: 101.6, czSpace: 83.1, r: 10, a0: 0, a1: Math.PI / 2, label: "Kirkkokatu koillinen 1" },
    { id: "kirkko-west-0", cx: -104.6, czSpace: 86.1, r: 7, a0: Math.PI / 2, a1: Math.PI, label: "Kirkkokatu luode 1" },
  ];
  for (const c of curves) {
    const cz = -c.czSpace;
    const chunk = chunkForPoint(c.cx, cz);
    b.multi(`street:tram-curve:${c.id}:bed`, `Kiskokaarre ${c.label} · alusta`, "tram-curve-bed",
      [ringSectorGeometry(c.cx, cz, c.r - 1.1, c.r + 1.1, c.a0, c.a1, 0.07, 0.11, 8)], p.trackBed, { chunk, collidable: false });
    // Kaksi kiskoa keskilinjan molemmin puolin (±0,5 m, raideleveys 1,0 m),
    // kuten suorat raiteet; yksi nauha ei erottunut.
    const segments = [];
    for (const off of [-0.5, 0.5]) {
      for (let i = 0; i < 8; i++) {
        const a0 = c.a0 + (c.a1 - c.a0) * i / 8, a1 = c.a0 + (c.a1 - c.a0) * (i + 1) / 8;
        segments.push(beamGeometry(
          [c.cx + (c.r + off) * Math.cos(a0), 0.1, cz - (c.r + off) * Math.sin(a0)],
          [c.cx + (c.r + off) * Math.cos(a1), 0.1, cz - (c.r + off) * Math.sin(a1)], 0.12, 0.05));
      }
    }
    b.multi(`street:tram-curve:${c.id}:rail`, `Kiskokaarre ${c.label} · kisko`, "tram-curve-rail",
      segments, p.rail, { chunk, collidable: false });
  }
  return curves.length;
}

function buildCatenary(b, p) {
  const NS_CORRIDORS = [[-118, -102], [-68.5, -48.5], [48.5, 68.5], [102, 118]];
  const EW_CORRIDORS = [[-52, -32], [-101, -86], [86, 97], [121, 137]];
  const inRanges = (v, ranges, pad) => ranges.some(([lo, hi]) => v > lo - pad && v < hi + pad);
  const poles = [];
  const addPole = (x, zSpace, armDx, armDzSpace) => {
    const z = -zSpace, armDz = -armDzSpace;
    const n = poles.length;
    const id = `street:catenary:${n}`;
    const chunk = chunkForPoint(x, z);
    b.cylinder(`${id}:base`, `Ajojohdinpylväs ${n + 1} · jalusta`, "catenary-pole", [x, 0.2, z], 0.25, 0.4, p.steel, 10, { chunk, collidable: false });
    b.cylinder(`${id}:mast`, `Ajojohdinpylväs ${n + 1} · masto`, "catenary-pole", [x, 3.25, z], 0.085, 6.5, p.steel, 9, { chunk, collidable: false });
    b.beam(`${id}:arm`, `Ajojohdinpylväs ${n + 1} · varsi`, "catenary-pole", [x, 6.35, z], [x + armDx, 6.35, z + armDz], 0.09, 0.09, p.steel, { chunk, collidable: false });
    b.beam(`${id}:brace`, `Ajojohdinpylväs ${n + 1} · tukivarsi`, "catenary-pole", [x, 5.15, z], [x + armDx * 0.82, 6.35, z + armDz * 0.82], 0.06, 0.06, p.steel, { chunk, collidable: false });
    poles.push(id);
  };
  for (let px = -105; px <= 105; px += 15) {
    if (inRanges(px, NS_CORRIDORS, 1) || (px > 12 && px < 28) || px === 0) continue;
    // Pylväät x=±75, z=33,8 olisivat yliopistorivin / Sederholmin
    // talon sisällä (talojen eteläreuna z=35 ulottuu jalkakäytävälle).
    // Ne on siirretty etelään z=36,5:een, jalkakäytävän (z<=35) ja
    // kiskon alustan (z>=39,3) väliin, ja varsi on lyhennetty
    // 10,5 -> 7,8 m, jotta varren kärki on yhä kaukaisemman
    // johtimen (z=43,6) päällä (36,5+7,8=44,3, kuten ennenkin).
    if (Math.abs(px) === 75) { addPole(px, -36.5, 0, -7.8); continue; }
    addPole(px, -33.8, 0, -10.5);
  }
  for (let px = -97.5; px <= 105; px += 15) {
    if (inRanges(px, NS_CORRIDORS, 1)) continue;
    addPole(px, -50.5, 0, 10.5);
  }
  for (let pz = -114; pz <= 30; pz += 16) {
    if (inRanges(pz, EW_CORRIDORS, 1)) continue;
    addPole(50, pz, 11.5, 0);
  }
  for (let pz = -24; pz <= 80; pz += 16) {
    if (inRanges(pz, EW_CORRIDORS, 1)) continue;
    addPole(117, pz, -9.5, 0);
    addPole(-117, pz, 9.5, 0);
  }
  // Raitiolinjan V1: 4 uutta pylvästä Mariankadun kaarteelle
  // (ASTRAL-RATIKKA-SENATINTORI01, 2026-12-16). Paikat Astral (x, z),
  // varsi osoittaa johtimen päälle (armTo); addPole ottaa zSpacen
  // (-z) ja varren Space-suunnassa (-dz).
  addPole(105, -50.5, 0, 6.9);    // (105, 50,5) -> johto (105, 43,6)
  addPole(117, -44, -8.3, 3.3);   // (117, 44) -> johto (108,7, 40,7)
  addPole(117, -36, -5.7, -0.2);  // (117, 36) -> johto (111,3, 36,2)
  addPole(117, -30, -5.4, 0);     // (117, 30) -> johto (111,6, 30)
  // Raitiolinjan silmukka (V2/V3): pylväät Kirkkokadun varteen.
  // Pohjoinen rivi (z -97,5, jalkakäytävä) varsi etelään läntisen
  // raiteen (z -93,1) johtimen päälle; eteläinen rivi (z -87,
  // jalkakäytävä) varsi pohjoiseen itäisen raiteen (z -89,9) päälle.
  // Kirkkokadun laiturin (x -75..-45) kohdalla ei pohjoisriviä.
  for (let px = -105; px <= 105; px += 15) {
    if (inRanges(px, NS_CORRIDORS, 1)) continue;
    if (px > -78 && px < -42) continue; // Kirkkokadun laituri
    addPole(px, 97.5, 0, -4.4);
  }
  for (let px = -105; px <= 105; px += 15) {
    if (inRanges(px, NS_CORRIDORS, 1)) continue;
    addPole(px, 87, 0, 2.9);
  }
  // Ajojohtimet jokaisen raiteen päällä, y=6,2.
  const wires = [
    [0, 40.4, 220, true], [0, 43.6, 220, true],
    [56.9, 42.5, 157, false], [60.1, 42.5, 157, false],
    [108.4, -22.5, 129, false], [111.6, -22.5, 129, false],
    [-111.6, -22.5, 129, false], [-108.4, -22.5, 129, false],
    // Raitiolinjan silmukka (V2/V3): Kirkkokadun johtimet.
    [0, -89.9, 216, true], [0, -93.1, 216, true],
  ];
  wires.forEach(([cx, cz, length, alongX], i) => {
    const size = alongX ? [length, 0.035, 0.035] : [0.035, 0.035, length];
    b.box(`street:catenary:wire:${i}`, `Ajojohdin ${i + 1}`, "catenary-wire", [cx, 6.2, cz], size, p.steel, { chunk: chunkForPoint(cx, cz), collidable: false });
  });
  return poles.length;
}

function buildPark(b, p) {
  b.box("square:park:lawn", "Esplanadin puisto · nurmi", "park", [0, 0.02, 111], [330, 0.06, 20], p.lawn, { chunk: "etela", collidable: false });
  const EW_SEGMENTS = [[-165, -118], [-102, -68.5], [-48.5, 48.5], [68.5, 102], [118, 165]];
  EW_SEGMENTS.forEach(([s0, s1], i) => {
    b.box(`square:park:path-ew:${i}`, `Esplanadin puisto · käytävä ${i + 1}`, "park", [(s0 + s1) / 2, 0.07, 111], [s1 - s0, 0.04, 4.5], p.path, { chunk: "etela", collidable: false });
  });
  for (const x of [-85, -36, 0, 36, 85]) {
    b.box(`square:park:path-ns:${x}`, `Esplanadin puisto · poikkikäytävä x=${x}`, "park", [x, 0.065, 111], [3, 0.04, 20], p.path, { chunk: "etela", collidable: false });
  }
  const NS_CORRIDORS = [[-118, -102], [-68.5, -48.5], [48.5, 68.5], [102, 118]];
  const EW_CORRIDORS = [[-52, -32], [-101, -86], [86, 97], [121, 137]];
  const inRanges = (v, ranges, pad) => ranges.some(([lo, hi]) => v > lo - pad && v < hi + pad);
  let treeCount = 0;
  const parkTree = (x, z) => {
    const i = treeCount++;
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:park-tree:${i}:trunk`, `Puistopuu ${i + 1} · runko`, "park-tree", [x, 1.3, z], 0.2, 2.6, p.wood, 10, { chunk });
    // Latvukset suurennettu v3:ssa (2,5->3,0 / 1,7->2,0) ja v4:ssä
    // (3,0->4,2 / 2,0->2,8), jotta puisto erottuu: Space-mallin
    // kokoisina ne hukkuivat 13 m välein.
    b.sphere(`square:park-tree:${i}:canopy:0`, `Puistopuu ${i + 1} · latvus 1`, "park-tree", [x, 5.8, z], 4.2, p.foliage, 10, 6, { chunk, collidable: false });
    b.sphere(`square:park-tree:${i}:canopy:1`, `Puistopuu ${i + 1} · latvus 2`, "park-tree", [x + 1.1, 4.8, z + 0.4], 2.8, p.foliage, 10, 6, { chunk, collidable: false });
  };
  // v4: puurivit 9 m välein (oli 13 m) ja kolmas rivi zSpace -111
  // (Astral z 111), jotta puisto on tiheä jo oletusnäkymästä.
  const ROWS = [[-105.5, 0], [-116.5, 4.5], [-111, 9]];
  ROWS.forEach(([zSpace, offset]) => {
    for (let x = -156 + offset; x <= 156; x += 9) {
      if (inRanges(x, NS_CORRIDORS, 4)) continue;
      parkTree(x, -zSpace);
    }
  });
  for (const sgn of [1, -1]) {
    for (let zSpace = -16; zSpace <= 112; zSpace += 16) {
      if (inRanges(zSpace, EW_CORRIDORS, 4)) continue;
      parkTree(sgn * 117, -zSpace);
    }
  }
  // v4: pensasaita puiston pohjoisreunaan (Astral z 101,8) ja
  // kukkapesät nurmen keskelle, jotta puisto erottuu yhtenäisenä.
  const HEDGE_SEGMENTS = [[-165, -90], [-80, -41], [-31, -5], [5, 31], [41, 80], [90, 165]];
  HEDGE_SEGMENTS.forEach(([s0, s1], i) => {
    b.box(`square:park:hedge:${i}`, `Esplanadin puisto · pensasaita ${i + 1}`, "park",
      [(s0 + s1) / 2, 0.45, 101.8], [s1 - s0, 0.9, 1.2], "#2e4a33", { chunk: "etela", collidable: false });
  });
  const FLOWER_COLORS = ["#c96a7a", "#e8c85a", "#7a5ac9"];
  [-120, -72, -24, 24, 72, 120].forEach((x, i) => {
    b.box(`square:park:flower:${i}`, `Esplanadin puisto · kukkapesä ${i + 1}`, "park",
      [x, 0.25, 111], [6, 0.5, 3], FLOWER_COLORS[i % FLOWER_COLORS.length], { chunk: "etela", collidable: false });
  });
  return treeCount;
}

function buildPeople(b, p) {
  const rnd = mulberry32(20261212);
  const rr = (lo, hi) => lo + rnd() * (hi - lo);
  let count = 0;
  const addPerson = (x, y, z, h) => {
    const i = count++;
    const chunk = chunkForPoint(x, z);
    const coat = COAT_COLORS[i % COAT_COLORS.length];
    const id = `square:person:${i}`;
    b.cylinder(`${id}:body`, `Ihminen ${i + 1} · vartalo`, "person", [x, y + h * 0.52, z], 0.23, h * 0.62, coat, 9, { chunk, collidable: false });
    b.box(`${id}:legs`, `Ihminen ${i + 1} · jalat`, "person", [x, y + h * 0.15, z], [0.42, h * 0.3, 0.22], "#22242a", { chunk, collidable: false });
    b.sphere(`${id}:head`, `Ihminen ${i + 1} · pää`, "person", [x, y + h * 0.93, z], 0.145, p.skin, 10, 6, { chunk, collidable: false });
    b.cylinder(`${id}:hat`, `Ihminen ${i + 1} · hattu`, "person", [x, y + h, z], 0.16, 0.14, coat, 10, { chunk, collidable: false });
  };
  const spots = [];
  for (let i = 0; i < 16; i++) spots.push([rr(-34, 6), 0, rr(-29, -12)]);
  for (let j = 0; j < 14; j++) spots.push([rr(12, 44), 0, rr(-20, 2)]);
  for (let k = 0; k < 8; k++) spots.push([rr(-40, -16), 0, rr(2, 11)]);
  for (let m = 0; m < 7; m++) spots.push([rr(-8, 14), 0, rr(-6, 14)]);
  spots.push([-20, 0, -24.5], [-19, 0, -25.4], [-12, 0, -26], [8, 0, -18], [-30, 0, -20]);
  for (const [x, y, z] of spots) {
    // Ei patsaan jalustan sisään: siirrä patsaan kehän ulkopuolelle.
    const dx = x - 3, dz = z - 5, d = Math.hypot(dx, dz);
    let px = x, pz = z;
    if (d < 5.6) { const s = 5.6 / Math.max(d, 0.001); px = 3 + dx * s; pz = 5 + dz * s; }
    addPerson(px, y, pz, rr(1.62, 1.86));
  }
  // 7 ihmistä portailla ja terassilla (tarkat paikat Space-mallista).
  for (const [x, y, z] of [
    [-24, 3.3, -42], [-8, 4.4, -45.4], [-20, 5.2, -49], [-12, 5.9, -52.9],
    [-27, 7.25, -56.8], [-5, 7.25, -56.8], [-18.5, 8.0, -60.6],
  ]) addPerson(x, y, z, rr(1.62, 1.84));
  return count;
}

/**
 * Nosturin kyltin viivakirjaimet (korjauskierros 7, lisäys 2 —
 * Mika 2026-12-16 11:14 EET): Mikan oma tuotantoteksti
 * "R&X Enterprises presents Mika Härkönen productions Seikka".
 * Tämä on Mikan oma teksti, ei ulkopuolinen brändi, joten se on
 * sallittu — toisin kuin kuvien HOAS/99-merkit, jotka ovat yhä
 * kiellettyjä (Mika 2026-12-16 10:41 EET) eikä niitä ole missään.
 *
 * Fontti: kapea 3-sarakkeinen (x 0..2) × 5-rivinen (y 0..5)
 * viivafontti Astralin omilla beam-primitiiveillä, kuten
 * BAR-kyltin kirjaimet (ei kuvaa, P0-TOOL). Yksikkö u = 0,047 m,
 * etenemä 3,25u = 0,153 m, kapiteelikorkeus 5u = 0,235 m
 * (BAR-kirjainten 0,26 m luokkaa); pienet kirjaimet x-korkeus
 * 3,5u, p:n alapuoli -1,5u, ä/ö-pisteet y 4,3..4,9u. Laatta on
 * 4,0×1,6 m, jotta pisin rivi (24 merkkiä, 3,61 m) mahtuu
 * luettavasti kolmelle riville; riviväli 0,48 m. Etenemä on
 * tarkoituksella väljä (rako glyyfeissä 1,25u = 0,059 m):
 * tiiviimmällä 2,75u-etenemällä palkkien reunakasvojen
 * keskipisteet vuotivat viereiseen glyyfiin, eikä
 * lukusuuntaa voinut todeta datasta.
 * Suunta: katsoja on laatan eteläpuolella (+z) ja katsoo
 * pohjoiseen (-z); katsojan oikea on +x, joten teksti etenee
 * +x-suuntaan — peilaamaton. BAR-kyltin peilausvirhe ("RAB")
 * johtui paneelin käännöstä; tässä laatta on suoraan etelään
 * eikä kiertoa ole, ja suunta lukitaan datasta lasketulla
 * testillä (glyyfien vetomääräjärjestys riveittäin).
 */
const CRANE_SIGN_UNIT = 0.047;
const CRANE_SIGN_ADVANCE = 3.25 * CRANE_SIGN_UNIT;
const CRANE_SIGN_LINES = Object.freeze([
  "R&X Enterprises presents",
  "Mika Härkönen productions",
  "Seikka",
]);
const CRANE_SIGN_GLYPHS = Object.freeze({
  R: [[0, 0, 0, 5], [0, 5, 2, 5], [2, 5, 2, 3], [2, 3, 0, 3], [1, 3, 2, 0]],
  "&": [[0, 3.5, 0, 5], [0, 5, 2, 5], [2, 5, 2, 3.5], [2, 3.5, 0, 3.5], [0, 3.5, 2, 0], [2, 0, 0, 0]],
  X: [[0, 5, 2, 0], [2, 5, 0, 0]],
  E: [[0, 0, 0, 5], [0, 5, 2, 5], [0, 2.5, 1.5, 2.5], [0, 0, 2, 0]],
  n: [[0, 0, 0, 3.5], [0, 3.5, 2, 3.5], [2, 3.5, 2, 0]],
  t: [[1, 0, 1, 5], [0, 3.5, 2, 3.5], [1, 0, 2, 0]],
  e: [[0, 3.5, 2, 3.5], [0, 3.5, 0, 0], [0, 0, 2, 0], [0, 1.75, 2, 1.75]],
  r: [[0, 0, 0, 3.5], [0, 3.5, 2, 3.5], [2, 3.5, 2, 2]],
  p: [[0, -1.5, 0, 3.5], [0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0]],
  i: [[1, 0, 1, 3.5], [1, 4.3, 1, 4.9]],
  s: [[2, 3.5, 0, 3.5], [0, 3.5, 0, 1.75], [0, 1.75, 2, 1.75], [2, 1.75, 2, 0], [2, 0, 0, 0]],
  M: [[0, 0, 0, 5], [0, 5, 1, 2.5], [1, 2.5, 2, 5], [2, 5, 2, 0]],
  k: [[0, 0, 0, 5], [2, 5, 0.8, 2.5], [1.2, 2, 2, 0]],
  a: [[0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0], [0, 0, 0, 2]],
  H: [[0, 0, 0, 5], [2, 0, 2, 5], [0, 2.5, 2, 2.5]],
  "ä": [[0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0], [0, 0, 0, 2], [0.5, 4.3, 0.5, 4.9], [1.5, 4.3, 1.5, 4.9]],
  "ö": [[0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0], [0, 0, 0, 3.5], [0.5, 4.3, 0.5, 4.9], [1.5, 4.3, 1.5, 4.9]],
  o: [[0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0], [0, 0, 0, 3.5]],
  d: [[0, 3.5, 2, 3.5], [2, 3.5, 2, 0], [2, 0, 0, 0], [0, 0, 0, 3.5], [2, 0, 2, 5]],
  u: [[0, 3.5, 0, 0], [0, 0, 2, 0], [2, 0, 2, 3.5]],
  c: [[2, 3.5, 0, 3.5], [0, 3.5, 0, 0], [0, 0, 2, 0]],
  S: [[2, 5, 0, 5], [0, 5, 0, 2.5], [0, 2.5, 2, 2.5], [2, 2.5, 2, 0], [2, 0, 0, 0]],
});

function buildCrane(b, p) {
  const C = "etela", x = -45, z = 30;
  // Paikka (-45, 30) — Mika 2027-01-02: siirto kaivurin viereen
  // torin lounaiskulmaan (kaivuri (-60, 28), 15 m lännessä).
  // Aiemmin (152, 69,5), Space-mallin mukainen paikka torin
  // kaakkoispuolella, ~98 m lähimmästä ratikkapysäkistä.
  // Masto kahden 14 m korttelin 6 m raossa ei erottunut missään
  // kulmassa. Masto ja puomi paksunnettu v3:ssa ja maalattu
  // nosturinkeltaiseksi (poikkeama Space-mallin harmaasta), lisäksi
  // betonijalusta, vastapaino ja koukku. V4:ssä masto ja puomi
  // suurennettu yhä (masto 30 m, puomi 1,8 m) ja lisätty ohjaamo,
  // vastapuomi ja kuorma, jotta nosturi erottuu kaukaakin.
  // Korjauskierros 7, lisäys (Mika 2026-12-16 10:40 EET, kaksi
  // täsmennyskuvaa torin nurkan nostokuresta): kuvissa masto ja
  // puomi ovat RISTIKKOA, eivät umpipalkkia — masto on avoin
  // nelikulmainen ristikotorni, puomi ja vastapuomi ovat
  // kolmioristikoita (syvä juuressa, kapeneva kärkeen).
  // Rakennettu Astralin omilla beam-primitiiveillä yhtenä
  // multi-osana per rakenne (P0-TOOL, ei ulkoista mallia).
  // Väri pysyy nosturinkeltaisena (mallin valinta; kuvien
  // kurjet ovat eri värisiä — punavalkoinen ja keltainen —
  // eli eri kurjet, ks. raportti). Kyltissä on Mikan oma
  // tuotantoteksti viivakirjaimina (korjauskierros 7, lisäys 2,
  // Mika 2026-12-16 11:14 EET) — se on sallittu, toisin kuin
  // kuvien HOAS/99-merkit, joita ei saa mainostaa (Mika
  // 2026-12-16 10:41 EET) eikä niitä ole missään.
  const vadd = (a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]];
  const vscale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vlerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  // Ristikon ylös-suunta (x-y-tasossa, y > 0).
  const trussUp = (a, c) => {
    const d = [c[0] - a[0], c[1] - a[1], 0];
    const len = Math.hypot(d[0], d[1]);
    const u = [-d[1] / len, d[0] / len, 0];
    return u[1] < 0 ? [-u[0], -u[1], 0] : u;
  };
  // Kolmioristikko: alapaarre + yläpaarre (kapeneva) + pystyt
  // + vinotuet (vuorotellen). Palauttaa beam-geometriat.
  const trussGeos = (a, c, depthRoot, depthTip, verticals) => {
    const up = trussUp(a, c);
    const depthAt = (t) => depthRoot + (depthTip - depthRoot) * t;
    const geos = [beamGeometry(a, c, 0.25, 0.25)];
    geos.push(beamGeometry(vadd(a, vscale(up, depthRoot)), vadd(c, vscale(up, depthTip)), 0.25, 0.25));
    for (let i = 1; i <= verticals; i++) {
      const t = i / (verticals + 1);
      const base = vlerp(a, c, t);
      geos.push(beamGeometry(base, vadd(base, vscale(up, depthAt(t))), 0.18, 0.18));
    }
    for (let i = 0; i < verticals; i++) {
      const t0 = i / (verticals + 1), t1 = (i + 1) / (verticals + 1);
      const p0 = vlerp(a, c, t0), p1 = vlerp(a, c, t1);
      const q0 = vadd(p0, vscale(up, depthAt(t0))), q1 = vadd(p1, vscale(up, depthAt(t1)));
      geos.push(beamGeometry(i % 2 === 0 ? p0 : q0, i % 2 === 0 ? q1 : p1, 0.18, 0.18));
    }
    return geos;
  };
  b.box("square:crane:base", "Nosturi · betonijalusta", "crane", [x, 0.4, z], [4, 0.8, 4], p.pedestal, { chunk: C });
  // Ristikkomasto: 4 kulmapylvästä (2,2 m neliö) + vaakakehät
  // 2,95 m välein + vinotuet joka sivulla (vuorotellen).
  // Mika 2026-12-19: 15 m korkeampi (masto 30 -> 45 m) —
  // puomi mahtuu kääntymään (lähimmät katot 17,4 m, puomi
  // 41,5 m+), ja korkeampi kurki näyttää oikealta torninosturilta.
  const mastGeos = [];
  const HW = 1.1, Y0 = 0.8, Y1 = 45, SECTIONS = 15;
  const secH = (Y1 - Y0) / SECTIONS;
  const levelY = (k) => Y0 + secH * k;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    mastGeos.push(beamGeometry([x + sx * HW, Y0, z + sz * HW], [x + sx * HW, Y1, z + sz * HW], 0.25, 0.25));
  }
  for (let k = 1; k < SECTIONS; k++) {
    const y = levelY(k);
    mastGeos.push(
      beamGeometry([x - HW, y, z - HW], [x + HW, y, z - HW], 0.18, 0.18),
      beamGeometry([x + HW, y, z - HW], [x + HW, y, z + HW], 0.18, 0.18),
      beamGeometry([x + HW, y, z + HW], [x - HW, y, z + HW], 0.18, 0.18),
      beamGeometry([x - HW, y, z + HW], [x - HW, y, z - HW], 0.18, 0.18));
  }
  const mastFaces = [
    [[-HW, -HW], [HW, -HW]], [[HW, -HW], [HW, HW]],
    [[HW, HW], [-HW, HW]], [[-HW, HW], [-HW, -HW]],
  ];
  for (let k = 0; k < SECTIONS; k++) {
    const yA = levelY(k), yB = levelY(k + 1);
    for (let f = 0; f < 4; f++) {
      const [a, c] = mastFaces[f];
      const flip = (k + f) % 2 === 0;
      const pA = flip ? [x + a[0], yA, z + a[1]] : [x + a[0], yB, z + a[1]];
      const pB = flip ? [x + c[0], yB, z + c[1]] : [x + c[0], yA, z + c[1]];
      mastGeos.push(beamGeometry(pA, pB, 0.18, 0.18));
    }
  }
  b.multi("square:crane:mast-lattice", "Nosturi · ristikkomasto", "crane", mastGeos, p.crane, { chunk: C });
  // Tornin huippu + puomin vetotangot (Mika 2026-12-19: "noi ei
  // ihan ole kantavia"): 20 m puomi roikkui pelkän juuriliitoksen
  // varassa ilman huippua. Nyt maston päällä on huippu (A-kehikko,
  // huippu y 49,5) ja vetotangot huipulta puomin kärkeen ja
  // vastapuomin päähän — kuten oikeassa torninosturissa.
  // Huipun jalat seisovat maston ylärengasessa (y 45, lisätty
  // tähän; masto päättyi ennen ilman ylärengasta).
  const apexGeos = [];
  apexGeos.push(
    beamGeometry([x - HW, 45, z - HW], [x + HW, 45, z - HW], 0.18, 0.18),
    beamGeometry([x + HW, 45, z - HW], [x + HW, 45, z + HW], 0.18, 0.18),
    beamGeometry([x + HW, 45, z + HW], [x - HW, 45, z + HW], 0.18, 0.18),
    beamGeometry([x - HW, 45, z + HW], [x - HW, 45, z - HW], 0.18, 0.18));
  apexGeos.push(
    beamGeometry([x - HW, 45, z], [x, 49.5, z], 0.2, 0.2),
    beamGeometry([x + HW, 45, z], [x, 49.5, z], 0.2, 0.2));
  apexGeos.push(
    beamGeometry([x, 49.5, z], [x + 15.5, 44.0, z], 0.12, 0.12),
    beamGeometry([x, 49.5, z], [x - 10, 38.8, z], 0.12, 0.12));
  b.multi("square:crane:apex", "Nosturi · tornin huippu + vetotangot", "crane", apexGeos, p.crane, { chunk: C });
  // Ohjaamo lasitettuna (Mika 2026-12-18: "keksiä läpinäkyvät
  // lasit sinne ohjaamoon", kun taikuri pääsi tasanteelle):
  // umpinaisen laatikon sijaan kehikko — lattia + katto +
  // 4 kulmapilaria keltaisina — ja sivuille lasiruudut
  // (laji "glass", vaaleansininen; renderöijä tekee niistä
  // läpinäkyvän materiaalin). Koko yhä 3×3×2,5 m, y 40,25–42,75
  // (Mika 2026-12-19: masto 15 m korkeampi, 30 -> 45 m).
  b.box("square:crane:cab:floor", "Nosturi · ohjaamo · lattia", "crane", [x, 40.35, z], [3, 0.2, 3], p.crane, { chunk: C });
  b.box("square:crane:cab:roof", "Nosturi · ohjaamo · katto", "crane", [x, 42.65, z], [3, 0.2, 3], p.crane, { chunk: C });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.box(`square:crane:cab:post:${sx > 0 ? "e" : "w"}${sz > 0 ? "s" : "n"}`, "Nosturi · ohjaamo · kulmapilari", "crane",
      [x + sx * 1.375, 41.5, z + sz * 1.375], [0.25, 2.1, 0.25], p.crane, { chunk: C });
  }
  b.box("square:crane:cab:glass:north", "Nosturi · ohjaamo · lasi (pohjoinen)", "glass", [x + 0.5625, 41.5, z - 1.47], [1.375, 2.1, 0.06], p.glass, { chunk: C });
  b.box("square:crane:cab:glass:south", "Nosturi · ohjaamo · lasi (eteläinen)", "glass", [x, 41.5, z + 1.47], [2.5, 2.1, 0.06], p.glass, { chunk: C });
  b.box("square:crane:cab:glass:west", "Nosturi · ohjaamo · lasi (läntinen)", "glass", [x - 1.47, 41.5, z], [0.06, 2.1, 2.5], p.glass, { chunk: C });
  b.box("square:crane:cab:glass:east", "Nosturi · ohjaamo · lasi (itäinen)", "glass", [x + 1.47, 41.5, z], [0.06, 2.1, 2.5], p.glass, { chunk: C });
  // Ohjaamon ovi + sisustus (Mika 2026-12-18: "Rakenna ohjaamon
  // sisustus ja sisäänmeno"): pohjoissivulla oviaukko länsipuolella
  // (x 150,75–151,625, täysi 2,1 m korkeus, tasanteen puolella) +
  // lasi itäpuolella; aukon itäreunassa keltainen karmipilari.
  // Sisällä istuin (jalusta + selkänoja lännessä, kasvot itään
  // puomille ja kuormalle päin) + käsinojien ohjauskonsolit ja
  // 2 ohjainsauvaa. Ohjaamo on maston päällä keskellä (ristikko
  // kulkee sen läpi, sisätila on avoin), joten istuin on ohjaamon
  // keskellä ristikon sisällä — sisään ja ulos mennään
  // napsautuksella oven kautta, ei kävellen ristikon läpi.
  b.box("square:crane:cab:door:post", "Nosturi · ohjaamo · oven karmipilari", "crane", [x - 0.25, 41.5, z - 1.47], [0.25, 2.1, 0.25], p.crane, { chunk: C });
  b.box("square:crane:cab:seat:base", "Nosturi · ohjaamo · istuin", "crane", [x, 40.5, z], [0.55, 0.5, 0.55], p.steel, { chunk: C });
  b.box("square:crane:cab:seat:back", "Nosturi · ohjaamo · istuimen selkänoja", "crane", [x - 0.35, 41.1, z], [0.15, 0.7, 0.55], p.steel, { chunk: C });
  b.box("square:crane:cab:console:left", "Nosturi · ohjaamo · ohjauskonsoli (vasen)", "crane", [x + 0.1, 40.85, z - 0.35], [0.5, 0.15, 0.15], p.steel, { chunk: C });
  b.box("square:crane:cab:console:right", "Nosturi · ohjaamo · ohjauskonsoli (oikea)", "crane", [x + 0.1, 40.85, z + 0.35], [0.5, 0.15, 0.15], p.steel, { chunk: C });
  b.box("square:crane:cab:stick:left", "Nosturi · ohjaamo · ohjainsauva (vasen)", "crane", [x + 0.2, 41.0, z - 0.35], [0.09, 0.25, 0.09], p.crane, { chunk: C });
  b.box("square:crane:cab:stick:right", "Nosturi · ohjaamo · ohjainsauva (oikea)", "crane", [x + 0.2, 41.0, z + 0.35], [0.09, 0.25, 0.09], p.crane, { chunk: C });
  // Tikkaat maston pohjoissivulle + tasanne ohjaamon viereen
  // (taikurin kiipeäminen, Mika 2026-12-18: "Miten se saadaan
  // kiipeämään sinne ylös ohjaamoon"). Eteläsivu on kyltin
  // peittämä (laatta y 20,2–21,8) ja länsipuolen yllä on
  // vastapuomi, joten tikkaat ovat pohjoissivulla (z = 28,78),
  // josta on vapaa näkymä torille. Tikkaat: 2 kiskoa
  // (y 0,8–40,25) + askelmat 0,35 m välein (112 askelmaa);
  // tasanne ohjaamon pohjoispuolella, pinta y 40,25 = ohjaamon
  // lattian taso, ulottuu tikkaiden alle asti, joten ylhäällä
  // siirrytään suoraan tikkaalta tasanteelle. Teräksenharmaa,
  // jotta tikkaat erottuvat keltaisesta mastosta.
  const ladderGeos = [];
  ladderGeos.push(
    beamGeometry([x - 0.25, 0.8, z - 1.22], [x - 0.25, 40.25, z - 1.22], 0.08, 0.08),
    beamGeometry([x + 0.25, 0.8, z - 1.22], [x + 0.25, 40.25, z - 1.22], 0.08, 0.08));
  for (let y = 1.05; y <= 40.1; y += 0.35) {
    ladderGeos.push(beamGeometry([x - 0.25, y, z - 1.22], [x + 0.25, y, z - 1.22], 0.06, 0.06));
  }
  b.multi("square:crane:ladder", "Nosturi · tikkaat", "crane", ladderGeos, p.steel, { chunk: C });
  // Tikkaiden kiinnikkeet (Mika 2026-12-19: "noi ei ihan ole
  // kantavia"): kiskot leijuivat 12 cm maston pinnasta ilman
  // kiinnikkeitä. Nyt lyhyt kiinnike kummaltakin kiskolta
  // maston vaakakehälle joka kehätasolla (y 3,75–39,1).
  const ladderBracketGeos = [];
  for (let k = 1; k <= 13; k++) {
    const y = levelY(k);
    for (const rx of [x - 0.25, x + 0.25]) {
      ladderBracketGeos.push(beamGeometry([rx, y, z - 1.22], [rx, y, z - 1.1], 0.06, 0.06));
    }
  }
  b.multi("square:crane:ladder:brackets", "Nosturi · tikkaiden kiinnikkeet", "crane", ladderBracketGeos, p.steel, { chunk: C });
  b.box("square:crane:platform", "Nosturi · ohjaamon tasanne", "crane",
    [x - 0.5, 40.15, z - 2.25], [2.0, 0.2, 2.5], p.steel, { chunk: C });
  // Tasanteen tuet (Mika 2026-12-19: "noi ei ihan ole kantavia"):
  // tasanne leijui ilman tukia. Nyt 2 vinotukea tasanteen
  // pohjoisreunan alta maston pohjoispinnalle (y 37) + poikkitanko
  // tukien yläpäiden väliin tasanteen alle.
  const platformBracketGeos = [
    beamGeometry([x - 1.3, 40.05, z - 3.1], [x - 1.3, 37.0, z - 1.1], 0.14, 0.14),
    beamGeometry([x + 0.3, 40.05, z - 3.1], [x + 0.3, 37.0, z - 1.1], 0.14, 0.14),
    beamGeometry([x - 1.3, 40.05, z - 3.1], [x + 0.3, 40.05, z - 3.1], 0.14, 0.14),
  ];
  b.multi("square:crane:platform:brackets", "Nosturi · tasanteen tuet", "crane", platformBracketGeos, p.crane, { chunk: C });
  // Puomi: Space-laatikko (20, 0,5, 0,5) keskipisteessä (6, 40,5, 0),
  // kallistus 0,32 rad — päätepisteet laskettu kallistuksesta.
  // Nyt kolmioristikkona (syvyys 1,3 m juuressa -> 0,4 m kärjessä).
  const c = Math.cos(0.32), s = Math.sin(0.32);
  const jibA = [x + 6 - 10 * c, 40.5 - 10 * s, z];
  const jibB = [x + 6 + 10 * c, 40.5 + 10 * s, z];
  b.multi("square:crane:jib-truss", "Nosturi · puomin ristikko", "crane",
    trussGeos(jibA, jibB, 1.3, 0.4, 7), p.crane, { chunk: C, collidable: false });
  // Vastapuomi samoin, pienempänä.
  const cjA = [x - 2, 41, z], cjB = [x - 10, 38.5, z];
  b.multi("square:crane:counter-jib-truss", "Nosturi · vastapuomin ristikko", "crane",
    trussGeos(cjA, cjB, 0.9, 0.35, 2), p.crane, { chunk: C, collidable: false });
  // Vastapaino vastapuomin päähän (kuvissa paino on
  // vastapuomin päässä, ei puomin juuressa).
  b.box("square:crane:counterweight", "Nosturi · vastapaino", "crane",
    [x - 9.5, 37.3, z], [1.6, 2.0, 1.2], p.crane, { chunk: C, collidable: false });
  // Kyltti tornin eteläpinnalla: valkoinen laatta 4,0×1,6 m
  // + Mikan oma tuotantoteksti viivakirjaimina (korjauskierros 7,
  // lisäys 2, Mika 2026-12-16 11:14 EET). Laatta on suurempi kuin
  // kierroksen 7 tyhjä 2,0×1,2 m laatta, jotta 24 merkin rivit
  // mahtuvat luettavasti; torni on 2,2 m leveä, joten laatta
  // ylittää tornin 0,9 m molemmin puolin (kuin mainostaulu),
  // mutta jää 6 m rakoon korttelien väliin eikä törmää mihinkään
  // (laatta y 20,2..21,8 m, korttelit 14 m, puomi y 40,5 m).
  // Kirjaimet ovat laatan etupinnalla (z = etupinta + 0,02 m),
  // väri #33302a kuten BAR-kyltin kirjaimet; laji "crane-sign"
  // (oma laji, jotta BAR-testin "sign"-laatat pysyvät
  // pelkkinä laattoina, ja detailKinds piilottaa kirjaimet
  // reduced-tilassa kuten laatan).
  b.box("square:crane:sign:plate", "Nosturi · kyltti (R&X Enterprises presents Mika Härkönen productions Seikka)", "sign",
    [x, 21, z + 1.3], [4.0, 1.6, 0.08], "#f4f1ea", { chunk: C, collidable: false });
  const signZ = z + 1.3 + 0.04 + 0.02;
  const letterGeos = [];
  CRANE_SIGN_LINES.forEach((line, li) => {
    const baseline = 21 + (1 - li) * 0.48;
    const width = (line.length - 1) * CRANE_SIGN_ADVANCE + 2 * CRANE_SIGN_UNIT;
    const startX = x - width / 2;
    let advance = 0;
    for (const ch of line) {
      if (ch !== " ") {
        const glyph = CRANE_SIGN_GLYPHS[ch];
        if (!glyph) throw new Error(`Nosturin kyltti: merkki '${ch}' puuttuu viivafontista`);
        for (const [gx1, gy1, gx2, gy2] of glyph) {
          letterGeos.push(beamGeometry(
            [startX + advance + gx1 * CRANE_SIGN_UNIT, baseline + gy1 * CRANE_SIGN_UNIT, signZ],
            [startX + advance + gx2 * CRANE_SIGN_UNIT, baseline + gy2 * CRANE_SIGN_UNIT, signZ],
            0.025, 0.025));
        }
      }
      advance += CRANE_SIGN_ADVANCE;
    }
  });
  b.multi("square:crane:sign:letters", "Nosturi · kyltti · teksti", "crane-sign",
    letterGeos, "#33302a", { chunk: C, collidable: false });
  // Vaijerit + vaunu + koukku (Mika 2026-12-19: "ootko nähnyt
  // niiden koukkuja" — kuvissa koukku roikkuu puomin alla
  // kulkevasta vaunusta kolmella vaijerilla, ja koukku on
  // koukun muotoinen, ei laatikko): vaunu puomin alaparran
  // alla kärjen puolella (x+14,5, parren y 43,32), siitä
  // 3 vaijeria alas koukkuplokkiin (teräksenharmaa laatikko)
  // + kaareva koukku sen alle (varsi + 4 kaaripalkkia,
  // kaari r 0,35, kulmat 90 -> -70 astetta). Kuorma roikkuu
  // koukun kärjen alla.
  b.box("square:crane:trolley", "Nosturi · vaunu", "crane",
    [x + 14.5, 42.9, z], [1.4, 0.5, 1.0], p.steel, { chunk: C, collidable: false });
  for (const [suffix, dz] of [["", 0], ["-2", 0.3], ["-3", -0.3]]) {
    b.cylinder(`square:crane:cable${suffix}`, `Nosturi · vaijeri${suffix ? " " + suffix.slice(1) : ""}`, "crane",
      [x + 14.5, 39.0, z + dz], 0.08, 7.3, p.steel, 5, { chunk: C, collidable: false });
  }
  const hookArc = [90, 45, 0, -45, -70].map((deg) => {
    const a = deg * Math.PI / 180;
    return [x + 14.5 + 0.35 * Math.cos(a), 33.55 + 0.35 * Math.sin(a), z];
  });
  const hookGeos = [
    boxGeometry([x + 14.5, 34.9, z], [0.7, 1.0, 0.5]),
    beamGeometry([x + 14.5, 34.4, z], [x + 14.5, 33.9, z], 0.14, 0.14),
  ];
  for (let i = 0; i + 1 < hookArc.length; i++) {
    hookGeos.push(beamGeometry(hookArc[i], hookArc[i + 1], 0.12, 0.12));
  }
  b.multi("square:crane:hook", "Nosturi · koukku (plokki + kaareva koukku)", "crane",
    hookGeos, p.steel, { chunk: C, collidable: false });
  b.box("square:crane:load", "Nosturi · kuorma", "crane", [x + 14.5, 31.9, z], [2.5, 2, 2.5], "#c96a7a", { chunk: C, collidable: false });
  // Työvalot hämärään (kuvissa palavat puomissa ja tornissa):
  // light-sphere-pallot, joiden emissiivisyys seuraa yöhehkua
  // (demo: litKinds) — päivällä himmeät, yöllä kirkkaat.
  // Valorivi puomilla (Mika 2026-12-19, yökuvat: puomin alla
  // palaa valorivi, ei yksi valo): valot 3–6 puomin alaparran
  // alla 3,5 m välein, 0,5 m parren alapuolella; parren linja
  // on jibA–jibB, joten paikat lasketaan siitä, ei kovakoodata.
  const jibChordY = (lx) => jibA[1] + (jibB[1] - jibA[1]) * (lx - jibA[0]) / (jibB[0] - jibA[0]);
  for (const [i, pos] of [
    [0, [x - 1, 16, z + 1.35]], [1, [x + 1, 20, z + 1.35]], [2, [x + 14, 42.7, z]],
    [3, [x, jibChordY(x) - 0.5, z]],
    [4, [x + 3.5, jibChordY(x + 3.5) - 0.5, z]],
    [5, [x + 7, jibChordY(x + 7) - 0.5, z]],
    [6, [x + 10.5, jibChordY(x + 10.5) - 0.5, z]],
  ]) {
    b.sphere(`square:crane:work-light:${i}`, `Nosturi · työvalo ${i + 1}`, "light-sphere",
      pos, 0.32, p.lamp, 10, 6, { chunk: C, collidable: false });
  }
  return 1;
}

function buildLightStrings(b, p) {
  let count = 0;
  const sagPoint = (a, b, sag, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
    a[2] + (b[2] - a[2]) * t,
  ];
  const addString = (id, label, a, c, sag, bulbs, chunk) => {
    const dist = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = bulbs || Math.max(6, Math.round(dist / 1.1));
    const geos = [];
    for (let i = 0; i < 6; i++) geos.push(beamGeometry(sagPoint(a, c, sag, i / 6), sagPoint(a, c, sag, (i + 1) / 6), 0.04, 0.04));
    for (let j = 1; j < n; j++) {
      const q = sagPoint(a, c, sag, j / n);
      geos.push(octaGeometry([q[0], q[1] - 0.12, q[2]], 0.09));
    }
    b.multi(id, label, "light-string", geos, p.light, { chunk, collidable: false, emissive: true });
    count += 1;
  };
  // Kojukäytävien valonauhat pylväiden välillä (Space-paikat, z käännetty).
  const aisle = [[11, 5.4, -12.2], [20, 5.4, -12.2], [29, 5.4, -12.2], [38, 5.4, -12.2], [46, 5.4, -12.2]];
  for (let i = 0; i < aisle.length - 1; i++) {
    addString(`market:light-string:${count}`, `Kojukäytävä · valonauha ${i + 1}`, aisle[i], aisle[i + 1], 0.85, 0,
      chunkForPoint((aisle[i][0] + aisle[i + 1][0]) / 2, -12.2));
  }
  const cross = [[15, 5.2, -5.5], [26, 5.2, -5.5], [37, 5.2, -5.5], [46, 5.2, -5.5]];
  for (let i = 0; i < cross.length - 1; i++) {
    addString(`market:light-string:${count}`, `Kojukäytävä · poikittaisnauha ${i + 1}`, cross[i], cross[i + 1], 0.8, 0,
      chunkForPoint((cross[i][0] + cross[i + 1][0]) / 2, -5.5));
    addString(`market:light-string:${count}`, `Kojukäytävä · yhdysnauha ${i + 1}`, cross[i], aisle[i], 0.7, 0,
      chunkForPoint((cross[i][0] + aisle[i][0]) / 2, -8.85));
  }
  const left = [[-42, 5.2, 10], [-32, 5.2, 10], [-22, 5.2, 10], [-13, 5.2, 8]];
  for (let i = 0; i < left.length - 1; i++) {
    addString(`market:light-string:${count}`, `Kojukäytävä · vasen nauha ${i + 1}`, left[i], left[i + 1], 0.8, 0,
      chunkForPoint((left[i][0] + left[i + 1][0]) / 2, 10));
  }
  addString(`market:light-string:${count}`, "Kojukäytävä · nauha puulle", left[3], [-14.5, 8.5, -1], 1.1, 16,
    chunkForPoint(-13.75, 3.5));
  // Kahvilaterassin köynnökset + valonauhat pilarien välillä.
  const tops = [11.5, 19, 26.5, 34, 41.5];
  for (let i = 0; i < tops.length - 1; i++) {
    const a = [tops[i], 2.45, -32.6], bb = [tops[i + 1], 2.45, -32.6];
    const mid = [(a[0] + bb[0]) / 2, a[1] - 0.85, -32.6];
    const geos = [];
    for (let s = 0; s < 6; s++) {
      const bez = t => {
        const u = 1 - t;
        return [
          u * u * a[0] + 2 * u * t * mid[0] + t * t * bb[0],
          u * u * a[1] + 2 * u * t * mid[1] + t * t * bb[1],
          -32.6,
        ];
      };
      geos.push(beamGeometry(bez(s / 6), bez((s + 1) / 6), 0.32, 0.32));
    }
    b.multi(`square:cafe:garland:${i}`, `Kahvilaterassi · köynnös ${i + 1}`, "garland", geos, p.garland, { chunk: "kirkko", collidable: false });
    addString(`square:cafe:light-string:${i}`, `Kahvilaterassi · valonauha ${i + 1}`,
      [tops[i], 2.35, -32.6], [tops[i + 1], 2.35, -32.6], 0.8, 14, "kirkko");
  }
  return count;
}

function buildLamps(b, p) {
  const positions = [];
  for (const x of [-36, -24, -12, 0, 12, 24, 36]) { positions.push([x, -31.5]); positions.push([x, 33.5]); }
  for (const z of [-28, -14, 0, 14, 28]) { positions.push([-40, z]); positions.push([40, z]); }
  positions.forEach(([x, z], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:lamp:${i}:post`, `Lyhty ${i + 1} · pylväs`, "lamp-post", [x, 2.15, z], 0.13, 4.3, p.shadow, 10, { chunk });
    b.sphere(`square:lamp:${i}:globe`, `Lyhty ${i + 1} · valo`, "light-sphere", [x, 4.5, z], 0.32, p.lamp, 10, 6, { chunk, collidable: false });
  });
  return positions.length;
}

function buildBenches(b, p) {
  const benches = [
    [3, 13.5, 0], [3, -3.5, -Math.PI], [-5.5, 5, -Math.PI / 2],
    [11.5, 5, Math.PI / 2], [-28, -30, 0], [7, -30.8, 0],
  ];
  benches.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.box(`square:bench:${i}:seat`, `Penkki ${i + 1} · istuin`, "bench", [x, 0.53, z], [1.9, 0.12, 0.5], p.wood, { chunk, rotY });
    const bx = x - 0.25 * Math.sin(rotY), bz = z - 0.25 * Math.cos(rotY);
    b.box(`square:bench:${i}:back`, `Penkki ${i + 1} · selkänoja`, "bench", [bx, 0.8, bz], [1.9, 0.5, 0.1], p.wood, { chunk, rotY });
  });
  return benches.length;
}

function buildTrees(b, p) {
  const positions = [
    [-42, 28], [42, 28], [-42, -26], [42, -26], [-48, -14], [48, 14],
    [-46, -70], [20, -65], [27, -72], [33, -80], [46, -68],
    [-40, -85], [10, -88], [38, -60], [-20, -75], [0, -82],
  ];
  positions.forEach(([x, z], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:tree:${i}:trunk`, `Lehtipuu ${i + 1} · runko`, "tree-trunk", [x, 1.3, z], 0.26, 2.6, p.wood, 10, { chunk });
    b.sphere(`square:tree:${i}:canopy`, `Lehtipuu ${i + 1} · latvus`, "tree-canopy", [x, 4.8, z], 2.2, p.foliage, 10, 6, { chunk, collidable: false });
  });
  return positions.length;
}

function buildCafeTerrace(b, p) {
  const C = "kirkko";
  b.box("square:cafe:deck", "Kahvilaterassi · kansi", "building", [27, 0.55, -39], [34, 0.5, 15], p.wood, { chunk: C });
  // Puulankut kannen päällä: kansi on puuta Mikan päätöksellä
  // 2026-12-12 (Space-mallissa mukulakivi, ks. textures.md).
  // 12 lankkua x-suunnassa, vuorotellen kahta puunsävyä, 0,05 m raot.
  for (let i = 0; i < 12; i++) {
    b.box(`square:cafe:plank:${i}`, `Kahvilaterassi · lankku ${i + 1}`, "deck-plank",
      [27, 0.82, -45.9 + i * 1.25], [34, 0.04, 1.2], i % 2 ? "#6b4a33" : "#7a563e", { chunk: C, collidable: false });
  }
  b.box("square:cafe:wall", "Kahvilaterassi · reunamuuri", "building", [27, 0.45, -31.8], [34, 0.9, 0.6], p.stone, { chunk: C });
  const tables = [[17, -37], [24.5, -41.5], [31, -36.5], [38, -41], [20.5, -44]];
  tables.forEach(([x, z], i) => {
    b.box(`square:cafe:table:${i}:top`, `Kahvilaterassi · pöytä ${i + 1}`, "stall-counter", [x, 1.55, z], [1.5, 0.08, 1.5], p.trim, { chunk: C });
    b.cylinder(`square:cafe:table:${i}:leg`, `Kahvilaterassi · pöydän jalka ${i + 1}`, "stall-counter", [x, 1.15, z], 0.08, 0.75, p.shadow, 8, { chunk: C, collidable: false });
  });
  // Tuolit: 3 / pöytä, r=1,25 pöydästä, kiinteät 120° kulmat
  // (Space arpoo kulmat; Astralissa deterministiset).
  let chairCount = 0;
  tables.forEach(([x, z], i) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2 * Math.PI / 3;
      const cx = x + Math.cos(a) * 1.25, cz = z + Math.sin(a) * 1.25;
      const rotY = -a + Math.PI / 2;
      const id = `square:cafe:chair:${i}:${k}`;
      const off = (lx, lz) => [
        cx + lx * Math.cos(rotY) + lz * Math.sin(rotY),
        cz - lx * Math.sin(rotY) + lz * Math.cos(rotY),
      ];
      const chairParts = [
        ["seat", [0, 0.46, 0], [0.52, 0.06, 0.5]],
        ["back", [0, 0.78, -0.24], [0.52, 0.55, 0.06]],
        ["leg:0", [-0.22, 0.23, -0.2], [0.05, 0.46, 0.05]],
        ["leg:1", [0.22, 0.23, -0.2], [0.05, 0.46, 0.05]],
        ["leg:2", [-0.22, 0.23, 0.2], [0.05, 0.46, 0.05]],
        ["leg:3", [0.22, 0.23, 0.2], [0.05, 0.46, 0.05]],
      ];
      for (const [part, [lx, ly, lz], size] of chairParts) {
        const [wx, wz] = off(lx, lz);
        b.box(`${id}:${part}`, `Kahvilaterassi · tuoli ${i + 1}.${k + 1} · ${part}`, "chair", [wx, 0.8 + ly, wz], size, p.shadow, { chunk: C, rotY, collidable: false });
      }
      chairCount += 1;
    }
  });
  b.cylinder("square:cafe:bin", "Kahvilaterassi · roska-astia", "stall-counter", [13.5, 0.5, -35.5], 0.4, 1.05, p.steel, 12, { chunk: C });
  for (const [i, x] of [[0, 11.5], [1, 19], [2, 26.5], [3, 34], [4, 41.5]]) {
    b.box(`square:cafe:pillar:${i}`, `Kahvilaterassi · pilari ${i + 1}`, "building", [x, 1.65, -32.6], [1.05, 1.7, 1.05], p.stone, { chunk: C });
  }
  return chairCount;
}

/**
 * BAR-kyltti portaiden juurella (Space barSign, r. 403-430): A-kyltti,
 * kaksi tasoa 0,95 x 1,3 m, keskipiste Astral (2,5, 0,62, -30,5),
 * rotY +0,5, kallistukset ±0,32 rad. Tasot ovat 0,04 m paksuja
 * laatikoita; "BAR"-teksti on rakennettu palkkivedoista Astralin
 * omilla primitiiveillä (ei kuvaa): kirjaimet 0,26 m korkeat,
 * viivanleveys 0,035 m (B 6 vetoa, A 3, R 5), kehys samoin.
 * Pienet rivit "HOT COCKTAIL" ja "· glögi ·" (30/28 px,
 * n. 3 cm kapiteelikorkeus) jäävät tekstuurimääritykseksi —
 * niille ei ole Astralissa tekstiprimitiiviä eikä 18 glyyfiä
 * kannata rakentaa 3 cm koossa.
 */
function buildBarSign(b, p) {
  // chunkForPoint antaisi "kirkko" (z -30,5 < -30), mutta kyltti
  // seisoo torilla portaiden juurella, ei portaissa.
  const C = "plaza";
  const group = [2.5, 0, -30.5], rotY = 0.5;
  const rotX = ([x, y, z], t) => [x, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  const toWorld = ([x, y, z]) => {
    const [wx, , wz] = rotatePointY([x, y, z], [0, 0], rotY);
    return [wx + group[0], y, wz + group[2]];
  };
  // Tason paikallinen piste (u, v, o) -> maailma: ensin kallistus
  // rotX tason keskipisteen ympäri, sitten tason 2 kääntö (rotY π),
  // sitten tason paikka ryhmässä ja ryhmän kierto + siirto.
  const panelLocal = (r, panel) => {
    let q = rotX(r, panel.tilt);
    if (panel.flip) q = [-q[0], q[1], -q[2]];
    return toWorld([q[0], q[1] + 0.62, q[2] + panel.panelZ]);
  };
  const panels = [
    { id: "0", tilt: -0.32, flip: false, panelZ: 0.2 },
    { id: "1", tilt: 0.32, flip: true, panelZ: -0.2 },
  ];
  // BAR-viivakirjaimet (u, v): B 6 vetoa, A 3, R 5.
  const strokes = [
    [[-0.33, 0.09], [-0.33, -0.17]], [[-0.33, 0.09], [-0.17, 0.09]],
    [[-0.33, -0.04], [-0.17, -0.04]], [[-0.33, -0.17], [-0.17, -0.17]],
    [[-0.17, 0.09], [-0.17, -0.04]], [[-0.17, -0.04], [-0.17, -0.17]],
    [[-0.13, -0.17], [-0.03, 0.09]], [[0.07, -0.17], [-0.03, 0.09]],
    [[-0.088, -0.06], [0.028, -0.06]],
    [[0.13, 0.09], [0.13, -0.17]], [[0.13, 0.09], [0.29, 0.09]],
    [[0.13, -0.04], [0.29, -0.04]], [[0.29, 0.09], [0.29, -0.04]],
    [[0.22, -0.04], [0.31, -0.17]],
  ];
  for (const panel of panels) {
    const { points, faces, edges } = boxGeometry([0, 0, 0], [0.95, 1.3, 0.04]);
    b.multi(`square:bar-sign:${panel.id}:panel`, `BAR-kyltti · taso ${+panel.id + 1}`, "bar-sign",
      [{ points: points.map(q => panelLocal(q, panel)), faces, edges }],
      "#f4f1ea", { chunk: C });
    const letterGeos = strokes.map(([a, c]) =>
      beamGeometry(panelLocal([a[0], a[1], 0.045], panel), panelLocal([c[0], c[1], 0.045], panel), 0.035, 0.035));
    b.multi(`square:bar-sign:${panel.id}:letters`, `BAR-kyltti · BAR-teksti ${+panel.id + 1}`, "bar-sign",
      letterGeos, "#33302a", { chunk: C, collidable: false });
    const frame = [
      [[-0.435, 0.61], [0.435, 0.61]], [[0.435, 0.61], [0.435, -0.61]],
      [[0.435, -0.61], [-0.435, -0.61]], [[-0.435, -0.61], [-0.435, 0.61]],
    ];
    const frameGeos = frame.map(([a, c]) =>
      beamGeometry(panelLocal([a[0], a[1], 0.045], panel), panelLocal([c[0], c[1], 0.045], panel), 0.03, 0.03));
    b.multi(`square:bar-sign:${panel.id}:frame`, `BAR-kyltti · kehys ${+panel.id + 1}`, "bar-sign",
      frameGeos, "#8a8578", { chunk: C, collidable: false });
  }
}

/**
 * Suojatiet Space-mallista: tasanteen ylitys (7 raitaa 0,65 x 5,2,
 * x -26..-16,7, z 20,5 Space -> Astral z -20,5) + 6 zebra-ylitystä
 * (zebraEW: raidat 0,75 m leveitä, x alkaen cx-width/2+0,8,
 * väli 1,6, yläpinta y 0,095). Raidat on yhdistetty yhdeksi
 * osaksi / ylitys. Tasanteen raitojen yläpinta on 0,10, jotta ne
 * eivät ole samassa tasossa tasannelatikon yläpinnan (0,07) kanssa.
 */
function buildCrosswalks(b, p) {
  const apronStripes = [];
  for (let s = 0; s < 7; s++) {
    apronStripes.push(boxGeometry([-26 + s * 1.55, 0.08, -20.5], [0.65, 0.04, 5.2]));
  }
  b.multi("street:crosswalk:apron", "Suojatie · tasanteen ylitys", "crosswalk",
    apronStripes, "#d9d9d4", { chunk: "plaza", collidable: false });
  const zebras = [
    { id: "union-aleks", label: "Unioninkatu / Aleksanterinkatu", cx: 58.5, width: 13, cz: 42, depth: 12.5 },
    { id: "west-aleks", label: "Länsikatu / Aleksanterinkatu", cx: -58.5, width: 13, cz: 42, depth: 12.5 },
    { id: "maria-aleks", label: "Mariankatu / Aleksanterinkatu", cx: 110, width: 11, cz: 42, depth: 12.5 },
    { id: "snellman-aleks", label: "Snellmaninkatu / Aleksanterinkatu", cx: -110, width: 11, cz: 42, depth: 12.5 },
    { id: "union-esplanadi", label: "Unioninkatu / Pohjoisesplanadi", cx: 58.5, width: 13, cz: 93.5, depth: 8 },
    { id: "west-esplanadi", label: "Länsikatu / Pohjoisesplanadi", cx: -58.5, width: 13, cz: 93.5, depth: 8 },
  ];
  for (const z of zebras) {
    const stripes = [];
    for (let x = z.cx - z.width / 2 + 0.8; x < z.cx + z.width / 2 - 0.4; x += 1.6) {
      stripes.push(boxGeometry([x, 0.065, z.cz], [0.75, 0.06, z.depth]));
    }
    b.multi(`street:crosswalk:${z.id}`, `Suojatie · ${z.label}`, "crosswalk",
      stripes, "#d9d9d4", { chunk: "etela", collidable: false });
  }
  return 1 + zebras.length;
}

function buildStreetSigns(b, p) {
  const signs = [
    [40, 33.8, -Math.PI], [50, -20, Math.PI / 2], [40, 87.5, -Math.PI],
    [-103, -20, Math.PI / 2], [103, -20, -Math.PI / 2], [40, -87, 0], [40, -122.5, 0],
  ];
  signs.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:sign:${i}:post`, `Katukyltti ${i + 1} · pylväs`, "lamp-post", [x, 1.35, z], 0.06, 2.7, p.steel, 8, { chunk });
    b.box(`square:sign:${i}:plate`, `Katukyltti ${i + 1} · kyltti`, "sign", [x, 2.35, z], [2.3, 0.46, 0.08], p.stone, { chunk, rotY, collidable: false });
  });
  return signs.length;
}

function buildStallLightPoles(b, p) {
  const poles = [
    [11, -12.2], [20, -12.2], [29, -12.2], [38, -12.2], [46, -12.2],
    [15, -5.5], [26, -5.5], [37, -5.5], [46, -5.5],
    [-42, 10], [-32, 10], [-22, 8], [-13, 8],
  ];
  poles.forEach(([x, z], i) => {
    b.cylinder(`market:light-pole:${i}`, `Kojukäytävä · valopylväs ${i + 1}`, "lamp-post", [x, 2.65, z], 0.08, 5.3, p.shadow, 8, { chunk: chunkForPoint(x, z), collidable: false });
  });
  return poles.length;
}

function buildCrystals(b) {
  const crystals = [
    { id: "crystal:blue", label: "Sininen kristalli · patsaan huippu", color: CRYSTAL_COLORS.blue, position: [3, 10.5, 5], collectRadius: 2.5 },
    { id: "crystal:gold", label: "Kultainen kristalli · karusellin katto", color: CRYSTAL_COLORS.gold, position: [15, 6.2, 11], collectRadius: 2.5 },
    { id: "crystal:violet", label: "Violetti kristalli · keskikupoli", color: CRYSTAL_COLORS.violet, position: [-16, 47.9, -72], collectRadius: 2.5 },
  ];
  for (const c of crystals) {
    b.crystal(c.id, c.label, c.position, c.color);
  }
  return crystals.map(c => ({ ...c, sourceId: `senatintori:${c.id}` }));
}

function validateOptions(options) {
  // Oletus on päivänvalo: ChatGPT:n yökuva oli vain grafiikkatesti, demossa
  // käytetään Kitin päivänvaloista 3D-Senaatintoria (Mika 2026-12-12).
  const o = { variant: "day", treeLights: "spheres", statue: "full", camera: "overview", ...options };
  if (!PALETTES[o.variant]) throw new RangeError("Unknown Senaatintori lighting variant.");
  if (!["spheres", "cone", "none"].includes(o.treeLights)) throw new RangeError("Invalid Christmas tree light mode.");
  if (!["full", "pedestal", "none"].includes(o.statue)) throw new RangeError("Invalid statue option.");
  if (!["overview", "follow"].includes(o.camera)) throw new RangeError("Invalid camera option.");
  return o;
}

export function buildSenaatintoriPreset(options = {}) {
  const config = validateOptions(options), p = PALETTES[config.variant], b = createBuilder();
  buildTerrain(b, p);
  buildCathedral(b, p);
  buildSteps(b, p);
  const stallCount = buildMarket(b, p);
  buildChristmasTree(b, p, config.treeLights);
  buildStatue(b, p, config.statue);
  buildCarousel(b, p);
  const buildingCount = buildBuildings(b, p);
  const fillBlockCount = buildFillBlocks(b, p);
  buildStreets(b, p);
  buildOuterStreets(b, p);
  const tramCurveCount = buildTramBranches(b, p);
  const catenaryPoleCount = buildCatenary(b, p);
  const lampCount = buildLamps(b, p);
  const benchCount = buildBenches(b, p);
  const treeCount = buildTrees(b, p);
  const parkTreeCount = buildPark(b, p);
  const peopleCount = buildPeople(b, p);
  const craneCount = buildCrane(b, p);
  const chairCount = buildCafeTerrace(b, p);
  buildBarSign(b, p);
  const crosswalkCount = buildCrosswalks(b, p);
  const signCount = buildStreetSigns(b, p);
  buildStallLightPoles(b, p);
  const lightStringCount = buildLightStrings(b, p);
  const crystals = buildCrystals(b);

  const mapFeatures = b.objects.map(o => ({
    id: o.id, label: o.label, kind: o.kind,
    x: o.position[0], z: o.position[2],
    minX: o.bounds.min[0], maxX: o.bounds.max[0],
    minZ: o.bounds.min[2], maxZ: o.bounds.max[2],
    collidable: o.collidable,
    chunkId: o.chunkId,
  }));
  const chunks = CHUNKS.map(c => {
    const partIds = b.parts.filter(part => part.chunk === c.id).map(part => part.sourceId);
    return { ...c, partCount: partIds.length, partIds };
  });
  return Object.freeze({
    schema: "astral.senatintori.xyz.v1",
    libraryModel: LIBRARY,
    units: "Astral XYZ, Y-up; approximate metres",
    coordinateNote: "Astral z = -Space z, Astral rotY = -Space rotY; Space z+ is north, Astral z+ is south.",
    bounds: Object.freeze({ min: [-165, 0, -151], max: [165, 54, 139] }),
    field: Object.freeze({ plazaWidth: PLAZA_WIDTH, plazaDepth: PLAZA_DEPTH, plazaCenter: PLAZA_CENTER.slice() }),
    grid: Object.freeze({ x: GRID_X, z: GRID_Z, step: 1, vertices: GRID_X * GRID_Z }),
    options: Object.freeze(config),
    parts: b.parts,
    mapFeatures,
    colliders: b.colliders,
    chunks,
    crystals: Object.freeze(crystals),
    counts: Object.freeze({
      parts: b.parts.length,
      mapFeatures: mapFeatures.length,
      colliders: b.colliders.length,
      triangles: b.parts.reduce((sum, part) => sum + (part.skin?.faces || []).reduce((n, face) => n + Math.max(0, face.length - 2), 0), 0),
      stairs: 9,
      stalls: stallCount,
      lamps: lampCount,
      benches: benchCount,
      trees: treeCount,
      buildings: buildingCount,
      signs: signCount,
      crystals: crystals.length,
      chunks: chunks.length,
      fillBlocks: fillBlockCount,
      streets: b.parts.filter(part => part.kind === "street").length,
      tramTracks: b.parts.filter(part => ["tram-track", "tram-bed", "tram-curve-bed", "tram-curve-rail"].includes(part.kind)).length,
      tramCurves: tramCurveCount,
      catenaryPoles: catenaryPoleCount,
      parkTrees: parkTreeCount,
      people: peopleCount,
      lightStrings: lightStringCount,
      chairs: chairCount,
      crane: craneCount,
      crosswalks: crosswalkCount,
      cornices: b.parts.filter(part => part.kind === "cornice").length,
    }),
    mapFromSameGeometry: true,
  });
}
