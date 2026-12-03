# Lokki: paikallinen XYZ-koe (D)

[Astral-Lokki-XYZ.json](./Astral-Lokki-XYZ.json) on Astralin oma paikallinen
projektitiedosto. Se ei sisällä ulkoiselta AI-palvelulta saatua vastausta eikä
edellytä verkkopyyntöä, kun tiedosto tuodaan.

1. Kehitysversion Liitutaulussa valitse **Projekti → Omat projektit → Tuo projekti
   JSON-tiedostosta**. Tuonti lisää tiedoston kirjastoon. Avaa se erikseen.
2. Katso mallia 3D:ssä ja ylhäältä 2D-projektiona. Kyseessä on sama
   kymmenen XYZ-osan ryhmä, ei erillinen 2D-piirros. Siipien kärjet seuraavat
   siipiniveliä.
3. Animaattorissa näkyy Lokki ja kaksi siiveniskuraitaa. Yhteisen aikajanan
   kokeessa (`clock08=1`) lisää Lokki aikajanalle ja siirrä esitysaikaa.
   Paketti sisältää myös natiivin `clock09`-tiedon sitä tukeville näkymille.

Luo täsmälleen sama tiedosto: `node experiments/AI-BRIDGE01A/seagull-fixture.mjs`.
Tämä on paikallinen testiaineisto, ei päähaaran tai tuotannon julkaisu.


## Tuotantolähteeseen integroinnin rajaus – 03.12.2026

Tämä koe on siirretty erilliseen integraatiohaaraan, joka perustuu varmennettuun ALFA-lähteeseen 7d0079f70685d897c2008c89d3cbcb1a8e18966c. Tuotannon RECOVERY410-rakennusvaihe ja reittisäännöt säilytetään; AI-editorin rakennuskytkentä suoritetaan vasta niiden jälkeen. Lokki on edelleen paikallinen testiaineisto, ei ulkoiselta AI-palvelulta saatu tulos. Tämä dokumenttimerkintä ei julkaise eikä promotoi tuotantoa.
