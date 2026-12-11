# Mikan Meta-avatar Astralin omilla työkaluilla

Haara: `feature/astral-avatar-mika01` (ei mergeä, ei tuotantoa, ei INBOXia).
Testit: `node --test games/astral-mika-avatar01.test.mjs` — **13/13 PASS**.
Renderöinti: `node experiments/astral-avatar-mika01/render-mika-png.mjs 1024`
tuottaa neliömäisen PNG:n (1024×1024, läpinäkyvä tausta).

## Miksi tämä on Astralin oma avatar, ei generoitu kuva

Mika lähetti kuvakaappauksen omasta Meta-avataristaan ("Avataren
hallinnointi", 2026-12-11, `workspace/user/files/1000052712_3_kok5.jpg`)
ja pyysi 2026-12-11 ~07:41 EET: "Tee tosta minkä sulle annoin versio
sinne" — tee tästä hahmosta Astral-versio Facebookiin. Hahmo: 3D-piirros-
mies, vaalea/keskivaalea iho, tummat kiharat olkapäille ulottuvat hiukset,
vaalea lippis, tummat aurinkolasit, tummanvioletti hihaton paita, paljaat
olkavarret, pieni hymy.

Hahmo on rakennettu Liitutaulun omista XYZ-konstruktoreista (`oval`,
`line`, `ring`, `cone`, `disc`) ja k04o-nukkenivelistä (11 niveltä),
samoilla opeilla kuin Kitin taikuri v2 (`feature/astral-avatar-kit01`):
pää ~1/7 hahmon korkeudesta, näkyvä kaula, hartiat, käsivarret ja jalat
kahtena osana kyynär-/polvinivelineen, kämmenet D16V:n viisormisilla
hanskoilla. Ei ulkoista mallia, ei generoitua kuvaa.

## Tiedostot

| Tiedosto | Sisältö |
|---|---|
| `games/astral-mika-avatar01.mjs` | Mika-avatarin moduuli (pure data layer, ei selainta) |
| `games/astral-mika-avatar01.test.mjs` | 10 testiä (node --test) |
| `games/astral-mika-avatar01.md` | Tämä dokumentti |
| `experiments/astral-avatar-mika01/render-mika-png.mjs` | Staattinen renderöinti PNG:ksi (node, stdlib vain) |
| `experiments/astral-avatar-mika01/mika-avatar-profile.png` | Renderöity profiilikuva (1024×1024, generoitu, ei versioitu) |

## Astralin avatar-työkalut — mitä käytettiin (main HEAD 8f8fd4bac45a)

| Työkalu | Mitä se osaa | Rajoitus |
|---|---|---|
| `attachment-d08a.js` (`oval`, `line`, `ring`) | Liitutaulun omat XYZ-konstruktorit; taikuri `magician()` 15 osaa | Ei valmista Mika-hahmoa |
| `d16v-magician.js` (`AstralMagicianD16V`) | `ellipsoid()`-triangulaatio (36 pisteen ellipsoidi), kasvot (silmät/kulmat/suu), viisormiset hanskat, paletit | Selaimessa ajettava; ei headless-renderöintiä |
| `k04o-puppet.js` (K04U, nukke) | Humanoidi-nukke: 11 niveltä (torso, pelvis, head, lua, lfa, rua, rfa, lth, lca, rth, rca), pose-tila, `exportXYZ()` | Nivelten kytkentä käsin |
| `AstralSkin` (`xyz-skin.js`) | `fit(part, kind)` → faces (≤512 pistettä) tai tube (≤3200); `polygons(part)` → varjostetut kolmiot, kiinteä valo [.38,.77,.5] | Ei PBR:ää, ei UV:tä, ei tekstuureita |
| Kuvavienti | **Ei ole.** `02cz-3d.js`:ssa 0 `toDataURL`:ää kohtaukselle; `k04v-print.js` on 3D-tulostusta, ei kuvavientiä | Renderöinti PNG:ksi vaatii selaimen WebGL:n — tai tämän erillisen node-renderöijän |
| GLB/gltf-vienti | **Ei ole.** 0 osumaa liitutaulu-kansiossa | Ei Horizon-yhteensopivaa ulostuloa |

## Miten Mika rakennettiin (41 osaa, 928 pistettä)

- **Pää ~1/7 hahmon korkeudesta** (0,31 / 1,93), **näkyvä kaula** ja
  **hartiat** (viisto ihokartio rinnasta kaulaan), **kavennettu vartalo**
  (violetti hihaton paita 0,185 × 0,25).
- **Pää on LÄPIKUULTAVA** (alfa 0,5) — katso erillinen osio alla.
- **Lyhyet hiukset, ei rastoja:** v1:ssä oli 18 olkapäille ulottuvaa
  kihara-palloa sivuilla — Mika katsoi renderöintiä ja kysyi nauraen
  "Onko mulla rastat?". Ei ole. Nyt hiukset ovat LYHYET kuten Mikan
  oikeassa selfiessä (`workspace/user/files/1000051830_4_r88a.jpg`):
  päältä hieman pidemmät/pystyssä, sivuilta lyhyet, ohimot hieman
  vetäytyneet. 4 osaa: päälaen/takamassa, sivuhiukset korvien yllä,
  takahiukset niskaan asti (ei olkapäille). Otsa ja ohimot ovat paljasta
  ihoa (vetäytyvä hiusraja). Ei palloriviä sivuilla, ei pitkiä lettejä.
- **TUHTI parta (selfien mukainen):** Meta-avatar on sileäposkinen,
  joten parta ei ollut v1:ssä. Mika vastasi partakysymykseen
  2026-12-11 ~07:51 EET: "Ehdottomasti" — parta tulee ehdottomasti.
  Viikset (2 ruskeaa soikiota nenän alla), poskiparta (2 ruskeaa
  soikiota leuan sivulla korvista leukaan), leukaparta (kärkimäinen
  kartio suun alapuolella, HARMAA kuten selfiessä — taikuri v2:n oppi:
  kartio, ei litteää ellipsoidia suun päällä, ettei näytä hampailta).
  Hymy pysyy näkyvissä: viikset ovat hymyn YLÄpuolella ja leukaparta
  sen ALAPuolella (testattu).
- **Valkoinen lippis:** kupu pään päällä + ohut lippa eteen + nappi +
  nauha. Lippa paksunnettiin (0,012 → 0,02), jotta se näkyy ylhäältä.
- **Aurinkolasit:** täytetyt tummat linssikiekot (XY-tason fanit) +
  silta + sangat korviin. Linssit z 0,118:ssa: pään pinta pullistuu
  nenän juuressa z ~0,113:een, joten z 0,108:ssa pää peitti linssien
  sisäneljänneksen ja vasen linssi näytti puretulta; myös nenä
  pienennettiin ja laskettiin lasien alle.
- **Hihaton paita:** tummanvioletti vartalo + ohuemmat olkaimet
  hartioiden yli; **hartiat ja käsivarret paljasta ihoa**.
- **Käsivarret kahtena osana** (olkavarsi + kyynärvarsi, kyynärpää
  koukussa, putken säde 0,045 — ei tikkuja), **kämmenet D16V:n
  viisormisilla hanskoilla**; **jalat kahtena osana** (reisi + sääri),
  tummansiniset farkut, tummat kengät.
- **Kasvot:** kulmakarvat lasien yllä, pieni hymy suun kohdalla (nauha).
  Silmiä ei piirretä — aurinkolasit peittävät ne.
- **Nukke-kytkentä:** kaikki 11 k04o-niveltä katettu (pelvis = lantio
  farkuissa). `defaultPose()` antaa neutraalin asennon kaikille 11
  nivelelle.
- Kaikki osat ovat Astral XYZ -geometriaa + AstralSkin-yhteensopivia
  (ellipsoidit ≤36 pistettä, viivat putkina, kiinteät osat eksplisiittisin
  `skin.faces`-kolmioin). Ei ulkoista mallia, ei generoitua kuvaa.

## Pään läpikuultavuus — miten se toimii Astralissa

Mika 2026-12-11 ~07:48 EET: "Sen lisäksi sen pään läpi pitäisi nähdä,
eli läpikuultavuus". Pään materiaali on läpikuultava (alfa 0,5):
pään läpi näkyy takana oleva hiusmassa ja tausta; aurinkolasit,
viikset ja parta pysyvät kiinteinä pään pinnalla.

**Mekanismi on Astralin oma, ei keksitty päälle.** Laudan WebGL-
renderöijän (`02cz-3d.js`) kärkiväri on vec4 — 7 floatia/kärki (xyz +
rgba) — ja geometrian rakentaja lukee jokaisen kolmion `a`-kentän
(`face.a`, oletus 1) neljänneksi värikomponentiksi, ja piirtäminen
käyttää `gl.BLEND` + `SRC_ALPHA / ONE_MINUS_SRC_ALPHA`. D16V:n
`makeTri(out, a, b, c, co, alpha = 1)` tuottaa jo valmiiksi tuon
`a`-kentän. `AstralSkin.polygons()` itse parsii vain `#rrggbb`-värejä
(ei alfaa värimerkkijonossa), joten läpikuultavuus elää erillisenä
osakenttänä (`part.opacity`, 0..1, oletus 1) ja kulkee kolmion
`a`-kenttänä — täsmälleen se sopimus, jonka lauta lukee. Vain pää on
läpikuultava (0,5); kaikki muut osat ovat kiinteitä (1,0).

Node-renderöijä toistaa saman: jokainen kolmio kantaa `a`:n, ja
rasteroija kompositoi läpikuultavat kolmiot source-over
("over") -sekoituksella, kaukaisimmasta lähimpään (painter's-
algoritmi), kuten laudan blendaus. PNG-kooderi on jo RGBA
(värittyyppi 6), joten puoliläpinäkyvät pikselit säilyvät kuvassa
aidosti (alfa 128–191), eivätkä ole vain vaaleampaa väriä.

**Rehelliset rajat.** Kasvot tummenevat siitä, missä tumma hiusmassa
on pään takana: läpikuultavan ihon läpi näkyvä hius sekoittuu ihoon,
joten otsa ja posket ovat tummemmat kuin käsivarsien kiinteä iho —
se on läpikuultavuuden aito seuraus, ei varjostusvika. Live-laudan
renderöintiä selaimessa ei ole testattu tässä tehtävässä (node-testi
+ staattinen renderöinti vain); laudan koodi lukee `face.a`:n ja
blendaus on päällä, mutta lauta piirtää kolmiot puskurijärjestyksessä
ilman lajittelua, joten läpikuultava pinta voi peittää takanaan
olevan, jos se piirretään ensin — node-renderöijän lajiteltu
painter's-algoritmi ei tätä ongelmaa ole.

## Renderöinti (miten PNG syntyi)

Liitutaulussa ei ole headless-kuvavientiä (katso taulukko yllä), joten
`render-mika-png.mjs` toistaa laudan renderöinnin staattisesti nodessa
(taikurin renderöijästä kopioitu, Mikalle sovitettu): ellipsoidit D16V:n
`ellipsoid()`-matematiikalla (UV-pallo 12×8, kasvot: kulmat/hymy,
viisormiset hanskat), viivat AstralSkinin putkina (kuusikulmainen putki;
säde seuraa viivan leveyttä), kiinteät osat eksplisiittisinä kolmioina,
tasainen varjostus kiinteällä valolla [.38,.77,.5] (kerroin
.55+.45*|n·l|, kuten `AstralSkin.polygons()`), ortografinen kamera
3/4-näkymästä, painter's-algoritmi, oma PNG-kooderi (`node:zlib`,
värittyyppi 6 RGBA, läpinäkyvä tausta).
Kamera on rajattu profiilikuvaan: pää + hartiat (kohde y 1,28,
puolikorkeus 0,85) — lippis, kiharat, aurinkolasit, paljaat hartiat ja
hihaton paita täyttävät neliön; jalat katkeavat vyötärön alle, kuten
Metan avatar-pikkukuvassa. Tulos: 4 456 kolmiota, 171 829 pikseliä
alfa > 0 (16,4 % kehyksestä), joista 1 079 aidosti puoliläpinäkyvää
(0 < alfa < 255) — pään läpi näkyvät alueet. **Tämä on staattinen
renderöinti Astralilla rakennetusta geometriasta — ei generoitu kuva,
eikä laudan live-WebGL-renderöinti.** Live-renderöinti tarvitsee yhä
selaimen (lauta + `polygons`).

