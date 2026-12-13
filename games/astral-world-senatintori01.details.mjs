// games/astral-world-senatintori01.details.mjs
// ASTRAL-WORLD-SENATINTORI01 — käsin kirjoitettu metatieto: tekstuurit,
// valot, Sederholmin talo omana kokonaisuutenaan ja LOD-latausohje.
// EI generoitu datatiedosto: tätä tiedostoa muokataan käsin, ja sen
// sisältö on tarkistettu Space-mallista (v6), kenttätiedoista ja
// presetistä (commit 83fd2d06). Puhdas data: ei DOM/WebGL-riippuvuutta.
// Geometriaan tämä ei koske — kaikki geometria on datatiedostossa.
//
// Tekstuurit: Astralissa ei ole vakiintunutta maastotekstuuriformaattia
// (AstralSkin on lohikäärmehahmon ihon järjestelmä; DragonSurfaceMaterials
// on Babylon-DynamicTexture-kaava vain lohikäärmeen suomuille).
// Siksi tekstuurit on kirjattu erilliseen dokumenttiin
// astral-world-senatintori01.textures.md geometrisena kuvauksena, eikä
// tähän ole keksitty formaattia. Alla oleva TEXTURES on vain
// koneellisesti tarkistettava luettelo siitä dokumentista.
// Valot: kuuluvat renderöijälle, eivät maastokirjastoon. LIGHTS on
// renderöijälle tarkoitettu määritys (paikat, värit, voimakkuudet),
// ei geometriaa. Todelliset valot Chasessa: SenaatintoriGraphicsScene
// (hemi 1,50, aurinko 1,35) + SenaatintoriGroundLight (emissiivinen
// pohja 0,30 maaluokalle).

