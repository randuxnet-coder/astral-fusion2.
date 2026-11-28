# STAB-MAP01 – rakennusketjun riippuvuuskartoitus, ensimmäinen rajaus

28.11.2026. Lähtö-SHA a0aa00186580035d67a3806507e432fc220c9029; yhteinen kehityshaara 05bad943; tuotannon viimeksi varmennettu SHA 864d7fb5. Käyttäjä hyväksyi vertaisarvioidun vakautussuunnitelman. Tämä on P0-P2 / ACTOR-UI:n auditointitarkistuspiste, ei uusi prioriteettijono eikä sovelluskoodimuutos.

## Lähtötaso ja rajaus

- Aiempi [P1–P2 auditointi #1](https://github.com/randuxnet-coder/astral-fusion2./issues/1): 26.11. paikallinen Vercel-vertailu 921,833 → 100,090 s, 11 → 1 rakennuskierrosta, 413/414 staattista tiedostoa identtisiä; api/package.json-pakettiraja. Ei toisteta samaa työtä. Nykyisessä lähdepaketissa api/package.json on mukana.
- Nyt 53 historiallista vaihetta + 24 jälkivaihetta (mukaan lukien erillinen analytiikkatesti) = 77 suorituskohtaa. build.mjs tarkistaa järjestyksen, puuttuvat/duplikaattivaiheet ja pysäyttää virheeseen; package.json määrittää jälkiketjun. Sisäiset importit/aliprosessit voivat lisätä toteutuvia vaiheita.
- Staattinen tekstikartoitus lähde-exportista (470 alkuperäistä tekstitiedostoa, 94 binääri-/mediaresurssia pois; ZIP SHA256 597059775488602f7b46640c8ccfafa20b7d291d3c2820cdde6baf932a890416, CRC OK). Ei täysi build, ei tiedostojen runtime-jäljitys, ei täydellinen luku/kirjoitusgraafi. Viittaus ei osoita kirjoitusta; alias-, silmukka-, import- ja aliohjelmapolut jäävät osin avoimiksi.
- Turvallisuus: exportin tekstisisällöstä tehty rajattu haku viidellä tunnistekuviolla (GitHub-token, OpenAI-avain, AWS access key ID, PEM private key, Vercel Blob RW token): 0 osumatiedostoa. Ei kattava salaisuustarkastus eikä Git-historian auditointi. Aidot paljastuneet salaisuudet mitätöidään/uusitaan omistajan kautta, ei arvoja raporttiin. Ei omistajan avaimen siirtoa. Täysi historia, muut haarat ja julkiset artefaktit tarkastettava ennen turvallisuushyväksyntää.
- Paikalliset testit Node v22.16.0: build01-runner (4 suoritusskenaariota + 53:n järjestys), UI03a (648 vertailua, 80 paneelitapausta; 5 juurta, 38 komentoa, 84 siirtymää, nativeTargetsVerified=false), ANALYTICS01 (23 tapausta), 02cz-3d.js ja routes-d07a.js syntaksi PASS. Ei fyysistä testiä.
- CI 46138554190: source-checks PASS, integration-build FAIL. Aiemman lokin mukaan 53/53 ja pilotin/normal board/vehicle-paluu läpäisty; rabbit paluu epäonnistui rivillä 206. Kolme shark-auditointinäytettä aikakatkaistiin; diagnostiikan keruu ei ole hyväksyntä. Ei uutta CI-ajoa tässä auditoinnissa.

## 77 vaiheen ensimmäinen viittausindeksi

A=02cz-3d.js, B=app.js, C=ui01c.js, D=ui02a-quick.js, E=ui02a-policy.js, F=animator-d05a.js, G=presentation-d16d.js, H=d16c-anchors.js, I=d16e-controls.js, J=d16h-menus.js, K=d17s-circus.js, L=k04w-workdesk.js, M=k055g-tools.js, N=routes-d07a.js, O=index.html (kaikki mahdolliset moduulit), P=sequencer-d08b.js, Q=ufo-d17a.js.

R/W/T = staattiset esiintymät: fs.readFileSync / fs.writeFileSync,copyFileSync,cpSync,renameSync,unlinkSync,rmSync / valikoidut assert-kutsut tai new vm.Script. Nämä eivät ole suorituskertoja, tiedostomääriä tai läpäistyjä testejä. '-' tarkoittaa ei osumaa valittuihin tiedostonimiin, ei riippumattomuutta. A=56, O=62, C=6, F=3, H=2 viittausvaihetta. G/I/N:n puuttuvat literal-osumat eivät todista, ettei tiedostoja kopioitaisi tai käytettäisi.

| # | Vaihe | Viittaus | R/W/T |
|---:|---|---|---|
| 1 | qa02-obs01.mjs | O | 4/5/1 |
| 2 | qa02-obs02.mjs | O | 2/6/4 |
| 3 | qa02-obs03.mjs | O | 3/2/16 |
| 4 | qa02-obs04.mjs | O | 3/1/18 |
| 5 | qa02-release01.mjs | - | 2/0/12 |
| 6 | qa02-release02.mjs | - | 2/0/13 |
| 7 | qa02-shark01.mjs | AOQ | 4/4/8 |
| 8 | qa02-shark01b.mjs | A | 3/2/3 |
| 9 | qa02-shark01c.mjs | AO | 4/6/17 |
| 10 | qa02-shark01d.mjs | AO | 4/5/9 |
| 11 | qa02-shark01e.mjs | AO | 4/5/15 |
| 12 | qa02-shark01f.mjs | AO | 5/6/33 |
| 13 | qa02-shark01f1.mjs | AO | 5/4/12 |
| 14 | qa02-ui01b.mjs | ALO | 5/6/12 |
| 15 | qa02-ui01c.mjs | ACJOQ | 3/3/10 |
| 16 | qa02-place01a.mjs | ACO | 3/4/16 |
| 17 | qa02-place01b.mjs | AO | 4/5/9 |
| 18 | qa02-place01c1-run.mjs | - | 2/3/4 |
| 19 | qa02-place01d.mjs | AO | 4/5/11 |
| 20 | qa02-place01e.mjs | AO | 5/6/13 |
| 21 | qa02-place01f1.mjs | AO | 4/5/29 |
| 22 | qa02-place01f2.mjs | AO | 3/4/14 |
| 23 | qa02-place01f2a.mjs | AO | 3/5/24 |
| 24 | qa02-place01f2b.mjs | AO | 4/5/11 |
| 25 | qa02-place01f2b1.mjs | O | 2/3/11 |
| 26 | qa02-path01a.mjs | AO | 4/5/16 |
| 27 | qa02-ui02a.mjs | DEO | 4/5/12 |
| 28 | qa02-path01b.mjs | AO | 4/5/8 |
| 29 | qa02-path01b2.mjs | AO | 4/5/29 |
| 30 | qa02-path01b3.mjs | AO | 3/4/27 |
| 31 | qa02-path01c.mjs | AO | 4/4/27 |
| 32 | qa02-path01d.mjs | AO | 4/5/20 |
| 33 | qa02-place01f3.mjs | AO | 6/6/15 |
| 34 | qa02-place01f3a.mjs | AO | 7/5/16 |
| 35 | qa02-place01f3b.mjs | AO | 3/4/25 |
| 36 | qa02-place01f3c.mjs | AO | 4/5/18 |
| 37 | qa02-cam01a.mjs | AO | 5/5/16 |
| 38 | qa02-cam01a1.mjs | AO | 3/4/30 |
| 39 | qa02-cam01a2.mjs | AO | 5/4/23 |
| 40 | qa02-cam01a2b.mjs | AO | 5/5/25 |
| 41 | qa02-cam01b1.mjs | AO | 5/6/16 |
| 42 | qa02-cam01b2.mjs | AO | 6/7/28 |
| 43 | qa02-cam01b3.mjs | AO | 3/5/20 |
| 44 | qa02-cam01c1.mjs | AO | 5/6/21 |
| 45 | qa02-cam01c2.mjs | AO | 4/5/28 |
| 46 | qa02-cam01c3.mjs | AO | 6/6/28 |
| 47 | qa02-cam01d1.mjs | AO | 4/4/27 |
| 48 | qa02-cam01d2.mjs | AO | 6/6/20 |
| 49 | qa02-cam01d3.mjs | AO | 4/4/26 |
| 50 | qa02-cam01d4.mjs | AO | 3/4/22 |
| 51 | qa02-cam01d5.mjs | AO | 4/4/23 |
| 52 | qa02-cam01d6.mjs | AO | 6/3/20 |
| 53 | qa02-cam01d7.mjs | AO | 7/2/16 |
| 54 | experiments/UI03a/patch.mjs | CDE | 3/4/2 |
| 55 | experiments/UI03b/patch.mjs | CO | 3/2/5 |
| 56 | experiments/ANALYTICS01/test.mjs | - | 1/0/10 |
| 57 | experiments/ANALYTICS01/patch.mjs | O | 4/2/6 |
| 58 | experiments/UI03c/patch.mjs | AC | 3/3/7 |
| 59 | experiments/SHARK-TERRAIN02/patch.mjs | AO | 4/3/9 |
| 60 | experiments/ALFA01/signature.mjs | ABO | 2/1/5 |
| 61 | experiments/ALFA02/patch.mjs | AO | 4/3/5 |
| 62 | experiments/ALFA03/patch.mjs | AO | 4/3/6 |
| 63 | experiments/ALFA04/patch.mjs | O | 2/2/6 |
| 64 | experiments/MAINT-CLEAN01/patch.mjs | O | 2/1/3 |
| 65 | experiments/SEIKKAILU01/clock-patch.mjs | Q | 1/1/1 |
| 66 | experiments/SEIKKAILU01/circus-sequence-patch.mjs | P | 1/1/2 |
| 67 | experiments/SEIKKAILU01/opening-patch.mjs | FOP | 3/2/3 |
| 68 | experiments/SEIKKAILU01/fire-patch.mjs | AHK | 3/1/12 |
| 69 | experiments/SEIKKAILU01/tunnel-shark-patch.mjs | A | 2/1/15 |
| 70 | experiments/SEIKKAILU01/circus-act-patch.mjs | A | 1/1/6 |
| 71 | experiments/SEIKKAILU01/ufo-pickup-patch.mjs | AQ | 1/1/15 |
| 72 | experiments/SEIKKAILU01/home-landing-patch.mjs | AQ | 1/1/10 |
| 73 | experiments/SEIKKAILU01/observatory-entry-patch.mjs | O | 4/2/6 |
| 74 | experiments/SEIKKAILU01/online-entry-patch.mjs | O | 4/3/10 |
| 75 | experiments/SCENE-CLOCK01/native-api-patch.mjs | P | 1/1/5 |
| 76 | experiments/SCENE-CLOCK01/live-patch.mjs | AFO | 1/1/14 |
| 77 | experiments/SCENE-CLOCK01/editor-patch.mjs | ACFHKMO | 6/2/61 |

## Varmennetut kohdistetut riippuvuudet (staattinen lukutarkistus)

| Vaihe | Lukee / kirjoittaa (valitut) | Riippuvuus ja testit |
|---|---|---|
| 15 qa02-ui01c | dist/liitutaulu/index.html; ui01c-käyttöönotto | alkuperäiset skriptiankkurit; myöhemmät UI03a/b/c muokkaavat samaa ohjainta |
| 27 qa02-ui02a | dist/liitutaulu/index.html, place01f2-ui.js, place01-ui.js; kopioi ui02a-policy.js ja ui02a-quick.js (r2,10) | UI03a käyttää näiden tuotoksia; rekisteröity attachment/placement ja policy-testit |
| 51 qa02-cam01d5 | lukee 02cz-3d.js, index.html, rider-pose01d4.js; kirjoittaa HTML:n ja rider-pose01d4:n, kopioi rider-contact01d5 (r2,5) | todellinen esimerkki A-viittauksesta joka ei tarkoita A-kirjoitusta; IK/geometriatestejä |
| 53 qa02-cam01d7 | lukee 02cz-3d.js, index.html, human-joints01d6.js, joint-d07f.js, d16m-motion.js; kirjoittaa neljä viimeksi mainittua, lukee assistant-joints01d7.txt | aiemmat nivelankkurit, VM:n manual/track/walk-run geometriatestit; ei selain/A16 |
| 54 UI03a/patch | lukee/kirjoittaa ui02a-quick.js, ui01c.js; korvaa policy-tiedoston; lisäksi host-ankkureita dynaamisesti JS/HTML-tiedostoissa (r5,18,24–28) | test-ui03a.mjs; valikkopolitiikka, ei UI03b:n korvaama |
| 55 UI03b/patch | lukee/kirjoittaa ui01c.js ja index.html; lukee preview-storage.js (r2,11,13,21) | UI03a:n requested/mark/closeOthers-ankkurit; tallennuseristys ennen native-skriptejä |
| 58 UI03c/patch | lukee/kirjoittaa ui01c.js, k04h-template.js, 02cz-3d.js (r2,53–57,102,108–115) | UI03b:n launcher ja ancestor/resize/modal-korjaukset; älä tee uutta rinnakkaista omistajaa |
| 59 SHARK-TERRAIN02 | lukee/kirjoittaa terrain-, native 3D- ja HTML-tiedostot; kirjoittaa dry-site02.js (r3,38–39,77–78) | preview-storage ja maastotila, rabbit preview scope; varmistettava selaimessa |
| 68 fire-patch | d16c-anchors.js, d17s-circus.js, 02cz-3d.js (tiedostoviittaukset); patch-helper kirjoittaa (r4,7) | muuttaa käynnistyksen ehtoja; editor-patchin myöhempi boot-ankkuri riippuu tästä; VM-testejä |
| 75 native-api-patch | lukee/kirjoittaa sequencer-d08b.js | activeScenes lisäys; 4 VM-tarkistusta; soveltuva rajattu myöhempi yhdistämiskandidaatti vain kun aiemmat sequencer-kirjoitukset selvitetty |
| 76 live-patch | lukee/kirjoittaa index.html, animator-d05a.js, 02cz-3d.js (r106–124) | editor-vaiheen edellyttämät runtime/API-ankkurit |
| 77 editor-patch | patch(name,edits) r208–217; kirjoittaa index.html, animator-d05a.js, 02cz-3d.js, k055g-tools.js, d17s-circus.js, ui01c.js, d16c-anchors.js | tarkka yhden ankkurin osuma; useat peräkkäiset saman tiedoston muunnokset, policy/preview-storage/ALFA03-suojat; syntaksi, VM-testejä, selaintestit erikseen |

Konkreettinen riskiketju: UI01c/UI02a → UI03a → UI03b → UI03c → editor-patch (MENU-CORE01 pilot). Toisaalta fire-patch → editor-patch D16C boot. D16C:n liian tarkka ankkuri rikkoi CI 46138248074; a0aa0018 käyttää vakaampaa async boot -alkua. Älä muokkaa vanhaa ankkuria sokkona.

## Seuraava rajattu toteutus: STAB-TEST01 / RETURN-diagnoosi

1. Käytä olemassa olevaa CI:tä, erottele vähintään normaali, rabbit, preset ja menu-pilot -tulokset niin että virhe ei peitä muita; shark-diagnostiikka merkitään avoimeksi tai erillinen savutesti. Älä rakenna kaikkea tyhjästä. Ei uusia tuotantojulkaisuja.
2. Ennen korjausta varmista rabbit-paluun hetkellä sekä heti RAF:n jälkeen AstralPresentationD16D.status().presenting, body-luokka, dockin ja lisäysrivin ancestor display/visibility/hidden, mode/playing, hahmotunnisteet, drawArmed ja todellinen +1-painallus. presentation-d16d.js r52–56 + CSS on vahva hypoteesi, ei todennettu runtime-juurisyy. Jos väärä, muuta suunnitelmaa.
3. Täydennä staattista karttaa runtime-tiedostojäljityksellä täydestä puhtaasta checkoutista, vaihekohtaiset hashit, R/W ja dynaamiset kutsut. Ennen tuotantorakennetta todista tuotanto 864d7fb5:n palautettavuus erillisessä ympäristössä. Lukitse npm/Node ja transitiiviset riippuvuudet erikseen; älä sekoita UI-muutokseen.
4. Omistajuussopimus ennen laajaa ele-/paneelimuutosta; UI03a policy, UI03b storage/launcher ja UI03c compatibility erotetaan, ei uutta pysyvää kolmatta ohjainta. Yksi aktiivinen työkalun omistaja, esitys ja playback erillään; natiivit moottorit säilyvät.

Valmistumisehdot STAB-MAP01: 77/77 staattisesti indeksoitu, keskeiset kirjoittajat ja ankkurit tunnistettu, paikalliset olemassa olevat testit ajettu, dokumentoitu. Täydellinen R/W-graafi, koko historian turvallisuusskannaus, täysi rebuild ja fyysiset käyttötestit AVOIN. Tilana OSITTAIN, ei sovelluksen hyväksyntä. Palautuspiste a0aa0018, viimeinen täysin läpäissyt CI-taso 36743eed. Ei muutosta sovelluskoodiin, CI:hin tai tuotantoon tässä checkpointissa.
