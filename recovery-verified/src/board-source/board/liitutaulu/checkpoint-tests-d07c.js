/* D07c: manual phone checks, not automatically approved by scripts. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07c',profiles:{D07c:{tests:[
 {id:'rabbit',fi:'Jänö ponnistaa, lentää ja joustaa joka pompulla',en:'Rabbit crouches, launches, flies and lands every hop',action:'actors'},
 {id:'feet',fi:'Takajalkojen reidet, sääret ja tassut liikkuvat nivelinä',en:'Rabbit thighs, shins and paws articulate',action:'tracks'},
 {id:'face',fi:'Pää, korvat ja etujalat reagoivat loikan vaiheeseen',en:'Head, ears and forelegs follow hop phases',action:'tracks'},
 {id:'route',fi:'Jänö seuraa piirrettyä reittiä ja loikkii samanaikaisesti',en:'Rabbit follows custom path while hopping',action:'tracks'},
 {id:'other',fi:'Tuodun XYZ-hahmon osille voi määrittää liikeroolit',en:'Imported XYZ characters can bind body-part roles',action:'tracks'},
 {id:'seek',fi:'Aikahypyt näyttävät saman nivelasennon',en:'Random timeline seeks restore identical joint poses',action:'tracks'},
 {id:'save',fi:'Sisäinen liike tallentuu ja avautuu uudelleen',en:'Internal animation settings persist after reopening',action:'tracks'},
 {id:'regression',fi:'Lohikäärmeen tuli, jalat, talot ja nuotio säilyvät',en:'Dragon fire, legs, houses and campfire remain intact',action:'examples'}
]}}});