export const SENATINTORI_TEXTURES = Object.freeze([
  Object.freeze({
    id: 'cathedral-granite', pattern: 'granite',
    targets: Object.freeze({ ids: Object.freeze([
      'cathedral:podium',
      'cathedral:terrace',
      'cathedral:terrace-wall-left',
      'cathedral:terrace-wall-right',
      'cathedral:terrace-wall-back',
      'cathedral:terrace-wall-west',
      'cathedral:terrace-wall-east',
      'cathedral:body',
      'cathedral:plinth',
      'cathedral:frieze',
      'cathedral:rear',
      'cathedral:portico-platform',
      'cathedral:portico-entablature',
      'cathedral:side-portico-west',
      'cathedral:side-portico-east',
      'cathedral:column:0',
      'cathedral:column:1',
      'cathedral:column:2',
      'cathedral:column:3',
      'cathedral:column:4',
      'cathedral:column:5',
      'cathedral:side-column-west:0',
      'cathedral:side-column-west:1',
      'cathedral:side-column-west:2',
      'cathedral:side-column-west:3',
      'cathedral:side-column-east:0',
      'cathedral:side-column-east:1',
      'cathedral:side-column-east:2',
      'cathedral:side-column-east:3',
      'cathedral:pediment',
      'cathedral:side-pediment-west',
      'cathedral:side-pediment-east',
      'cathedral:tower:0:body',
      'cathedral:tower:1:body',
      'cathedral:tower:2:body',
      'cathedral:tower:3:body',
      'cathedral:tower:0:drum',
      'cathedral:tower:1:drum',
      'cathedral:tower:2:drum',
      'cathedral:tower:3:drum',
      'cathedral:tower:0:lantern',
      'cathedral:tower:1:lantern',
      'cathedral:tower:2:lantern',
      'cathedral:tower:3:lantern',
      'cathedral:drum-base',
      'cathedral:drum',
      'cathedral:drum-column:0',
      'cathedral:drum-column:1',
      'cathedral:drum-column:2',
      'cathedral:drum-column:3',
      'cathedral:drum-column:4',
      'cathedral:drum-column:5',
      'cathedral:drum-column:6',
      'cathedral:drum-column:7',
      'cathedral:drum-column:8',
      'cathedral:drum-column:9',
      'cathedral:drum-column:10',
      'cathedral:drum-column:11',
      'cathedral:lantern',
      'cathedral:apostle:0',
      'cathedral:apostle:1',
      'cathedral:apostle:2',
      'cathedral:apostle:3',
      'cathedral:apostle:4',
      'cathedral:apostle:5',
      'cathedral:apostle:6',
      'cathedral:apostle:7',
      'cathedral:apostle:8',
      'cathedral:apostle:9',
      'cathedral:apostle:10',
      'cathedral:apostle:11',
      'cathedral:step:0',
      'cathedral:step:1',
      'cathedral:step:2',
      'cathedral:step:3',
      'cathedral:step:4',
      'cathedral:step:5',
      'cathedral:step:6',
      'cathedral:step:7',
      'cathedral:step:8',
      'cathedral:step-upper:0',
      'cathedral:step-upper:1',
      'cathedral:cheek:west-low',
      'cathedral:cheek:west-high',
      'cathedral:cheek:east-low',
      'cathedral:cheek:east-high',
    ]) }),
    canvas: '256x256, vaalea hienorakeinen graniitti',
    colors: Object.freeze({ base: '#f1f0eb' }),
    note: 'Tuomiokirkon valkoinen graniittipinta. Seinät, pylväät, frontonit, rummut, portaat ja apostolit; ovet säilyvät erillisellä puutekstuurilla, katot kuparinvihreinä.',
  }),
  Object.freeze({
    id: 'facade-main', pattern: 'facade',
    targets: Object.freeze({ kinds: Object.freeze(['building', 'fill-block']) }),
    canvas: '1024x512 (piirretty 512x256 @ 0.5)',
    colors: Object.freeze({ frame: '#f4efe0', glassLit: ['#ffca7d', '#ffd9a0'], glassDark: '#39424c' }),
    note: 'Julkisivu: rappaus + ikkunaruudukko (cols x rows / rakennus, ks. textures.md) + kerroslistat + rustikoitu kaareva alakerta. Space-mallissa vain +z-sivulla; Astralissa laatikoilla on yksi väri.',
  }),
  Object.freeze({
    id: 'facade-gate', pattern: 'facade',
    targets: Object.freeze({ ids: Object.freeze(['city:gate:west:body', 'city:gate:east:body']) }),
    canvas: '1024x512 (piirretty 512x256 @ 0.5)',
    colors: Object.freeze({ wall: '#f2eee2', frame: '#f4efe0', glassLit: ['#ffca7d', '#ffd9a0'], glassDark: '#39424c' }),
    note: 'Porttirakennusten julkisivu: 3 x 2 ikkunaa, valaistujen osuus 0.35.',
  }),
  Object.freeze({
    id: 'cobble-ground', pattern: 'cobble',
    targets: Object.freeze({ ids: Object.freeze(['ground']) }),
    canvas: '256x256, 8x8 solua (32 px), joka toinen rivi puoli solua sivussa, pyöristetyt kivet (28x28, r 7)',
    colors: Object.freeze({ base: [128, 130, 132], joint: '#5f6265', repeat: 64 }),
    note: 'Mukulakivi, maapohja 330x290 m. Kiven kirkkaus heittelee +-13.',
  }),
  Object.freeze({
    id: 'cobble-apron', pattern: 'cobble',
    targets: Object.freeze({ ids: Object.freeze(['square:apron']) }),
    canvas: '256x256, 8x8 solua',
    colors: Object.freeze({ base: [150, 148, 142], joint: '#77746c', repeat: 22 }),
    note: 'Mukulakivi, vaalea tasanne portaiden edessä.',
  }),
  Object.freeze({
    id: 'cobble-landing', pattern: 'cobble',
    targets: Object.freeze({ ids: Object.freeze(['cathedral:landing']) }),
    canvas: '256x256, 8x8 solua',
    colors: Object.freeze({ base: [152, 148, 140], joint: '#7a766c', repeat: 18 }),
    note: 'Mukulakivi, porrastasanne.',
  }),
  Object.freeze({
    id: 'plaza-grid', pattern: 'grid-paving',
    targets: Object.freeze({ ids: Object.freeze(['square:slab']) }),
    canvas: '512x512, 2x2 solua (256 px), toisto 8x7',
    colors: Object.freeze({ cell: [143, 113, 96], joint: '#b3a28c', trim: '#a89c8c' }),
    note: 'Torin punertava ruudukkokiveys: solut +-8 kirkkausheitolla + pilkkuja, vaaleat saumat (11 px ulko + 3 px sisä), reunatrimmi.',
  }),
  Object.freeze({
    id: 'flag-finnish', pattern: 'flag',
    targets: Object.freeze({ ids: Object.freeze(['cathedral:flag:0:cloth', 'cathedral:flag:1:cloth']) }),
    canvas: '480x300',
    colors: Object.freeze({ field: '#ffffff', cross: '#002f6c' }),
    note: 'Suomen lippu: valkoinen kenttä, sininen risti (pystyraita x 130..210, vaakaraita y 110..190), kangas 2,4x1,5 m, aalto sin(t*PI*1,5)*0,12*t, rotY -0,15. Presetin kangas on litteä laatikko #e8eef4 ilman ristiä/aaltoa.',
  }),
  Object.freeze({
    id: 'sign-street', pattern: 'text-sign',
    targets: Object.freeze({ kinds: Object.freeze(['sign']) }),
    canvas: '640x128',
    colors: Object.freeze({ background: '#f4f1ea', border: '#3a3e42', text: '#23262c' }),
    note: 'Katukyltit (7 kpl, teksti molemmin puolin, 2,3x0,46 m, 54 px bold Segoe UI): Aleksanterinkatu, Unioninkatu, Pohjoisesplanadi, Snellmaninkatu, Mariankatu, Kirkkokatu, Hallituskatu. Presetissä levyt ovat yksivärisiä laatikoita.',
    texts: Object.freeze(['Aleksanterinkatu', 'Unioninkatu', 'Pohjoisesplanadi', 'Snellmaninkatu', 'Mariankatu', 'Kirkkokatu', 'Hallituskatu']),
  }),
  Object.freeze({
    id: 'sign-tram-stop', pattern: 'text-sign',
    targets: Object.freeze({ ids: Object.freeze(['street:tram-stop:sign']) }),
    canvas: '640x96',
    colors: Object.freeze({ background: '#1e6b4a', text: '#ffffff' }),
    note: 'Pysäkin nimikyltti "Senaatintori", 52 px bold, taso 3,4x0,51 m paikassa (20, 2,42, 33,6) katua vasten. Presetissä levy on yksivärinen #2e6b4f.',
    texts: Object.freeze(['Senaatintori']),
  }),
  Object.freeze({
    id: 'sign-bar', pattern: 'text-sign',
    targets: Object.freeze({ ids: Object.freeze([
      'square:bar-sign:0:panel', 'square:bar-sign:0:letters', 'square:bar-sign:0:frame',
      'square:bar-sign:1:panel', 'square:bar-sign:1:letters', 'square:bar-sign:1:frame',
    ]) }),
    canvas: '256x340',
    colors: Object.freeze({ background: '#f4f1ea', border: '#8a8578', text: '#5a564c', title: '#33302a' }),
    note: 'BAR-kyltti: A-kyltti geometriana (2 tasoa 0,95x1,3 m, Astral (2,5, 0,62, -30,5), rotY +0,5, kallistukset +-0,32) + "BAR"-teksti viivakirjaimina (B 6, A 3, R 5 vetoa) + kehys. Pienet rivit "HOT COCKTAIL" (30 px) ja "· glögi ·" (28 px) ovat yhä vain tekstuurimääritys (3 cm kapiteelikorkeus, ei tekstiprimitiiviä).',
    status: 'partial-geometry',
  }),
  Object.freeze({
    id: 'carousel-stripes', pattern: 'stripes',
    targets: Object.freeze({ ids: Object.freeze(['square:carousel:roof']) }),
    canvas: '256x64, 16 pystyraitaa (16 px)',
    colors: Object.freeze({ stripes: Object.freeze(['#e9e4d8', '#7d94a8']) }),
    note: 'Karusellin katon raidat: vuorotellen luonnonvalkoinen ja siniharmaa. Katto on kartio r 4,1, h 1,9.',
  }),
  Object.freeze({
    id: 'glow-sprite', pattern: 'glow',
    targets: Object.freeze({ kinds: Object.freeze(['light-sphere', 'tree-glow']) }),
    canvas: '64x64 säteittäisliukuväri (valkoinen -> #ffcd78 -> läpinäkyvä)',
    colors: Object.freeze({ core: '#fff0cd', mid: '#ffcd78' }),
    note: 'Hehkupisteiden sprite (renderöijä): valopallot, kuusen valot, tähden halo (2,6x2,6 m, opasiteetti 0,75). Ei geometriaa kirjastossa.',
  }),
  Object.freeze({
    id: 'sky-dome', pattern: 'sky-gradient',
    targets: Object.freeze({ kinds: Object.freeze([]) }),
    canvas: '32x512 pystyliukuväri + 90 pilviläiskää',
    colors: Object.freeze({ gradient: Object.freeze(['#98a2ab', '#b7bfc6', '#c9cdd0', '#d8d2c4', '#c4beb0']) }),
    note: 'Taivaskupoli (renderöijä, pallo r 420 m, BackSide). Ei kuulu maastokirjastoon.',
  }),
]);

