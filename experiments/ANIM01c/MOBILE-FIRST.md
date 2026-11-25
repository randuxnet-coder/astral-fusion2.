# ANIM01c — puhelin ensin
Sitova vaatimus 25.11.2026: kaikki uuden mallin niveltäminen, muokkaaminen, reitin/animaation tekeminen ja tallentaminen on voitava tehdä puhelimella samassa liitutaulun työtilassa, ilman turhaa valikoiden tai sivujen vaihtamista. Ei erillistä 2D-geometriaa tai uutta renderöijää.
- Hyödynnä nykyistä 3D-kanvasta, osavalintaa, pikapalkkia, aikajanaa ja kumoa-toimintoja. Älä korvaa toimivia työkaluja prototyypillä.
- Valitse osa/nivel koskettamalla. Säilytä valittu hahmo, nivel, kamera ja aika työkalua vaihdettaessa. Näytä vain niveltyypin tarvittavat säädöt, isot kosketuskohteet, sulkeutuva alapalkki.
- Yksi sormi muokkaa valittua niveltä; kahden sormen kameraliike keskeyttää muokkauseleen menettämättä luonnosta. Kun kameraele päättyy, seuraavan yhden sormen vedon alku kalibroidaan uudelleen. Älä siirrä vanhaa vedon deltaa uuteen kameraan.
- Muutos esikatsellaan nykyisessä XYZ-näkymässä, hyväksy/kumoa/peruuta samassa tilassa. Ei pysyviä kirjoituksia keskeneräisellä eleellä.
- Moottoripyörä: jatkuva pyörän kierto, saranat, jousituksen liuku. Apina: XYZ-olkapää, saranat, tarttumisen ja hännän ketjut. Yksi yleinen käyttöliittymä, soveltuvat kanavat.
- Puhelintestit: pysty/vaaka, yksi ja kaksi sormea, sormen irtoaminen, pointercancel, valitun kohteen säilyminen, tallennus ja kumoaminen, reitit, animaatioiden toisto, vanha hai ja taikuri. Automaattinen kosketustesti ei ole Galaxy A16 -vahvistus.
Tämä vaihe on eristetty laskenta- ja tilakoneprototyyppi; ei vielä DOM/pointer-integraatiota tai mobiilikäyttöliittymää. Nykyisessä D07f-ohjauksessa toinen pointerdown keskeyttää nauhoituksen; sitä ei muuteta ilman erillistä yhteensopivuustestiä.
