# OBS-XYZ01 — Kadonneet lukulasit

Hyväksytty kuvitus on visuaalinen tavoite. Neljän kuvakulman referenssi on taiteellinen, ei kalibroitu fotogrammetriamittaus. Tämä ensimmäinen vaihe on aito Astralin natiivi XYZ-geometriaprototyyppi, ei fotorealistinen rekonstruktio. Taikurin kasvojen, vaatteiden ja turkin/skaalojen tarkka mallinnus sekä teksturoidun WebGL-pinnan materiaalit ovat vielä avoinna.

- Olemassa oleva liitutaulun moottori, yksi WebGL-konteksti ja natiivi tallennusformaatti.
- Kohtaus: 285 osaa, 12 ryhmää, 8184 pistettä, 15276 kolmioita fanitriangulaatiolla.
- Kevyt prototyyppi: mobiilille 0.9 megapikselin rasterikatto, antialiasointi pois vain koetilassa, tarkistettu topologiavälimuisti ja GPU-puskurin yläraja. Kontekstihävikin alkuperäinen palautus säilyy.
- Kokeilu eristetty omaan välilehtikohtaiseen tallennustilaan; tavallinen taulu ja reaktori eivät muutu. Tuotantoa ei ylennetä ennen selain- ja Galaxy A16 -testiä.
- Pääsivun ja observatorion linkki; ei uutta erillistä sovellusta. Hahmojen niveltäminen ja korkean tarkkuuden tekstuurit eivät kuulu tähän geometriavälivaiheeseen.

Palautuspiste: ac9330db5e268c8c4df820cc020690ace95ab244. ASTRAL-SEIKKAILU01 jätetään koskemattomaksi.
