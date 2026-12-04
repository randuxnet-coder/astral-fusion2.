/* Manual checkpoint tests only: never auto-mark a phone test passed. */
window.AstralCheckpointTests=Object.freeze({
 version:1,active:'D06b',profiles:{D06b:{tests:[
  {id:'houses',fi:'Kaupunki aukeaa tallennuksesta ja jänö kiertää nuotiota',en:'The city reopens and the rabbit hops around the campfire',action:'actors'},
  {id:'campfire',fi:'Nuotio näkyy uutena 3D-kohteena samassa kankaassa',en:'Campfire appears in the original 3D canvas',action:'examples'},
  {id:'ignite',fi:'Tuli sytyttää nuotion vain oikeasta 3D-osumasta',en:'Real XYZ fire contact ignites campfire',action:'examples'},
  {id:'seek',fi:'Suora aikahyppy ja takaisinkelaus antavat saman tilan',en:'Seeking and rewinding give the same state',action:'examples'},
  {id:'place',fi:'Nuotion veto, syvyys, magneetti ja kumoaminen',en:'Campfire drag, depth, magnet and undo',action:'examples'},
  {id:'miss',fi:'Ohittava tuli ei sytytä nuotiota',en:'A flame missing the campfire does not ignite it',action:'examples'},
  {id:'separate',fi:'Kissan Kävele-raita pysyy erillisenä',en:'Cat Walk track remains independent',action:'tracks'},
  {id:'restore',fi:'Piirrä-paluu ja Räjäytys nollaavat nuotion tilapäistilan',en:'Draw and Explosion clear temporary campfire',action:'explode'}
 ]}}});