# Astral – yhteinen kohtauskello

Hyväksytty 26.11.2026.

## Tavoite
Yksi valittu XYZ-maasto ja yhteinen taustakello. Kaikki kohtaukset voidaan sijoittaa aikajanalle, toistaa päällekkäin ja yhdistää ilman työpöydän tyhjentämistä. Kamera on ajasta ja piirrosta riippumaton. Reitin näkyvyys ei muuta tallennustilaa.

## Toteutusjärjestys
1. Yhteiset kontekstivalikot hai-altaan mallin mukaan.
2. Yhteinen taustakello: käynnistys, tauko, siirtyminen aikaan, nollaus.
3. Kohtausadapterit: yksilöllinen tunniste, alku, kesto, XYZ-ankkuri, elinkaari ja yhteinen aika. Kohtausten lisäys ei saa tyhjentää maailmaa. Jaettujen hahmojen samanaikaiset ristiriitaiset ohjaukset havaitaan ennen toistoa.
4. Yhteinen nivel- ja liikemoottori.

## Hyväksymiskriteerit
Hai, sirkus ja UFO voidaan sijoittaa samaan maastoon eri aloitusaikoihin. Tauko pysäyttää kaikki tapahtumat, kamera pysyy vapaana. Aikaan siirtyminen palauttaa johdonmukaisen tilan. Kohtauksen poistaminen ei poista muiden kohtauksien kohteita. Nykyinen 120 sekunnin esitys säilyy käyttäjän hyväksymänä vertailukohtana. Nykyinen sirkuksen puhtaan työpöydän suojaus säilyy kunnes turvallinen yhteiskäyttö on toteutettu.

## Tila
Arkkitehtuurilinjaus hyväksytty; ei vielä toteutettu. UI04b palautuspiste c39e3952. Rakennus- ja Galaxy A16 -testit sekä julkaisu kirjataan erikseen.

## Lomitettu käynnistys – hyväksytty tarkennus
Kohtauksilla on toisistaan riippumaton aloitusaika ja kesto; seuraava voi alkaa ennen edellisen päättymistä. Aika- ja tapahtumaperusteiset käynnistykset, toistot ja aikajanalla siirtäminen kuuluvat tavoitteeseen. Tapahtumariippuvuudet on ratkaistava deterministisesti myös taaksepäin siirryttäessä. Nykyinen AstralSequencerD08b on laajennuksen lähtökohta, ei rinnakkaista aikajanamoottoria. Sen version 1 peräkkäiset jaksot ja hyväksytty 120 s esitys säilytetään muuttumattomina vertailutesteissä. Nykyiset 12 jakson, 12 s jakson, 120 s kokonaisajan ja 10 tapahtuman rajat kartoitetaan ennen laajentamista. Ensimmäinen toteutus: yhteensopiva lomitettujen aloitusaikojen tietomalli ja synteettiset testit ennen käyttöliittymän kytkentää.

## SCENE-CLOCK07 · 27.11.2026

Kehityshaara `fix/bug-cam01`. Aiempi lähtöpiste `1c04269e`, välitallennus `912cfeaf`, julkaistu lähdekoodi `96582cc5`. Jatka tarkistamalla haaran uusin commit.

Testijulkaisussa yhteinen aikajana avautuu Seikkailu01-painikkeesta. Sirkus alkaa 0 s, hai 8 s ja UFO 80 s. Hain ja UFOn aloitusajat ovat säädettävissä. Aikajana käyttää animaattorin toistoa, taukoa, hakua ja alkunollausta. Sirkuksen ja UFOn päällekkäinen matkustajaohjaus hylätään ennen asetuksen käyttöönottoa.

Hyväksytty: 120 s vertailuesitys (480 aikapistettä synteettisellä aloituksella), ajoitus 8, sovitin 6, omistus 7, kuvien yhdistäminen 5. Julkaisurakennuksessa hyväksytty myös natiivien kohtauskutsujen kytkentä ja uuden aikataulun tarkistukset. Vercel READY, julkaistu testireitti HTTP 200, aikajanakoodi tarkistettu vastauksesta.

[Testijulkaisu](https://astral-fusion2-alfa-3rqcgv2vg-randuxnet-4977.vercel.app/liitutaulu/?view=3d&seikkailu01=1&clock07=1) · [Rakennusloki](https://vercel.com/randuxnet-4977/astral-fusion2-alfa/6Kn3yz2U1bL7R4S7yB3rWZmfPfLp)

Avoin Galaxy A16: käynnistä esitys, tarkista hain ja sirkuksen yhtäaikainen liike, tauko ja vapaa kamera, haku taaksepäin sekä liian aikaisen UFO-noudon esto. Fyysisen puhelimen ja koko selaimen käyttötestit odottavat vahvistusta. Ensimmäisen Vercel-yrityksen ohitussääntö peruutti rakennuksen. Yksittäinen pakotettu testirakennus onnistui. Laajempi tavoite mielivaltaisten kohtausten lisäyksestä ja poistosta valitussa maastossa jää seuraavaan vaiheeseen.

## SCENE-CLOCK08 · 27.11.2026

Lähtöpiste ja palautus edelliseen vaiheeseen `e94d9a97`. Aikataulumallin välitallennus `dfb19def`, käyttöliittymä `525e233d`, READY-testijulkaisu `986fd6a3`, toistettavat käyttöliittymätestit `d609c67e`.

Seikkailumaastossa voi lisätä, ajoittaa, toistaa ja poistaa sirkus-, hai- ja UFO-kohtauksia. Muussa maastossa Animoi-valikon kautta voi lisätä taulun omien hahmojen nykyisiä liikkeitä 12 sekunnin jaksoina. Poisto koskee aikajanan riviä. Muokkaukset ovat selainistuntokohtaisia. Valmiiden seikkailukokonaisuuksien tuonti muihin maastoihin ja aikajanan tallennus käyttäjän taulun mukana jäävät avoimiksi.

Hyväksytty: 12 aikataulutestiä, kummankin tilan ohjaintestit, vanhan 120 s esityksen ajoitus 480 kohdassa. Ohjaintestit voi ajaa rakennuksen jälkeen komennolla `node experiments/SCENE-CLOCK01/editor-regression.mjs`.

Julkaistun version Chrome-käyttötesti: seikkailun toisto käynnistyi; toinen hai sekunnista 86 pidensi esityksen 164 sekuntiin. Poisto palautti 120 s. Liian aikainen UFO-nouto hylättiin, näppäimistöllä syötetty virheellinen UFOn aloitusaika palautui 80 sekuntiin. Kuivassa maastossa lohikäärmeen lento (0 s) ja jänön kierto (4 s) tuottivat 16 s esityksen, jonka toisto eteni molempien jaksojen päällekkäiselle alueelle. Avoimet Galaxy A16 -testit: kosketusohjaus, vapaa kamera liikkeiden aikana, hahmojen näkyvä liike, palaaminen taaksepäin ja geometrioiden säilyminen poistossa.

[Seikkailun testi](https://astral-fusion2-alfa-6tv3dv1ti-randuxnet-4977.vercel.app/liitutaulu/?view=3d&seikkailu01=1&clock08=1) · [Kuivan maaston testi](https://astral-fusion2-alfa-6tv3dv1ti-randuxnet-4977.vercel.app/liitutaulu/?view=3d&terrain02=1&clock08=1) · [Vercel-seuranta](https://vercel.com/randuxnet-4977/astral-fusion2-alfa/DGX4NsPBhcKBsWe8PB4eZ2DjyZCy).
