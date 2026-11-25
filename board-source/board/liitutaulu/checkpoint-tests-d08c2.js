/* ASTRAL D08c2 mobile acceptance profile. A passing build is not a handset test. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08c2',profiles:{D08c2:{tests:[
{id:'circus',fi:'Sirkusteltta, ovi, lohikäärme ja kolme kyyhkyä näkyvät',en:'Tent, door, dragon and three pigeons appear',action:'circus'},
{id:'before',fi:'Ehjä telttakangas estää kyyhkyjen paon ja lohikäärmeen läpäisyn',en:'Intact fabric blocks pigeon exit and dragon entry',action:'circus'},
{id:'breach',fi:'Tulensyöksy avaa todellisen aukon ja kyyhkyt poistuvat yksi kerrallaan',en:'Fire opens a real passage and pigeons exit one at a time',action:'circus'},
{id:'ground',fi:'Lohikäärme osuu jaloillaan maahan taikurin viereen',en:'Dragon plants its feet beside the magician',action:'circus'},
{id:'gravity',fi:'Hattu pysyy päässä ja pupu ei hypi hatun sisällä',en:'Hat stays on head, rabbit stays quiet in hat',action:'magic'},
{id:'flight',fi:'Pupu voi loikkia mutta ei lentää',en:'Rabbit can hop but cannot fly',action:'play'},
{id:'seek',fi:'Takaisin kelatessa kangas sulkeutuu ja kyyhkyt palautuvat',en:'Seeking backwards repairs fabric and returns pigeons',action:'sequence'},
{id:'regression',fi:'Yksi WebGL-kangas, reitit, 3D-magneetit ja tulitehoste säilyvät',en:'One WebGL canvas, routes, XYZ magnets and fire effects remain',action:'test'}
]}}});