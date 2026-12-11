# Kitin taikuri-avatar Astralin omilla työkaluilla

Haara: `feature/astral-avatar-kit01` (ei mergeä, ei tuotantoa, ei INBOXia).
Testit: `node --test games/astral-kit-magician01.test.mjs` — **8/8 PASS**.
Renderöinti: `node experiments/astral-avatar-kit01/render-magician-png.mjs 1024`
tuottaa neliömäisen PNG:n (1024×1024, läpinäkyvä tausta).

## Miksi tämä on Astralin oma avatar, ei generoitu kuva

Taikuri on jo Astralissa. `board-source/board/liitutaulu/attachment-d08a.js`
rakentaa sen (`magician()`: 15 osaa, `hat()`: 9 osaa) Liitutaulun omista
XYZ-konstruktoreista (`oval`, `line`, `ring`), ja
`board-source/board/liitutaulu/d16v-magician.js` (`window.AstralMagicianD16V`)
animoi sitä (`pose`: wave/point/talk/bow/juggle/idle) ja renderöi
(`polygons()`: 36 pisteen ellipsoidi-triangulaatio, kasvot, viisormiset
hanskat). Tämä moduuli ei keksi uutta hahmoa: se toistaa D08a-taikurin
tarkasti puhtaassa, testattavassa muodossa ja lisää Kitin tunnusmerkit.

## Tiedostot

| Tiedosto | Sisältö |
|---|---|
| `games/astral-kit-magician01.mjs` | Taikuri-moduli (pure data layer, ei selainta) |
| `games/astral-kit-magician01.test.mjs` | 8 testiä (node --test) |
| `games/astral-kit-magician01.md` | Tämä dokumentti |
| `experiments/astral-avatar-kit01/render-magician-png.mjs` | Staattinen renderöinti PNG:ksi (node, stdlib vain) |
| `experiments/astral-avatar-kit01/kit-magician-profile.png` | Renderöity profiilikuva (1024×1024, generoitu, ei versioitu) |

## Astralin avatar-työkalut — mitä löytyi (main HEAD 8f8fd4bac45a)

| Työkalu | Mitä se osaa | Rajoitus |
|---|---|---|
| `attachment-d08a.js` (`magician`, `hat`) | Valmis taikuri: 15 osaa (vartalo, pää, nenä, kaulus, kädet, jalat, kengät, sauva) + 9-osainen hattu; `window.AstralAttachmentD08a` | Ei partaa, ei laseja, musta hattu (ei kultainen), ei pöytää/rekvisiittaa |
| `d16v-magician.js` (`AstralMagicianD16V`) | Animaatio (`pose`, klipit), `polygons()`-renderöinti, `prop` (hattu päähän, kani hatusta), `show` (32 s hattutemppu), paletit royal/noir/festival; taikuri ratsastaa lohikäärmettä (`dragon-rider-d10.js`) | Selaimessa ajettava; ei headless-renderöintiä |
| `k04o-puppet.js` (K04U, nukke) | Humanoidi-nukke: 11 niveltä (torso, pelvis, head, lua, lfa, rua, rfa, lth, lca, rth, rca), pose-tila, gyro, `exportXYZ()` → {version, strokes, pose} | Ei valmista taikuri-nukkea; nivelten kytkentä käsin |
| `k04t-image.js` / `k04m-image.js` | Kuvan liittäminen nuken osiin (≤4 kerrosta, localStorage) / kuvan draped turkille (24×14 ruudukko, JPEG) | Tekstuurit, ei mallin tuontia |
| `AstralSkin` (`xyz-skin.js`) | `fit(part, kind)` → faces (≤512 pistettä) tai tube (≤3200); `polygons(part)` → varjostetut kolmiot, kiinteä valo [.38,.77,.5] | Ei PBR:ää, ei UV:tä, ei tekstuureita |
| `b13c5` (`02cz-3d.js:373`) | Primitivit: line, arc, circle, ellipse, rectangle, plane, triangle, pentagon, hexagon, cube, sphere, cylinder, cone, pyramid | Pisteitä ≤200, koko ≤200 |
| `dragon-d01.js` | Malli-pattern: osat B13C5.compute + AstralSkin.fit, `sourceId`, `libraryModel` | — |
| Kuvavienti | **Ei ole.** `02cz-3d.js`:ssa 0 `toDataURL`:ää kohtaukselle; `k04v-print.js` on 3D-tulostusta (UltiMaker S5), ei kuvavientiä; `astral-96-ref.js`:ssä kertaluonteinen "Tallenna RAW-kuva" -PNG-linkki, ei yleistä vientiä | Renderöinti PNG:ksi vaatii selaimen WebGL:n — tai tämän erillisen node-renderöijän |
| GLB/gltf-vienti | **Ei ole.** 0 osumaa liitutaulu-kansiossa | Ei Horizon-yhteensopivaa ulostuloa |
| 3MF | Vain tuonti (≤45 000 kolmiota yhteensä, ≤40 osaa), ei vientiä | — |

## Miten taikuri rakennettiin (43 osaa, 599 pistettä)