export const SENATINTORI_LIGHTS = Object.freeze({
  // Valot kuuluvat renderöijälle. Päivävariantin todelliset valot
  // Chasessa: SenaatintoriGraphicsScene (hemi 1,50, aurinko 1,35,
  // sumu 200..480 m). Space-mallin arvot ovat hämärän (dusk) arvoja
  // ja on merkitty lähteeksi; Chase-päivän arvot ovat voimassa.
  scene: Object.freeze({
    hemisphere: Object.freeze({ sky: '#d6dde4', ground: '#5c5a52', intensitySpace: 1.05, intensityDay: 1.5 }),
    sun: Object.freeze({
      color: '#e8e2d4', intensitySpace: 1.15, intensityDay: 1.35,
      position: Object.freeze([-60, 70, -40]),
      directionDay: Object.freeze([0.6, -0.7, 0.4]),
      shadow: Object.freeze({ mapSize: 1536, left: -125, right: 125, top: 125, bottom: -125, far: 340, bias: -0.0006 }),
    }),
    fog: Object.freeze({ start: 200, end: 480, color: '#b4bcc3' }),
    skyDome: 'ks. textures: sky-dome (renderöijä)',
  }),
  // Space-mallin 3 pistemäistä valoa (Astral-koordinaatit, z = -Space z).
  // Three.js-fotometria: intensity on kandela-tyyppinen arvo, decay 2.
  // Renderöijä päättää, toteuttaako nämä oikeina valoina vai hehkuna;
  // päivällä ne ovat lähinnä lämpimän sävyn ankkureita.
  pointLights: Object.freeze([
    Object.freeze({ id: 'tree-glow', label: 'Kuusen valo', position: Object.freeze([-17, 10, -3]), color: '#ffc37a', intensity: 900, distance: 55, decay: 2 }),
    Object.freeze({ id: 'market-glow', label: 'Torin valo', position: Object.freeze([26, 7, -14]), color: '#ffbe6e', intensity: 700, distance: 60, decay: 2 }),
    Object.freeze({ id: 'church-glow', label: 'Kirkon valo', position: Object.freeze([-16, 15, -42]), color: '#ffd2a0', intensity: 650, distance: 78, decay: 2 }),
  ]),
  // Emissiiviset lajit (Space-mallin emissive-arvot; presetissä osilla
  // on emissive-lippu, mutta datatiedostossa lippua ei ole — siksi
  // tämä taulukko on täällä, ei geometriassa).
  emissive: Object.freeze([
    Object.freeze({ kind: 'light-sphere', color: '#ffe2b0', emissive: '#ffb84d', intensity: 1.8, count: 46, note: 'Katulyhdyt (24) + terassilamput (2) + kuusen valot (20).' }),
    Object.freeze({ kind: 'tree-glow', color: '#ffd98a', emissive: '#ffb84d', intensity: 1.6, count: 1, note: 'Kuusen tähti + halo-sprite (ks. textures: glow-sprite).' }),
    Object.freeze({ kind: 'light-string', color: '#ffd9a0', emissive: '#ffd9a0', intensity: 0.95, count: 18, note: 'Valonauhat: 163 lamppua, additive-glow-pisteet koko 0,36. Johdot ovat geometriaa (light-string-osat).' }),
    Object.freeze({ kind: 'window', color: '#d9c99c', emissive: '#ffca7d', intensity: 0.42, count: 8, note: 'Tuomiokirkon ikkunat (presetissä kaikki 8 emissiivisiä; Space-mallissa valaistujen osuus litRatio).' }),
    Object.freeze({ kind: 'stall-counter', color: '#d8b15c', emissive: '#ffa64d', intensity: 1.15, count: 50, note: 'Kojujen tiskit: Space-mallissa erillinen hehkuva tarjoiluaukko (2,3x1,05 m); presetissä tiski on yksi osa, hehku koskee sitä.' }),
    Object.freeze({ kind: 'crystal', color: '#35c8ff', emissive: '#35c8ff', intensity: 1, count: 3, note: 'Kristallit (sininen/kultainen/violetti); väri on kristallin oma väri.' }),
  ]),
  // Hehkupisteet (glow points): paikat Astral-koordinaateissa.
  // Nämä OVAT geometriassa (light-sphere- / light-string-osat),
  // mutta tässä ne on listattu valomäärityksenä renderöijää varten.
  glowPoints: Object.freeze({
    lampGlobes: Object.freeze([[-30.5,11.1,-56.4],[-1.5,11.1,-56.4],[-36,4.5,-31.5],[-36,4.5,33.5],[-24,4.5,-31.5],[-24,4.5,33.5],[-12,4.5,-31.5],[-12,4.5,33.5],[0,4.5,-31.5],[0,4.5,33.5],[12,4.5,-31.5],[12,4.5,33.5],[24,4.5,-31.5],[24,4.5,33.5],[36,4.5,-31.5],[36,4.5,33.5],[-40,4.5,-28],[40,4.5,-28],[-40,4.5,-14],[40,4.5,-14],[-40,4.5,0],[40,4.5,0],[-40,4.5,14],[40,4.5,14],[-40,4.5,28],[40,4.5,28]]),
    treeLights: Object.freeze([[-14.4,3.2,-3],[-14.93,4.45,-2.33],[-15.58,5.7,-1.97],[-16.21,6.95,-1.92],[-16.72,8.2,-2.13],[-17,3.2,-0.4],[-17.67,4.45,-0.93],[-18.03,5.7,-1.58],[-18.08,6.95,-2.21],[-17.87,8.2,-2.72],[-19.6,3.2,-3],[-19.07,4.45,-3.67],[-18.42,5.7,-4.03],[-17.79,6.95,-4.08],[-17.28,8.2,-3.87],[-17,3.2,-5.6],[-16.33,4.45,-5.07],[-15.97,5.7,-4.42],[-15.92,6.95,-3.79],[-16.13,8.2,-3.28]]),
    stringBulbs: Object.freeze([{"id":"market:light-string:0","bulbs":[[12.13,4.95,-12.2],[13.25,4.68,-12.2],[14.38,4.49,-12.2],[15.5,4.43,-12.2],[16.63,4.49,-12.2],[17.75,4.68,-12.2],[18.88,4.95,-12.2]]},{"id":"market:light-string:1","bulbs":[[21.13,4.95,-12.2],[22.25,4.68,-12.2],[23.38,4.49,-12.2],[24.5,4.43,-12.2],[25.63,4.49,-12.2],[26.75,4.68,-12.2],[27.88,4.95,-12.2]]},{"id":"market:light-string:2","bulbs":[[30.13,4.95,-12.2],[31.25,4.68,-12.2],[32.38,4.49,-12.2],[33.5,4.43,-12.2],[34.63,4.49,-12.2],[35.75,4.68,-12.2],[36.88,4.95,-12.2]]},{"id":"market:light-string:3","bulbs":[[39.14,4.91,-12.2],[40.29,4.62,-12.2],[41.43,4.45,-12.2],[42.57,4.45,-12.2],[43.71,4.62,-12.2],[44.86,4.91,-12.2]]},{"id":"market:light-string:4","bulbs":[[16.1,4.83,-5.5],[17.2,4.61,-5.5],[18.3,4.43,-5.5],[19.4,4.32,-5.5],[20.5,4.28,-5.5],[21.6,4.32,-5.5],[22.7,4.43,-5.5],[23.8,4.61,-5.5],[24.9,4.83,-5.5]]},{"id":"market:light-string:5","bulbs":[[11.57,4.95,-11.24],[12.14,4.68,-10.29],[12.71,4.51,-9.33],[13.29,4.48,-8.37],[13.86,4.59,-7.41],[14.43,4.8,-6.46]]},{"id":"market:light-string:6","bulbs":[[27.1,4.83,-5.5],[28.2,4.61,-5.5],[29.3,4.43,-5.5],[30.4,4.32,-5.5],[31.5,4.28,-5.5],[32.6,4.32,-5.5],[33.7,4.43,-5.5],[34.8,4.61,-5.5],[35.9,4.83,-5.5]]},{"id":"market:light-string:7","bulbs":[[20.75,4.99,-11.36],[21.5,4.74,-10.52],[22.25,4.56,-9.69],[23,4.48,-8.85],[23.75,4.51,-8.01],[24.5,4.64,-7.17],[25.25,4.84,-6.34]]},{"id":"market:light-string:8","bulbs":[[38.13,4.77,-5.5],[39.25,4.51,-5.5],[40.38,4.34,-5.5],[41.5,4.28,-5.5],[42.63,4.34,-5.5],[43.75,4.51,-5.5],[44.88,4.77,-5.5]]},{"id":"market:light-string:9","bulbs":[[29.89,5.02,-11.46],[30.78,4.79,-10.71],[31.67,4.61,-9.97],[32.56,4.5,-9.22],[33.44,4.48,-8.48],[34.33,4.54,-7.73],[35.22,4.67,-6.99],[36.11,4.86,-6.24]]},{"id":"market:light-string:10","bulbs":[[-40.89,4.81,10],[-39.78,4.57,10],[-38.67,4.39,10],[-37.56,4.29,10],[-36.44,4.29,10],[-35.33,4.39,10],[-34.22,4.57,10],[-33.11,4.81,10]]},{"id":"market:light-string:11","bulbs":[[-30.89,4.81,10],[-29.78,4.57,10],[-28.67,4.39,10],[-27.56,4.29,10],[-26.44,4.29,10],[-25.33,4.39,10],[-24.22,4.57,10],[-23.11,4.81,10]]},{"id":"market:light-string:12","bulbs":[[-20.87,4.77,9.75],[-19.75,4.51,9.5],[-18.62,4.34,9.25],[-17.5,4.28,9],[-16.37,4.34,8.75],[-15.25,4.51,8.5],[-14.12,4.77,8.25]]},{"id":"market:light-string:13","bulbs":[[-14.41,7.96,-0.44],[-14.31,7.55,0.13],[-14.22,7.15,0.69],[-14.12,6.78,1.25],[-14.03,6.43,1.81],[-13.94,6.13,2.38],[-13.84,5.86,2.94],[-13.75,5.63,3.5],[-13.66,5.44,4.06],[-13.56,5.3,4.63],[-13.47,5.2,5.19],[-13.37,5.13,5.75],[-13.28,5.09,6.31],[-13.19,5.07,6.88],[-13.09,5.07,7.44]]},{"id":"square:cafe:light-string:0","bulbs":[[12.04,2.05,-32.6],[12.57,1.88,-32.6],[13.11,1.73,-32.6],[13.64,1.6,-32.6],[14.18,1.51,-32.6],[14.71,1.45,-32.6],[15.25,1.43,-32.6],[15.79,1.45,-32.6],[16.32,1.51,-32.6],[16.86,1.6,-32.6],[17.39,1.73,-32.6],[17.93,1.88,-32.6],[18.46,2.05,-32.6]]},{"id":"square:cafe:light-string:1","bulbs":[[19.54,2.05,-32.6],[20.07,1.88,-32.6],[20.61,1.73,-32.6],[21.14,1.6,-32.6],[21.68,1.51,-32.6],[22.21,1.45,-32.6],[22.75,1.43,-32.6],[23.29,1.45,-32.6],[23.82,1.51,-32.6],[24.36,1.6,-32.6],[24.89,1.73,-32.6],[25.43,1.88,-32.6],[25.96,2.05,-32.6]]},{"id":"square:cafe:light-string:2","bulbs":[[27.04,2.05,-32.6],[27.57,1.88,-32.6],[28.11,1.73,-32.6],[28.64,1.6,-32.6],[29.18,1.51,-32.6],[29.71,1.45,-32.6],[30.25,1.43,-32.6],[30.79,1.45,-32.6],[31.32,1.51,-32.6],[31.86,1.6,-32.6],[32.39,1.73,-32.6],[32.93,1.88,-32.6],[33.46,2.05,-32.6]]},{"id":"square:cafe:light-string:3","bulbs":[[34.54,2.05,-32.6],[35.07,1.88,-32.6],[35.61,1.73,-32.6],[36.14,1.6,-32.6],[36.68,1.51,-32.6],[37.21,1.45,-32.6],[37.75,1.43,-32.6],[38.29,1.45,-32.6],[38.82,1.51,-32.6],[39.36,1.6,-32.6],[39.89,1.73,-32.6],[40.43,1.88,-32.6],[40.96,2.05,-32.6]]}]),
    carouselRim: Object.freeze({
      center: Object.freeze([15, 11]),
      rings: Object.freeze([
        Object.freeze({ radius: 3.6, y: 3.15, count: 36 }),
        Object.freeze({ radius: 4.05, y: 3.55, count: 36 }),
      ]),
      color: '#ffe2b0', size: 0.32, opacity: 0.95,
      note: 'Karusellin reunan valopisteet: 2 rengasta x 36 pistettä, kulmat tasavälein (Space: j/36*2PI).',
    }),
  }),
  // Maan emissiivinen pohja Chasessa (SenaatintoriGroundLight.mjs).
  groundBrightening: Object.freeze({ factor: 0.3, parts: Object.freeze(['ground', 'square:slab', 'square:apron', 'square:park:lawn', 'square:park:path-*', '*:walk*']), note: 'Asfaltti EI ole mukana (jää tarkoituksella tummaksi).' }),
});

