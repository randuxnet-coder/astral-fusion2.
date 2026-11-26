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
