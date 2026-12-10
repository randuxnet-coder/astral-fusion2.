# SEIKKA-FIELD01 — Taivas ja Helvetti

**Peli:** Seikka  
**Tila:** Taivaan XYZ-geometriakerros ja suora Seikka-esikatselukäynnistys on toteutettu yhteiseen Liitutaulun 3D/WebGL-ytimen päälle. Selain- ja Android-varmennus sekä varsinainen pelaajaliikkuminen ovat vielä avoinna.  
**GitHub-tehtävä:** [#58](https://github.com/randuxnet-coder/astral-fusion2./issues/58)  
**Kehityshaara:** `feature/seikka-first-field01`

## Kentän kokonaisuus

<escape>Taivas ja Helvetti</escape> on tämän ensimmäisen kenttäkokonaisuuden nimi; se ei vielä määritä tehtävien tarkkaa järjestystä tai lukituslogiikkaa.

Ensimmäinen kenttä muodostuu yhdestä avoimesta lähtömaailmasta ja kahdesta erillisestä sokkelomaailmasta:

1. **Avoin lähtömaailma** käyttää Liitutaulun olemassa olevaa XYZ-maastoa. Siinä on fyysiset sisäänkäynnit kumpaankin sokkelomaailmaan.
2. **Taivas** on vaalea, kelluville saarille rakennettu sokkelomaailma: kiviset käytävät, puutarhat, vesialueet, pyöreä keskuskortteli ja kultainen porttialue.
3. **Helvetti** on erillinen tumma tuliperäinen sokkelomaailma: basalttikäytävät, laavareitit, tulisydän, tuhkapuutarhat ja obsidiaaniset portit.

Kuvien tehtävä on toimia sommittelun ja tunnelman suunnittelureferenssinä. Niitä ei käytetä pelin taustakuvina, tekstuureina tai mallien korvikkeina. Kaikki näkyvä geometria rakennetaan Astralin omilla Liitutaulun työkaluilla.

## Kokonaiskartta

```mermaid
flowchart TD
  HUB["Avoin lähtömaailma<br/>Liitutaulun yhteinen XYZ-maasto"]
  SKY["TAIVAS<br/>Kelluvat saaret · kivikäytävät<br/>puutarhat · vesialueet · aurinkopiha"]
  HELL["HELVETTI<br/>Basaltti · laavareitit<br/>tulisydän · tuhkapuutarhat"]
  HUB -->|"Taivaan sisäänkäynti"| SKY
  HUB -->|"Helvetin sisäänkäynti"| HELL
```

Taivas ja Helvetti ovat omia karttojaan, eivät vain saman kentän värinvaihtoja. Pelaajan ei tarvitse kulkea niitä samassa järjestyksessä. Siirtymä tukee neljää jo sovittua tapaa: kaikki hahmot yhdessä, valittu osajoukko, muiden jättäminen odottamaan ja hahmojen myöhempi kutsuminen.

## Taivaan reittiverkko

- Sisääntulo pilvitasanteelle.
- Ulompi puutarha ja läntinen vesipiha.
- Pohjoinen kaari ja keskuksen aurinkopiha.
- Keskuksen ympärillä useita vaihtoehtoisia yhteyksiä, ei yhtä pakollista suoraa käytävää.
- Itäinen terassi ja suihkulähde.
- Eteläinen puutarha, silta ja salainen sivusaari.
- Pohjoinen pyhäkkö ja uloskäynti.
- Kartan reittiverkko sisältää silmukoita ja vaihtoehtoisia yhteyksiä; yksittäinen umpikujareitti ei saa sulkea muuta kenttää.

## Helvetin reittiverkko

- Sisääntulo tuhka-alueelle.
- Luutarha ja läntinen obsidiaanikäytävä.
- Pohjoiset kalliot ja keskuksen tulipiha.
- Tulisydän keskuksen maamerkkinä.
- Itäinen laavasilta, kalloterassi ja vaarallinen sivuhaara.
- Eteläinen tuhkapuutarha, musta silta ja salainen ahjo.
- Pohjoinen uloskäynti.
- Myös tässä verkossa on vaihtoehtoisia silmukoita; laava-alueen vaarasäännöt toteutetaan erillisenä pelimekaniikkana, ei pelkkänä karttavärinä.

## Hahmot ja tekoäly

- Pupu, kettu ja lohikäärme ovat ensimmäisen kentän hahmosopimuksen piirissä.
- Pelaaja ohjaa aktiivisesti valitsemaansa hahmoa.
- Tekoäly ohjaa muita vapaita hahmoja: se voi tutkia, vartioida, seurata ja auttaa.
- Pelaajan suora ohjaus tai antama tehtävä ohittaa tekoälyn oman valinnan.
- Kerääminen, rakentaminen, resurssien käyttäminen ja maailman muuttaminen edellyttävät vastaavaa pelaajan myöntämää lupaa.
- Pelaaja voi ottaa minkä tahansa hahmon suoraan ohjaukseensa.

## Apuikkuna ja 2D/3D

- Käytetään Liitutaulun olemassa olevaa Pupun apuikkunaa. Uutta karttaikkunaa tai rinnakkaista companion-järjestelmää ei rakenneta.
- Apuikkuna on oletuksena näkyvä; sen voi pienentää tai sulkea ja avata uudelleen.
- Tavoite on, että kartta on saman XYZ-geometrian ylhäältä-projektio eikä erillinen maailma. Tässä ensimmäisessä koodivaiheessa projektio sisältää vasta XYZ-reittipisteet ja niiden yhteydet; koko 3D-geometrian projektio tulee vasta, kun kentän geometria on luotu Liitutaulussa.
- Liitutaulun tarkan olemassa olevan ikkunakomponentin/API:n tunnistus on edelleen auditoinnissa PR #57. Sitä ei saa korvata PR #56:n tai #53:n uudella paneelilla.

## Toteutuksen portit

| Vaihe | Tila | Hyväksymisehto |
|---|---|---|
| Kentän tunnisteet ja reittitopologia | Aloitettu | Molemmat reittiverkot eheät ja saavutettavat |
| Hahmojen ohjausvastuu ja AI-oikeudet | Aloitettu | Pelaajan etusija ja AI:n oikeusrajat testattu |
| Liitutaulun XYZ-geometria | Avoin | Kaikki näkyvät osat ovat muokattavaa Liitutaulu-geometriaa |
| Olemassa olevan apuikkunan kytkentä | Avoin | Täsmälleen sama Liitutaulun apuikkuna, ei uutta paneelia |
| 3D-renderöinti ja kartan projektio | Avoin | Molemmat käyttävät samaa kenttägeometriaa |
| Selain- ja Android-QA | Avoin | Testattu commit-SHA ja fyysinen laite kirjattu erikseen |

## Ensimmäisen kehitysvaiheen rajaus

Tämän haaran ensimmäinen koodivaihe lisää kentän yhteisen tietosopimuksen, kahden kartan reittiverkot, reittipisteiden ylhäältä-projektion tietorakenteen, hahmojen ohjausvastuun ja siirtymätilat sekä niille automaattitestit. Reittipisteiden projektio ei vielä ole koko 3D-geometrian karttanäkymä. Se ei vielä lisää renderöintiin uusia 3D-malleja, muuta olemassa olevaa apuikkunaa eikä muuta tuotantoa.

Seuraava vaihe on varmistaa Liitutaulun omat XYZ-rakennustyökalut ja kytkeä tämä kenttäsopimus niiden todellisiin geometria-ID:ihin. Vasta sen jälkeen rakennetaan näkyvä kenttä ja kytketään se yhteiseen 3D-renderöijään.


## Liitutaulun geometria-API — lähdekoodista varmennettu

- Liitutaulun nykyinen 3D-työpöytä käyttää yhtä olemassa olevaa WebGL-renderöijää ja yhteistä XYZ-objektivarastoa (`02cz-3d.js`).
- `Astral3MFEditorD12.addParts(parts)` lisää editoriin muokattavia XYZ-osia ja tallentaa ne saman undo-/redo-historian kautta. Rajapinta hyväksyy neljän XYZ-pisteen pintapaloja.
- `AstralSkin.polygons(item)` muodostaa `skin.kind = "solid"` -pintojen täytetyn geometrian nykyiselle renderöijälle. Tämä mahdollistaa käytävien, seinien, siltojen ja porttien tekemisen oikeina XYZ-pintoina ilman kuvatiedostoja tai uutta renderöijää.
- Tämä API on varmennettu lähdekoodista, mutta Seikan kenttäosia ei ole vielä lisätty Liitutauluun. Se on seuraava toteutusvaihe.
- `board-source/asset-manifest.json` kuuluu edelleen avoimen PR #56:n muutoksiin. Sitä ei muuteta tämän varauksen aikana. Liitutaulun scriptin lataus ja asset-manifest päivitys tehdään vasta, kun kyseinen varaus on vapautettu tai muutoksesta sovitaan saman työjonon kautta.


## Native XYZ geometry — implementation checkpoint 01

- Added \`games/seikka/field01-geometry.mjs\`: it builds the open-world entrance gates and separate Taivas/Helvetti maze structures as four-point solid XYZ faces.
- The geometry uses the existing Liitutaulu face format (\`points\`, \`skin.kind = "solid"\`, \`skin.faces\`) and is inserted through the existing \`Astral3MFEditorD12.addParts(parts)\` API. It does not create a second renderer, image-based terrain, or a parallel map canvas.
- The field generator produces separate scopes: \`hub\`, \`sky\`, and \`hell\`. The two maze scopes are separate environments; they are not layered on top of each other.
- The hub entrance gates sample the existing D14B terrain height. Maze corridors follow the route-node elevations, with solid platforms, corridor decks, walls, landmarks, and separate Sky/ Hell materials.
- The adapter is explicit and requires the existing Liitutaulu editor API. It fails closed if the editor is unavailable or rejects the geometry. Its duplicate guard is runtime-local only; it is not an automatic boot integration and must not be called again after a reload if the saved parts are already present.
- Automated checks are in \`games/seikka/field01-geometry.test.mjs\`; the Seikka workflow runs both field-contract and native-geometry tests.
- **Not yet complete:** no Seikka browser route or live game boot integration has been connected; no rendered browser QA or physical Android QA has been performed. The exact existing Pupun helper-window component remains blocked on the PR #57 audit. No Vercel configuration, asset manifest, production alias, or production deployment is changed by this checkpoint.


## Preview boot — checkpoint 02

- Added `games/seikka/boot.mjs`: explicit `?seikkailu01=1` (and legacy `?seikka=1`) opens the existing Liitutaulu 3D runtime directly.
- The first Preview geometry is inserted atomically as one editor operation: both physical entrance gates in the shared starting hub plus the Taivas realm. The Helvetti geometry remains a separate scope for the next realm-entry step.
- The preview shell hides Liitutaulu authoring controls and presents the shared 3D canvas directly. The existing camera and WebGL renderer are reused; no second engine or canvas is introduced.
- The in-game watermark is a discreet script-style signature linking only to the Astral landing page.
- The preview route isolates the active local 3D draft and restores the previous draft on page exit. The one-time Liitutaulu test cleanup is skipped for both Preview route flags.
- CI checkpoint: **25/25 tests passed** on the current tested PR head `ada65cf49b0dd2c1f72ba7f4154845ac4c023b03`.
- **Scope of this checkpoint:** shared hub + Taivas geometry and direct Preview boot, not a complete playable game. Player movement, objective logic, AI companion runtime, portal-triggered transfer to Helvetti, helper-window reuse, browser QA and physical Android QA remain open.
- No `vercel.json`, asset manifest, production alias, or production deployment has been changed. No Vercel Preview deployment exists for this branch yet; the PR remains draft and unmerged.

## Lohikäärmeen lentoluonnoksen auditointi — checkpoint 03

Tarkistettu lähdekoodista, mutta ei muutettu:

- `dragon-flight.js` sisältää D06-lentoradan avainpisteet, niiden käyräinterpoloinnin, asennon ja nivelkulmat.
- `landing-flight.js` lisää erillisen laskeutumisvaiheen ja jalkojen maahanasettelun.
- `d17s-circus.js` lisää sirkusesityksen oman kiertoradan ja nuotiolle suuntautuvan loppuosan.
- `dragon-rider-d10.js` on erillinen taikurin ratsastuskohtaus: se käynnistyy hattutempun tilasta, käyttää sirkustelttaa lähtöankkurina ja seuraa taikurin päätä nykyisellä kameralla.
- `animator-d05a.js` omistaa aikajanan ja kutsuu yhteistä animaatiosiltaa. Sirkuksen aika välitetään sille erikseen. Näin lentorata, kohtausohjaus ja kamera ovat eri vastuita.

**Päätös:** vanhaa lentoluonnosta ei yhdistetä Seikan pelaajaliikkumiseen. Seikan liikkumisohjaus toteutetaan omana pelitasona, joka käyttää samaa Liitutaulun XYZ- ja WebGL-ydintä. Lohikäärmeen luonnoksen siivous tehdään myöhemmin erillisenä, palautettavana muutoksena; alkuperäistä animaatiota, mallin niveliä tai tallennettua luonnosta ei ole tässä auditoinnissa muutettu.

**Rajaus:** lähdekoodiauditointi ei ole selain- eikä laitetesti. Lohikäärmeen lentokohtauksen toimivuutta ei tässä vaiheessa merkitä fyysisesti varmennetuksi.

## Lentoharjoittelu — checkpoint 04 (fysiikkasopimus)

- Lisätty rendereristä riippumaton, deterministinen lentotila: kiihdytys, kääntyminen, nousu, liito, laskeutuminen ja maatasoraja.
- Koordinaatisto vastaa Astralin nykyistä kameraa: suuntauskulma 0 tarkoittaa eteenpäin kohti -Z-akselia.
- Ohjaussyötteet rajataan turvallisiin arvoihin ja aikasteppi enintään 50 millisekuntiin.
- Automaattitestit lisätty CI-ajoon.
- **Rajaus:** tämä on lentofysiikan ja testien pohja. Se ei vielä siirrä näkyvää lohikäärmemallia eikä tuo ohjauspainikkeita Seikan näkymään. Liitutaulun nykyisen hahmon XYZ-muunnoksen adapteri on seuraava toteutusvaihe.

- CI-varmennus checkpoint 04: GitHub Actions #102 (push) ja #103 (pull request), **33/33 PASS**, 0 epäonnistumista, testattu HEAD `062ce57c6ad935d3d062e263cd1e02db46d207a2`.
- Lentotila on tässä vaiheessa erillinen fysiikkasopimus; näkyvän lohikäärmehahmon XYZ-osien liike ja Seikan kosketusohjaimet ovat vielä kytkemättä.

## Ensimmäinen lentoharjoitus — auditointi checkpoint 04

Lähdekoodista löytyi jo olemassa oleva deterministinen lentomalli `games/seikka/flight-training.mjs` ja sen testit `flight-training.test.mjs`. Uutta rinnakkaista lentofysiikkaa ei lisätä.

Varmennettu mallista:
- Maailman suuntakonventio vastaa Liitutaulun kameraa: suuntauskulma 0 osoittaa kohti -Z.
- Ohjaussyötteet ovat kaasun lisäys, käännös ja nosto (`throttle`, `turn`, `lift`); syötteet rajataan turvallisiin arvoihin.
- Lentoonlähtö tapahtuu, kun nopeus ylittää 2.2 ja nostosyöte ylittää 0.35.
- Malli laskee vaakaliikkeen, pystynopeuden, nousun, liidon, laskeutumisen ja maanpinnan rajan.
- Lohikäärmeen nykyinen 3D-malli ja nivelanimaatio ovat jo Liitutaulun yhteisessä XYZ/WebGL-ympäristössä.

**Avoin integraatiotyö:** lentomallia ei vielä kutsuta Seikan Preview-käynnistyksessä. Se ei siis vielä ohjaa pelissä näkyvää lohikäärmettä. Tarvitaan palautettava ohjainsovitin, joka hakee saman Liitutaulun lohikäärme-actorin, soveltaa lentotilan sen XYZ-sijaintiin ja suuntaukseen sekä päivittää kameraa seuraten hahmoa ilman päänäkymälukkoa. Nykyinen `dragon-rider-d10.js` kuuluu taikurin sirkuskohtaukseen ja käyttää erillistä päähän lukittua kameraa; sitä ei käytetä Seikan lentoharjoitukseen.

**Ensimmäisen harjoituksen tavoite:** kiihdytä, nouse, käänny, liidä ja laskeudu. Erikoistemput ja tehtävät jätetään myöhemmäksi. Lentomallin olemassa olevia testejä ajetaan CI:ssä; selain- ja fyysisen laitteen lentotesti ovat vielä avoinna.

Kaksi hetkellisesti luotua päällekkäistä lentomallitiedostoa poistettiin heti auditoinnissa. Käytössä säilyy vain alkuperäinen `flight-training.mjs` ja sen testit.

## Ensimmäinen lennettävä lohikäärme — checkpoint 05

Checkpoint 04:n auditoinnin jälkeen lentoharjoitus kytkettiin Seikan Preview-käynnistykseen.

- `games/seikka/flight-runtime.mjs` käyttää olemassa olevaa `flight-training.mjs`-fysiikkaa.
- Preview hakee Liitutaulun olemassa olevan lohikäärme-actorin; jos sitä ei vielä ole, se lisää saman alkuperäisen XYZ-lohikäärmemallin nykyiseen 3D-työpöytään.
- Lentotila välitetään olemassa olevan `AstralAnimationBridge.animate`-rajapinnan kautta. Siipien lentoasento tulee nykyisestä lohikäärmeen nivelanimaatiosta; geometriaa ei kopioida toiseen moottoriin.
- Lentotilan sijainti ja suunta määräävät lohikäärmeen XYZ-liikkeen. Lentoklipin oma pieni oletusliike kompensoidaan, jotta harjoitusfysiikka pysyy liikkeen omistajana.
- `02cz-3d.js` sai `AstralCameraControlsD08e.trackTarget(point)`-rajapinnan. Kamera seuraa lohikäärmettä säilyttäen vapaan orbitoinnin; Seikka ei käytä vanhaa taikurin päänäkymälukkoa.
- Preview näyttää suomen- tai englanninkieliset kosketusohjaimet: kaasu, vasen/oikea, nouse ja laskeudu. Näppäimistöllä käytetään W/A/D- ja nuolinäppäimiä.
- Lentoharjoitus päättyy erillisellä painikkeella ja palauttaa animaation väliaikaisen geometriamuutoksen.

**Testaus:** GitHub Actions #115 vahvisti edellisen integraatioversion 36/36 testillä. Uusimmat kieli- ja käynnistystestimuutokset odottavat omaa CI-ajoaan. Automaattitestit eivät korvaa selaimessa tehtävää lentokoetta: lentoradan tuntuma, kameran orbitointi, kosketusohjainten osumat ja mobiilinäytön asettelu ovat vielä selain-/Android-QA:ssa avoinna.

**Ei julkaistu:** tuotantoa, Vercel-aliasta tai asset-manifestiä ei muutettu. PR pysyy luonnoksena.

## Lähtöpaikka ja lennon päättäminen — checkpoint 06

- Lohikäärme sijoitetaan aloitusmaailman keskelle maaston todellisesta `AstralTerrainD14B.sample(0, 4)`-korkeudesta laskettuun lähtökorkeuteen. Myös porttien korkeus sidotaan samaan olemassa olevaan maastoon.
- Lohikäärmeen mallin alkuperäinen lisäyspaikka ei jää pelaajan lähtöpaikaksi: lentosovitin siirtää saman actorin lähtöalueelle ensimmäisellä kehyksellä.
- `Lopeta lento` palauttaa hahmon aloituspaikkaan ja jättää sen näkyviin kentälle. Sivulta poistuttaessa väliaikainen animaatiogeometria palautetaan, minkä jälkeen Preview-luonnoseristys palauttaa käyttäjän aiemman luonnoksen.
- Automaattitestit kattavat nyt myös lähtöpaikan siirron ja lentoharjoituksen nollauksen.

Selain- ja Android-varmennus on edelleen avoinna. Automaattinen testi ei vielä todista, että hahmon jalat osuvat visuaalisesti maastoon tai että lentokamera tuntuu oikealta fyysisellä puhelimella.

## Lohikäärmeen tarkka sijoitus ja yhteisen ytimen syntaksitarkistus — checkpoint 07

Aiemman checkpointin ensimmäisen kehyksen siirtoa tarkennettiin: Liitutaulun `astralInsertDragon(worldCenter)` tukee nyt myös täsmällistä XYZ-keskipistesijoitusta. Seikka antaa sille maaston mukaan lasketun aloituspaikan jo lisäysvaiheessa, joten lohikäärmettä ei tarvitse siirtää jälkikäteen pitkällä animaatio-offsetilla. Parametiton vanha lisäystapa säilyy ennallaan muille Liitutaulun kohtauksille.

CI tarkistaa nyt myös `02cz-3d.js`-ytimen, Seikan käynnistysmoduulin ja lentosovittimen JavaScript-syntaksin ennen automaattitestejä.
