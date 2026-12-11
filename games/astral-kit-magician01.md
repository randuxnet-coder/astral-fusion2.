# Kitin taikuri-avatar Astralin omilla työkaluilla

Haara: `feature/astral-avatar-kit01` (ei mergeä, ei tuotantoa, ei INBOXia).
Testit: `node --test games/astral-kit-magician01.test.mjs` — **10/10 PASS**.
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
| `games/astral-kit-magician01.test.mjs` | 10 testiä (node --test) |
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

## Miten taikuri rakennettiin v2 (50 osaa, 871 pistettä)

**v2 (2026-12-11):** Mika pyysi ihmismäisempää taikuria ("toi taikuri
pitäis saada hieman enemmän ihmisen kaltaiseksi"). D08a-toisto säilyy
tarkasti (se on kirjaston tallenne), mutta Kitin hahmo on rakennettu
uusiksi ihmis-mittasuhteilla — samoilla Astralin konstruktoreilla:

- **Pää ~1/7 hahmon korkeudesta** (0,31 / 2,10), **näkyvä kaula** ja
  **hartiat** (viisto kartio rinnasta kaulaan — v1:n litteä ellipsoidi
  näytti tarjottimelta), **kavennettu vyötärö** (kultainen vyö, 0,15)
  ja **levenevä kaapuhame** (kartio vyötäröltä helmaan).
- **Käsivarret kahtena osana** (olkavarsi + kyynärvarsi, kyynärpää
  koukussa, putken säde 0,05 — ei tikkuja), **kämmenet D16V:n
  viisormisilla hanskoilla**; **jalat kahtena osana** (reisi + sääri),
  kengät kurkistavat helman alta.
- **Kasvot:** silmät pienempien lasien takana (renkaat 0,034, sangoilla
  korviin asti), nenä sillalla, viikset, **kärkimäinen leukaparta**
  (harmaa kartio suun alapuolella — v1:n litteä ellipsoidi näytti
  hampailta), korvat ja harmaat sivuhiukset.
- **Hattu: kunnon velhonhattu** — leveä litteä lieri (kiekko, säde 0,26)
  + korkea, hieman kallellaan oleva kultainen kartio (2,10 asti) +
  tumma nauha. v1:n pinotut renkaat näyttivät mehiläispesältä/pagodilta.
- **Sauva kulkee oikean kämmenen läpi** (kultapallo päässä); vasen käsi
  koukussa pöytää kohti. **Pöytä + rekvisiitta** ennallaan v1:stä.
- **Nukke-kytkentä:** kaikki 11 k04o-niveltä katettu nyt (pelvis =
  kaapuhame — v1:ssä se puuttui). Rekvisiitta on `prop`.
  `defaultPose()` antaa neutraalin asennon kaikille 11 nivelelle.
- Kaikki osat ovat Astral XYZ -geometriaa + AstralSkin-yhteensopivia
  (ellipsoidit ≤36 pistettä, viivat putkina, kiinteät osat eksplisiittisin
  `skin.faces`-kolmioin). Ei ulkoista mallia, ei generoitua kuvaa.

v1 (43 osaa, 599 pistettä) oli D08a-pohja + Kitin tunnusmerkit sellaisenaan;
sen ongelmat: iso muna-pää ilman kaulaa/hartioita, munamainen vartalo,
tikkukädet pallokämmenillä, hammasriviltä näyttävä parta, isot lasirenkaat,
mehiläispesä-hattu.

## Renderöinti (miten PNG syntyi)

Liitutaulussa ei ole headless-kuvavientiä (katso taulukko yllä), joten
`render-magician-png.mjs` toistaa laudan renderöinnin staattisesti nodessa:
ellipsoidit D16V:n `ellipsoid()`-matematiikalla (UV-pallo 12×8, kultaiset
raidat kaavussa, kasvot: silmät/kulmat/suu, viisormiset hanskat),
viivat AstralSkinin putkina (kuusikulmainen putki; säde seuraa viivan
leveyttä — D08a-viivat 0,012, v2:n käsivarret/jalat 0,05),
kiinteät osat eksplisiittisinä kolmioina, tasainen varjostus kiinteällä
valolla [.38,.77,.5] (kerroin .55+.45*|n·l|, kuten `AstralSkin.polygons()`),
ortografinen kamera 3/4-näkymästä, painter's-algoritmi, oma PNG-kooderi
(`node:zlib`, värittyyppi 6 RGBA, läpinäkyvä tausta).
Tulos v2: 4 187 kolmiota, 146 499 läpinäkymätöntä pikseliä (14,3 %
kehyksestä), taikuri hyvin rajattuna neliössä. **Tämä on staattinen
renderöinti Astralilla rakennetusta geometriasta — ei generoitu kuva,
eikä laudan live-WebGL-renderöinti.** Live-renderöinti tarvitsee yhä
selaimen (lauta + `magicCreate` + `polygons`).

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
3. Facebook-profiilikuvan vaihto: Mika vaihtoi kuvan 2026-12-11 ~07:31 EET
   pilviselaimessa tallennetulla kirjautumisella — mutta kuva on toistaiseksi
   generoitu Kit-avatarikuva (avatar-1796954288085524649-0.webp), ei tämä
   Astralilla rakennettu versio. Tämä v2-renderöinti on ehdokas vaihtaa
   tilalle, kun Mika niin päättää (parentin asia).

## Auki

- Live-renderöinti selaimessa (lauta + `magicCreate` + `polygons`) —
  ei testattu tässä tehtävässä (node-testi + staattinen renderöinti vain).
- Animaatio (D16V-klipit: wave/point/talk/bow/juggle/idle) — moduuli
  antaa geometrian ja `defaultPose()`n; klippien kytkentä laudalla
  tekemättä.
- Horizon-avatarin muokkaus Meta editorissa — Mikan / parentin asia.
- Facebook-profiilikuva on vaihdettu generoituun avatarikuvaan (07:31 EET);
  tämän v2-renderöinnin vaihtaminen tilalle on Mikan päätös (parentin asia).
