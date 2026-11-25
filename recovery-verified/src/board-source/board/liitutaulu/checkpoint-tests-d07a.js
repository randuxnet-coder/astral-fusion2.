/* D07a: checks are manual, not automatic Android acceptance. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D07a',profiles:{D07a:{tests:[
{id:'city',fi:'D06c-kaupunki ja sen animaatio säilyvät',en:'D06c city and its animation remain intact',action:'actors'},
{id:'create',fi:'Valitulle hahmolle saa luotua 3D-reitin',en:'Create an XYZ route for the selected actor',action:'route'},
{id:'draw',fi:'Piirrä vapaa reitti sormella kankaan päällä',en:'Draw a free route on the canvas by touch',action:'route'},
{id:'depth',fi:'Muokkaa ohjauspisteen Z-syvyyttä ja käännä kameraa',en:'Change point Z depth and orbit the camera',action:'route'},
{id:'magnet',fi:'Kiinnitä ja irrota piste alku-/keski-/loppumagneetista',en:'Snap and detach a point from an XYZ magnet',action:'route'},
{id:'undo',fi:'Kumoa ja palauta pisteen muokkaus',en:'Undo and redo route editing',action:'route'},
{id:'saved',fi:'Reitti ja hahmokytkentä säilyvät latauksessa',en:'Route and actor binding survive reload',action:'route'},
{id:'separate',fi:'Reitin piirto ei muuta hahmon geometriaa tai lentoa',en:'Route drawing does not alter actor geometry or flight',action:'route'}
]}}});