// Sederholmin talo omana siirrettävänä kokonaisuutenaan.
// Geometria on presetissä city:east:north (runko + räystäs +
// mansardikatto + 6 kattolyhtyä + 2 piippua, 17 osaa);
// tämä ryhmä listaa sen osat, jotta adapteri voi siirtää/piilottaa
// talon yhtenä yksikkönä. Paikka ja mitat on varmistettu Space-mallista
// (v6, oma building()-kutsu) ja netistä (ks. .md-dokumentti).
export const SENATINTORI_GROUPS = Object.freeze([
  Object.freeze({
    id: 'city:east:north',
    label: 'Sederholmin talo',
    address: 'Aleksanterinkatu 16, 00170 Helsinki',
    corner: 'Aleksanterinkadun ja Katariinankadun kulma, torin kaakkoiskulma',
    built: 1757, builder: 'Johan Sederholm', architect: 'Samuel Berner (todennäköisesti)',
    storeys: 2, areaM2: 478, note: 'Helsingin kantakaupungin vanhin kivitalo; iso ullakko + kellariholvi. Nykyään Helsingin kaupunginmuseon Lasten kaupunki.',
    partIds: Object.freeze(['city:east:north:body', 'city:east:north:cornice', 'city:east:north:roof',
      'city:east:north:dormer:0:body', 'city:east:north:dormer:0:roof',
      'city:east:north:dormer:1:body', 'city:east:north:dormer:1:roof',
      'city:east:north:dormer:2:body', 'city:east:north:dormer:2:roof',
      'city:east:north:dormer:3:body', 'city:east:north:dormer:3:roof',
      'city:east:north:dormer:4:body', 'city:east:north:dormer:4:roof',
      'city:east:north:dormer:5:body', 'city:east:north:dormer:5:roof',
      'city:east:north:chimney:0', 'city:east:north:chimney:1']),
    chunk: 'ita',
    deviations: Object.freeze([
      'Mansardikatto on uusi primitiivi: alalape 1,9 m / 1,2 m, ylälappe 1,1 m / 2,6 m, tasainen laki 15,1x6,1 m; kokonaiskorkeus 14,45 m (Space-harjakatto 14,25 m). Mittasuhteet ovat likiarvoja — todellisesta katosta ei ole mittoja lähteissä.',
      'Kattolyhtyjä on 3 + 3 (likiarvo); todellinen määrä on varmistamatta.',
      'Julkisivuväri #8fa3b0 on valittu siniharmaa sävy, ei mitattu valokuvasta; Space-mallin seinäväri oli vaaleankeltainen #e8d9ae.',
      'Jalanjälki 22x13 m = 286 m² (Space); 478 m² kahdessa kerroksessa on n. 239 m²/kerros — ero selittyy paksuilla kiviseinillä ja mittaustavalla, mittoja ei muutettu.',
    ]),
  }),
]);

