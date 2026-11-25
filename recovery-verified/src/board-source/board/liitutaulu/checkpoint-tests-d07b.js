/* D07b. Manual mobile verification; no default PASS state. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07b',profiles:{D07b:{tests:[
{id:'draw',fi:'Piirrä 3D-reitti ja valitse Seuraa reittiä',en:'Draw an XYZ route and select Follow route',action:'route'},
{id:'motion',fi:'Lohikäärme kulkee omaa reittiä todellista matkaa pitkin',en:'Dragon follows user route at uniform arc-length speed',action:'route'},
{id:'layers',fi:'Siivet ja tulensyöksy toimivat reittiä seurattaessa',en:'Wings and fire breath work while following route',action:'examples'},
{id:'fire',fi:'Tulen syntypiste liikkuu lohikäärmeen suun mukana',en:'Fire spawns at the dragon mouth on the chosen route',action:'examples'},
{id:'seek',fi:'Aikahaku 0 → 12 → 5 → 12 tuottaa saman paikan',en:'Seek 0 → 12 → 5 → 12 repeats the same position',action:'tracks'},
{id:'cat',fi:'Jänö voi seurata omaa reittiä yhtä aikaa lohikäärmeen kanssa',en:'Rabbit has an independent route alongside the dragon',action:'route'},
{id:'restore',fi:'Reittivalinta ja kesto säilyvät sivun avaamisen jälkeen',en:'Route selection and duration survive reload',action:'route'},
{id:'legacy',fi:'Poista reitin seuraaminen: D06c-lento ja laskeutuminen palaavat',en:'Disable Follow route to restore original D06c flight and landing',action:'route'}
]}}});