## Horizon — rehellinen rajaus

**Horizon-avatar on tehtävä Metan omassa avatar-editorissa.** Meta ei
hyväksy käyttäjän tuomaa mallia (GLB/FBX) eikä litteää kuvaa
henkilökohtaiseksi 3D-avatariksi: avatar rakennetaan editorin
pohjamalleista liukusäätimillä ja asuilla; Astralilla ei ole
GLB-vientiä muutenkaan (katso taulukko). Meta Helpin mukaan
Horizon-profiilin (nimi, käyttäjänimi, avatar, bio, profiilikuva) voi
synkronoida Facebookin/Instagramin kanssa — **profiilikuva** voi tulla
Facebookista, mutta 3D-avatar pysyy editorin rakentamana. Mikan
nykyinen Horizon-avatar näyttää jo tältä hahmolta (se on se hahmo,
josta tämä versio tehtiin), joten lähin mahdollinen on:

1. Tämä Astralilla rakennettu Mika renderöitynä kuvana →
   Facebook-profiilikuva (synkronoituu Horizon-profiilikuvaksi).
2. Facebook-profiilikuvan vaihto tehdään vasta kun Mika hyväksyy
   renderöinnin (parentin asia). Profiilikuva on tällä hetkellä taikuri
   (vaihdettu 2026-12-11 ~07:31 EET Mikan pyynnöstä).

