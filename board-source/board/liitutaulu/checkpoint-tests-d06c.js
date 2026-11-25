/* Manual checkpoint tests. No test is automatically marked as passed on Android. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D06c',profiles:{D06c:{tests:[
 {id:'flight',fi:'Lohikäärme kiertää kaupunkia ennen nuotiota',en:'Dragon circles the city before reaching the fire',action:'actors'},
 {id:'legs',fi:'Lennossa jalat ovat lähellä vartaloa; laskussa tassut tulevat ensin',en:'Legs tuck during flight and paws reach the floor first',action:'actors'},
 {id:'land',fi:'Laskeutuessa jalat pysyvät kiinni nivelissään ja tassut maassa',en:'Landing keeps leg joints connected and paws on the ground',action:'actors'},
 {id:'seek',fi:'Aikahaku 0 → 12 → 9 → 12 s palauttaa saman jalka-asennon',en:'Seek 0 → 12 → 9 → 12 s gives the same landing pose',action:'actors'},
 {id:'ignite',fi:'Tulensyöksy sytyttää nuotion vain XYZ-osumasta',en:'Fire breath ignites the campfire only on XYZ contact',action:'examples'},
 {id:'rabbit',fi:'Pienempi jänö loikkii nuotion ympärillä',en:'Smaller rabbit hops around the campfire',action:'actors'},
 {id:'objects',fi:'Talot ja nuotio säilyvät tallennuksessa',en:'Houses and campfire survive a scene reload',action:'actors'},
 {id:'drag',fi:'Sormiveto, magneetit ja paneelit toimivat puhelimella',en:'Touch drag, magnets and panels work on phone',action:'examples'}
]}}});