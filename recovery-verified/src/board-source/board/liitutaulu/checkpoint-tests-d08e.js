/* ASTRAL D08e phone acceptance: separate app tests from physical touch validation. */
window.AstralCheckpointTests=Object.freeze({version:1,active:'D08e',profiles:{D08e:{tests:[
{id:'camera',fi:'📷 Kamera-tila avautuu 3D-piirrossa ilman uutta kangasta',en:'Camera mode opens in 3D drawing with no extra canvas',action:'draw'},
{id:'door',fi:'Sisään kulkee teltan oikean oviaukon kautta',en:'Enter passes through the actual tent door',action:'circus'},
{id:'inside',fi:'Kamera on todella teltan sisätilassa, ei vain zoomattu ulkopuolelta',en:'Camera physically inside tent instead of external zoom',action:'circus'},
{id:'walls',fi:'Eteen ei päästä ehjän sivuseinän läpi',en:'Forward movement cannot cross solid canvas',action:'circus'},
{id:'outside',fi:'Ulos palauttaa kameran teltan eteen oven kautta',en:'Exit returns through actual doorway',action:'circus'},
{id:'orbit',fi:'Sormella katselu toimii myös sisällä ja kamera pysyy paikallaan',en:'Touch look works inside without changing camera world position',action:'circus'},
{id:'pinch',fi:'Kahdella sormella voi liikkua eteen ja taakse',en:'Pinch moves through world in camera mode',action:'circus'},
{id:'drawing',fi:'Piirrä palauttaa viivanpiirron eikä tee vahingossa vetoja kameratilan aikana',en:'Draw works again without accidental strokes in camera mode',action:'draw'},
{id:'reset',fi:'Palauta näkymä palauttaa vanhan vapaan kameran',en:'Reset view restores original orbit',action:'draw'},
{id:'regression',fi:'Taikuri, hattu, pupu, kyyhkyt, magneetit ja aikajana toimivat edelleen',en:'Magician, rabbit, pigeon, magnetic and animation modules remain',action:'test'}
]}}});