/* ASTRAL D08c1 phone acceptance suite. Web/Node PASS is not a phone test. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08c1',profiles:{D08c1:{tests:[
{id:'tent',fi:'Sirkusteltta näkyy 3D:ssä ja ovi on avoin',en:'Tent has an open door and real 3D fabric',action:'circus'},
{id:'birds',fi:'Kolme kyyhkyä odottaa ehjässä teltassa',en:'Three pigeons wait inside the intact tent',action:'circus'},
{id:'hole',fi:'Lohikäärme polttaa näkyvän aukon telttakankaaseen',en:'Dragon burns a visible roof opening',action:'circus'},
{id:'exit',fi:'Kolme kyyhkyä lentää reiästä ulos eri aikaan',en:'Three pigeons fly through the opening one after another',action:'circus'},
{id:'backward',fi:'Aikahyppy ennen paloa sulkee reiän ja palauttaa kyyhkyt',en:'Seek before fire restores intact tent and waiting pigeons',action:'sequence'},
{id:'rabbit',fi:'Pupu voi loikkia, mutta sille ei voi asettaa lentoa',en:'Rabbit can hop but cannot be set to fly',action:'play'},
{id:'door',fi:'Taikurin kulkuaukko on erillään lohikäärmeen reiästä',en:'Magician door stays independent from dragon roof breach',action:'circus'},
{id:'dragon',fi:'Lohikäärme saapuu aukon kautta ja laskeutuu taikurin viereen',en:'Dragon flies through the roof opening and lands by the magician',action:'circus'},
{id:'save',fi:'Tallennus palauttaa teltan, kyyhkyt, reiän ja aikajanan',en:'Save/reopen restores tent, pigeons, hole and timeline',action:'circus'},
{id:'regression',fi:'Vanha pupun loikka, siivet, tuli ja magneetit säilyvät',en:'Existing rabbit hop, wings, fire and magnets still work',action:'test'}
]}}});