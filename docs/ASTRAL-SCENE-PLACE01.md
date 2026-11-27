# SCENE-PLACE01 — hyväksytty kehityskokonaisuus
27.11.2026. Lähtöpiste UI04d 64c1141e. Suunnitelma hyväksytty, toteutusta ei vielä validoitu.

## PLACE01: sijoitus
Valittu maasto, yhteinen Esitykset-valikko, alkuperäisten esitysten esikatselu, vapaa XYZ-sijainti, XYZ-kierto, mittakaava, pintakohdistus. Vahvistus tai peruutus ilman sivuvaikutuksia. Käytä olemassa olevaa sijoitustyökalua ja geometriaa. Muunna paikalliset reitit, kiinnityspisteet ja törmäysalueet maailman koordinaatteihin.

## PLACE02: yhteinen aikajana
Useita esitysinstansseja samalla kartalla, riippumattomat aloitusajat, yksilölliset tunnisteet. Poista vain valittu instanssi ja sen omistamat kohteet. Säilytä jaetut hahmot. Älä rakenna toista animaatiomoottoria.

## PLACE03: tapahtumaketjut
Kello- ja tapahtumapohjaiset käynnistimet. Esimerkkitesti: sama pupu poistuu sirkuksesta, kulkee maastossa UFOlle, saapuminen käynnistää noudon ja hahmo siirtyy aluksen kiinnityspisteeseen. Omistuksen siirto ilman kopiointia. Estä ristiriitainen ohjaus, loputtomat tapahtumasilmukat ja toistuvat laukaisut. Tauko ja aikahaku deterministisiä.

## PLACE04: tallennus ja julkaisu
Kartta, geometria, instanssien muunnokset, aikajana, tapahtumaketjut ja hahmot yhdessä. Huolto ja muut projektit erillään. Käytä eristettyä preview-tallennusta kunnes tuotantoavaimet on kartoitettu. Säilytä hyväksytty 120 s esitys vertailuna; käyttäjä ei vaadi sen uutta käyttövalidointia muuttumattomana.
Testit: sijoitus/peruutus, muunnokset, kaksi instanssia, maastokontakti, omistuksen siirto, tapahtumasilmukat, tauko/haku, tallennus/palautus, mobiilivalikot. Fyysinen Galaxy A16 erikseen.
Pienet tekniset palautuspisteet, suuret toiminnalliset kokonaisuudet. Ei uusia sivustoja. Nykyisen loppukäyttäjäjulkaisun korjaukset pidetään erillisenä julkaisurajana.

## ACTOR02 / maastovalinta
Kymmenen pupun seikkailun oletus on olemassa oleva kuiva maasto (terrain02). Käytä nykyistä maastovalintaa, ei rinnakkaista karttamoottoria. Maaston vaihto säilyttää hahmojen tunnisteet, ryhmät, esitysinstanssit, tapahtumaketjut ja aikajanan. Sovita maahan sidotut sijainnit uuteen pintaan, säilytä lentokorkeuden suhteellinen poikkeama. Tarkista kulkureitit ja kiinnityspisteet; epäkelpo sijoitus vaatii korjauksen ennen käynnistystä. Peruuttaminen säilyttää alkuperäisen maailman. Etusivun käynnistys käyttää kuivaa maastoa oletuksena. Testaa myös toinen maasto ja paluu alkuperäiseen. Ei vielä toteutettu käyttöliittymään.
