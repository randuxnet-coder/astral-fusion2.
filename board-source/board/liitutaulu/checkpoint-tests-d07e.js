/* D07e phone checks cannot be approved merely by a build or opening the page. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07e',profiles:{D07e:{tests:[
 {id:'grab',fi:'Leiki: hahmoon tarttuminen aloittaa liikkeen ilman piirtojälkiä',en:'Play: grabbing character captures movement without freehand strokes',action:'play'},
 {id:'replay',fi:'Vapauta sormi: liike tallentuu samaksi muokattavaksi 3D-reitiksi',en:'Release: movement saves as the same editable 3D route',action:'route'},
 {id:'timing',fi:'Liikkeen nopeuserot säilyvät ajastetuissa reittipisteissä',en:'Captured speed differences persist as timed route points',action:'route'},
 {id:'rabbit',fi:'Jänön tassut, ponnistus ja laskeutuminen toimivat reitillä',en:'Rabbit limbs and jumping still animate on captured path',action:'play'},
 {id:'other',fi:'Toinen hahmo ja sen animaatiokerrokset säilyvät muuttumattomina',en:'Other actors and their animation layers are not changed',action:'actors'},
 {id:'cancel',fi:'Keskeytys ei korvaa vanhoja polkuja',en:'Cancel does not overwrite existing paths',action:'play'},
 {id:'scene',fi:'Tallennus, aikahaku ja uudelleenavaus säilyttävät reitin ja sen ajan',en:'Scene reload and seek preserve route and timing',action:'tracks'},
 {id:'phone',fi:'Puhelimella voi piirtää, nauhoittaa ja käyttää tarkkoja työkaluja samassa kohtauksessa',en:'Phone supports draw, record and advanced tools in one scene',action:'play'}
]}}});