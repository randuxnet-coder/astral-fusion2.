/* Astral D08d manual acceptance. Code PASS does not imply visual/mobile PASS. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08d',profiles:{D08d:{tests:[
{id:'door',fi:'Taikuri kävelee oikean oviaukon läpi eikä seinän läpi',en:'Magician walks through actual door, not a wall',action:'circus'},
{id:'headroom',fi:'Taikuri ja hattu mahtuvat teltan oviaukosta',en:'Magician and hat fit under the doorway lintel',action:'circus'},
{id:'together',fi:'Hattu ja pupu seuraavat taikuria kävelyn aikana',en:'Hat and rabbit stay parented during the walk',action:'circus'},
{id:'audience',fi:'Kolme muokattavaa 3D-katsojaa näkyy teltassa',en:'Three editable 3D spectators are visible',action:'circus'},
{id:'burn',fi:'Lohikäärme luo kattoaukon vasta palotapahtumassa',en:'Dragon burns a roof opening at the event',action:'circus'},
{id:'pigeons',fi:'Kolme kyyhkyä lentää ulos yksi kerrallaan reiästä',en:'Three pigeons leave through the hole in sequence',action:'circus'},
{id:'arrival',fi:'Lohikäärmeen jalat osuvat maahan taikurin vieressä',en:'Dragon feet touch down beside the magician',action:'circus'},
{id:'rabbit',fi:'Pupu ei loiki hatussa eikä lennä omalla voimallaan',en:'Rabbit neither hops inside the hat nor flies',action:'circus'},
{id:'seek',fi:'Aikahypyt 12, 20, 23, 30 ja 38 s palauttavat kohtauksen',en:'Seeking to 12, 20, 23, 30 and 38s reconstructs scene',action:'sequence'},
{id:'save',fi:'Yleisö, hahmot ja aikajana säilyvät uudelleenavauksessa',en:'Audience, actors and timeline restore on reopen',action:'circus'},
{id:'regression',fi:'Reaktori, Tarot, magneetit, siivet ja 3D-piirto säilyvät',en:'Reactor, Tarot, magnets, wings and drawing remain',action:'test'}
]}}});