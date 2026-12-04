/* User-verified phone test checklist. Code pass is separate from device approval. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07f',profiles:{D07f:{tests:[
 {id:'pick',fi:'Leiki: napauta korvaa tai tassua – kyseinen osa valitaan',en:'Play: touching ear or paw selects that part',action:'actors'},
 {id:'axis',fi:'Yhden osan kierto X, Y ja Z -suuntiin toimii',en:'A part can rotate on all X, Y and Z axes',action:'tracks'},
 {id:'edit',fi:'Nivelen liike näkyy ja on muokattavissa Aikajanalla',en:'Recorded joint movement can be edited on timeline',action:'tracks'},
 {id:'other',fi:'Muut hahmot ja muut nivelet eivät muutu',en:'Other actors and joints are untouched',action:'actors'},
 {id:'seek',fi:'Aikahyppy palauttaa täsmälleen saman nivelen asennon',en:'Seeking produces the same joint pose',action:'tracks'},
 {id:'cancel',fi:'Peruuta säilyttää aikaisemmat liikkeet',en:'Cancel preserves earlier recordings',action:'tracks'},
 {id:'save',fi:'Tallennus ja uudelleenavaus säilyttävät nivelen liikkeen',en:'Save and reopen preserves joint tracks',action:'tracks'},
 {id:'scene',fi:'Jänön loikka, lohikäärmeen tuli ja reitti toimivat samanaikaisesti',en:'Rabbit hops, dragon fire and route work together',action:'examples'}
]}}});