## Mikä jäi nukkemaiseksi (Astralin rajat)

- **Hiukset ovat enimmäkseen lippiksen alla** — lyhyet hiukset
  näkyvät sivuilta ja takaa, mutta päälaen hiusmassa on lähes kokonaan
  lippiksen kupu peitossa; se näkyy lähinnä pään läpi kuultavana
  tummana massana. Se on rehellistä (lyhyet hiukset + lippis), mutta
  hiukset eivät ole yhtä näkyvä piirre kuin v1:n kiharat olivat.
- **Kasvot ovat tummemmat kuin vartalon iho** — läpikuultavan pään
  läpi näkyvä tumma hiusmassa tummentaa otsaa ja poskia (katso
  läpikuultavuus-osio). Se on läpinäkyvyyden aito seuraus, ei
  varjostusvika, mutta kasvot eivät ole yhtä vaaleat kuin käsivarret.
- **Tasaiset värit, ei PBR/UV/tekstuureja** — iho, paita ja farkut ovat
  yksivärisiä pintoja kiinteällä valolla; kasvonpiirteet ovat
  levyjä/nauhoja pään pinnalla, eivät veistettyjä.
- **Sormet ovat ohuita D16V-nauhoja** kämmenen alla — viisormiset,
  mutta eivät taivu eivätkä ole kolmiulotteisia sormia.
- **Vartalo on yhä ellipsoidi** — hihaton paita on muotoiltu, mutta
  rintakehä/selkä eivät ole anatomisia.
- **Ei live-renderöintiä selaimessa** — kuva on staattinen
  node-renderöinti Astralilla rakennetusta geometriasta, ei laudan
  WebGL-renderöinti; D16V-klippien kytkentä laudalla tekemättä.

## Auki

- Live-renderöinti selaimessa (lauta + `polygons`) — ei testattu tässä
  tehtävässä (node-testi + staattinen renderöinti vain). Erityisesti
  pään läpikuultavuus laudalla: koodi lukee `face.a`:n ja blendaus on
  päällä, mutta selaimessa varmistamatta.
- Animaatio (D16V-klipit) — moduuli antaa geometrian ja
  `defaultPose()`n; klippien kytkentä laudalla tekemättä.
- Facebook-profiilikuvan vaihto tähän renderöintiin — Mikan päätös
  (parentin asia). Partakysymys on ratkaistu ("Ehdottomasti" — parta
  on mukana).
