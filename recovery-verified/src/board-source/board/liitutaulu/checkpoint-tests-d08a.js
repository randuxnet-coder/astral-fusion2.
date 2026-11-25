/* D08a manual tests: never infer handset approval from a Vercel build. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08a',profiles:{D08a:{tests:[
{id:'create',fi:'Taikuri, hattu ja pupu ilmestyvät erillisinä objekteina',en:'Magician, hat and rabbit are separate models',action:'models'},
{id:'hand',fi:'Hattu ja pupu seuraavat niille valittua kättä',en:'Hat and rabbit follow the selected hand',action:'tracks'},
{id:'hat',fi:'Pupu piiloutuu hattuun mutta sen XYZ-malli säilyy',en:'Rabbit hides in hat without deleting XYZ model',action:'tracks'},
{id:'out',fi:'Sama pupu voidaan ottaa näkyviin ja irrottaa',en:'Same rabbit reappears and can be released',action:'tracks'},
{id:'scale',fi:'Mittakaavan muuttaminen ei muuta muiden kokoja',en:'Scaling one model does not resize others',action:'tracks'},
{id:'save',fi:'Kiinnitykset säilyvät tallennettaessa ja uudelleen avattaessa',en:'Attachments survive saving and reopening',action:'tracks'},
{id:'cycles',fi:'Kiertävää ja itseensä kiinnittyvää liitosta ei synny',en:'No cyclic or self-attachments',action:'tracks'},
{id:'regression',fi:'Reitit, siipianimaatio, tulensyöksy ja magneetit toimivat',en:'Routes, wings, fire and magnets still function',action:'tracks'}
]}}});