- **D08a-pohja (15 osaa, täsmälleen):** vartalo, pää, nenä, kaulus, olkavarret,
  kyynärvarret, kämmenet, jalat, kengät, sauva — samat keskipisteet, säteet ja
  värit kuin `attachment-d08a.js`:ssä. Royal-paletti (kaapu #59378b,
  kulta #e4bc67) `d16v-magician.js`:stä.
- **Kitin tunnusmerkit (28 osaa):** harmaa parta (litteä ellipsoidi leuan
  alla), tummat silmälasit (2 rengasta + silta, silmien kohdalla),
  **kultainen hattu** (10 osaa: lieri, kruunun kehät, nauha, kyljet +
  kiinteä kultainen kruunu — D08a-hattu on pelkät renkaat/viivat, joten
  kultainen versio tarvitsi kiinteän kruunun näyttääkseen hatulta, ei
  häkiltä). Hattu kiinnitetään pään liitokseen samalla säännöllä kuin
  laudalla: hatun keskipiste → pään keskipiste + [0,.35,0]
  (`animator-d05a.js:969` `hatHead`); lieri laskeutuu pään päälle (y 1.71).
- **Pöytä + rekvisiitta:** pöytä (laatikko + 4 jalkaa), kultainen malja
  (+ jalka), sauva pöydällä (kultakärki), hopeinen miekka (kultakahva),
  kultainen pentakkelikiekko (tasainen kiekko pöydällä),
  **hehkuva violetti tähti** pöydän yllä (5-kärkinen tähti, #b45cff).
- **Nukke-kytkentä:** jokainen kehon osa on mapattu k04o-nivelen
  (`torso`, `head`, `lua`, `lfa`, `rua`, `rfa`, `lth`, `lca`, `rth`, `rca`);
  10/11 nivelestä katettu — `pelvis` puuttuu, koska kaapu peittää sen
  (D08a-taikurissa ei ole lantio-osaa). Rekvisiitta on `prop`.
  `defaultPose()` antaa neutraalin asennon kaikille 11 nivelelle.
- Kaikki osat ovat Astral XYZ -geometriaa + AstralSkin-yhteensopivia
  (ellipsoidit ≤36 pistettä, viivat putkina, kiinteät osat eksplisiittisin
  `skin.faces`-kolmioin). Ei ulkoista mallia, ei generoitua kuvaa.

## Renderöinti (miten PNG syntyi)

Liitutaulussa ei ole headless-kuvavientiä (katso taulukko yllä), joten
`render-magician-png.mjs` toistaa laudan renderöinnin staattisesti nodessa:
ellipsoidit D16V:n `ellipsoid()`-matematiikalla (UV-pallo 12×8, kultaiset
raidat kaavussa, kasvot: silmät/kulmat/suu, viisormiset hanskat),
viivat AstralSkinin putkina (kuusikulmainen putki, säde .012),
kiinteät osat eksplisiittisinä kolmioina, tasainen varjostus kiinteällä
valolla [.38,.77,.5] (kerroin .55+.45*|n·l|, kuten `AstralSkin.polygons()`),
ortografinen kamera 3/4-näkymästä, painter's-algoritmi, oma PNG-kooderi
(`node:zlib`, värittyyppi 6 RGBA, läpinäkyvä tausta).
Tulos: 3 472 kolmiota, 185 954 läpinäkymätöntä pikseliä (17,7 % kehyksestä),
taikuri hyvin rajattuna neliössä. **Tämä on staattinen renderöinti
Astralilla rakennetusta geometriasta — ei generoitu kuva, eikä laudan
live-WebGL-renderöinti.** Live-renderöinti tarvitsee yhä selaimen
(lauta + `magicCreate` + `polygons`).

## Horizon — rehellinen rajaus

**Horizon-avatar on tehtävä Metan omassa avatar-editorissa.** Meta ei
hyväksy käyttäjän tuomaa mallia (GLB/FBX) eikä litteää kuvaa
henkilökohtaiseksi 3D-avatariksi: avatar rakennetaan editorin
Human-like/Creature-pohjamalleista liukusäätimillä ja asuilla;
käyttäjälataukset ovat Creator Program -rajoitettuja, eikä Astralilla ole
GLB-vientiä muutenkaan (katso taulukko). Meta Avatars SDK on kehittäjille
sovelluksia varten, ei henkilökohtaisen avatarin tuontiin. Meta Helpin
mukaan Horizon-profiilin (nimi, käyttäjänimi, avatar, bio, profiilikuva)
voi synkronoida Facebookin/Instagramin kanssa — **profiilikuva** voi tulla
Facebookista, mutta 3D-avatar pysyy editorin rakentamana.

**Lähin mahdollinen:**
1. Tämä Astralilla rakennettu taikuri renderöitynä kuvana →
   Facebook-profiilikuva (synkronoituu Horizon-profiilikuvaksi).
2. Horizon-avatarin muokkaus Metan editorissa taikurin näköiseksi
   (hattu, kaapu, parta), jos editori sen sallii.
3. Facebook-profiilikuvan vaihto selaimessa odottaa yhä Mikan
   kirjautumista (parentin asia, ei tämän haaran).

## Auki

- Live-renderöinti selaimessa (lauta + `magicCreate` + `polygons`) —
  ei testattu tässä tehtävässä (node-testi + staattinen renderöinti vain).
- Animaatio (D16V-klipit: wave/point/talk/bow/juggle/idle) — moduuli
  antaa geometrian ja `defaultPose()`n; klippien kytkentä laudalla
  tekemättä.
- Horizon-avatarin muokkaus Meta editorissa — Mikan / parentin asia.
- Facebook-profiilikuvan vaihto — odottaa Mikan kirjautumista selaimeen.
