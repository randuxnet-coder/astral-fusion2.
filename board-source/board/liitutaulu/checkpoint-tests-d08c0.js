/* D08c0 mobile checks are pending until the user physically tests the preview. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08c0',profiles:{D08c0:{tests:[
{id:'head',fi:'Hattu pysyy taikurin päässä tämän kääntyessä ja kävellessä',en:'Hat stays on magician head while moving',action:'magic'},
{id:'fall',fi:'Irrotettu hattu tai pupu putoaa lavan tasoon eikä sen läpi',en:'Released hat or rabbit falls onto ground',action:'magic'},
{id:'inside',fi:'Pupu ei loiki eikä kävele hatun sisällä',en:'Rabbit does not hop or walk inside hat',action:'sequence'},
{id:'seek',fi:'Aikahyppy 9, 15, 22 ja 30 sekuntiin näyttää samat tilat kuin toisto',en:'Seeking equals forward playback',action:'sequence'},
{id:'resume',fi:'Hatusta nostettu pupu voidaan animoida uudelleen',en:'Rabbit can animate after being released from hat',action:'sequence'},
{id:'old',fi:'Vanhat reitit, nivelanimaatiot, tulensyöksy ja magneetit säilyvät',en:'Legacy routes, joints, fire and magnets remain',action:'tracks'},
{id:'save',fi:'Painovoima, kiinnitys ja esityksen jaksot palautuvat uudelleenavauksessa',en:'Gravity, attachment and sections survive reopening',action:'magic'}
]}}});