// LOD / lohkojen dynaaminen lataus: moduuli EI toteuta latauslogiikkaa.
// Tämä on adapterin ohje. Toteutus on jo Chasessa:
// SenaatintoriChunks.mjs (selectChunkVisibility / visiblePartIds /
// applyChunkVisibility), etäisyys kamerasta lohkon rajauslaatikon
// lähimpään pisteeseen.
export const SENATINTORI_CHUNK_LOADING = Object.freeze({
  implementation: 'astral-graphics/SenaatintoriChunks.mjs (adapteri, ei kirjasto)',
  nearDistance: 120,
  farDistance: 220,
  alwaysChunk: 'always',
  detailKinds: Object.freeze(['window', 'light-sphere', 'tree-glow', 'apostle', 'sign', 'bar-sign', 'flag', 'clock', 'cross', 'person', 'light-string', 'garland', 'chair']),
  rules: Object.freeze([
    'Etäisyys <= 120 m: full (kaikki osat). 120..220 m: reduced (yksityiskohdat piilossa). Yli 220 m: hidden (koko lohko piilossa).',
    'always-lohko (maasto, maapohja, kristallit) on aina full, ei koskaan piilossa.',
    'Yksityiskohdat (detailKinds) piilotetaan reduced-tilassa; muu geometria säilyy.',
    'Lohkojen rajat ovat presetistä (CHUNKS) ja palautuvat chunks()-kutsusta; ne sisältävät kaikkien osien todelliset rajaukset.',
    'Pohjoislohko (pohjoinen) ja etelälohko (etela) ovat suurimmat; kamera ei saa piilottaa lohkoa, jonka sisällä se on (etäisyys 0).',
  ]),
});
