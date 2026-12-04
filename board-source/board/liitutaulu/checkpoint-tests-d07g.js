/* D07g: manual phone observations remain unverified until user reports them. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07g',profiles:{D07g:{tests:[
 {id:'touch',fi:'Korva ja pieni tassu tarttuvat niiden näkyvästä viivasta',en:'Ears and paws pick from visible lines',action:'actors'},
 {id:'marker',fi:'Valitun nivelen keltainen 3D-merkki näkyy',en:'Selected joint has a yellow XYZ marker',action:'actors'},
 {id:'drag',fi:'Yhden sormen veto tallentaa nivelen liikeradan',en:'Single-finger drag records a joint',action:'actors'},
 {id:'undo',fi:'Kumoa palauttaa edellisen nivelen liikkeen',en:'Undo restores the previous joint motion',action:'tracks'},
 {id:'edit',fi:'Tarkat työkalut muuttavat avainruudun kulmaa ja aikaa',en:'Detailed editor changes key angle and time',action:'tracks'},
 {id:'regress',fi:'Lohikäärmeen tuli ja jänön loikat säilyvät',en:'Dragon fire and rabbit hops remain intact',action:'examples'},
 {id:'persist',fi:'Tallennus ja uudelleenavaaminen säilyttävät liikkeet',en:'Saved joint motion persists after reopening',action:'tracks'},
 {id:'camera',fi:'Kamera ei käänny vahingossa nivelen nauhoituksessa',en:'Camera does not rotate during joint capture',action:'actors'}
]}}});