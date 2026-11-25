/* Astral D14e · Existing composed animations are catalogued beside native clip presets.
   No copied clips, second player, alternate scene, or automatic regeneration. */
(()=>{'use strict';
if(window.AstralAnimationExamplesD14E)return;
const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
const SAMPLE=[
{id:'D06-dragon',fi:'Lohikäärmeen lento ja kaupunkikohtaus',en:'Dragon flight and city',api:'AstralDragonFlight',group:'city'},
{id:'D07-route',fi:'Vapaa liikerata ja eleiden tallennus',en:'Free motion path and gesture recording',api:'AstralRoutesD07a',group:'routes'},
{id:'D07-joints',fi:'Hahmon nivelet ja kävelyliikkeet',en:'Character joints and gait',api:'AstralJointD07f',group:'motion'},
{id:'D08d-circus',fi:'Sirkusesitys: taikuri, lohikäärme, kyyhkyt ja yleisö',en:'Circus: magician, dragon, pigeons and spectators',api:'AstralCircusShowD08d',group:'circus'},
{id:'D08f-rabbit',fi:'Pupun pelästyminen ja tunnelin kaivaminen',en:'Rabbit fright and tunnel digging',api:'AstralRabbitTunnelD08f',group:'rabbit'},
{id:'D09-hat',fi:'Taikurin hattu ja pupun temppu',en:'Magician hat and rabbit trick',api:'AstralHatInteractionD09',group:'circus'},
{id:'D10-rider',fi:'Taikuri lohikäärmeen selässä',en:'Magician riding the dragon',api:'AstralDragonRideD10',group:'circus'},
{id:'D11-juggling',fi:'Pupun jonglööraus ja painovoima',en:'Rabbit juggling and gravity',api:'AstralJugglingD11',group:'circus'},
{id:'D13a-home',fi:'Katsojan kotimatka ja pihatyöt',en:'Spectator walks home and sweeps',api:'AstralAudienceHomeD13',group:'circus'},
{id:'D13b-observer',fi:'Toinen katsoja seuraa taikuria',en:'Second spectator tracks magician',api:'AstralObserverD13B',group:'circus'},
{id:'D14d-tunnel',fi:'Kaivettu XYZ-tunneli ja kaivumassat',en:'Excavated XYZ tunnel and spoil',api:'AstralExcavationD14E',group:'rabbit'}
];
function catalog(){
 return SAMPLE.map(x=>({...x,available:!!window[x.api]}));
}
function render(parent,context={}){
 const d=document.createElement('details'),h=document.createElement('summary');
 h.textContent=tr('Kohtausesimerkit · kaikki toteutetut animaatiot','Scene examples · all implemented animations');d.append(h);
 const note=document.createElement('p');note.className='anim-note';
 note.textContent=tr(
 'Yllä näkyvät alkuperäiset liike-esiasetukset. Tässä ovat niitä laajemmat vanhoihin toteutuksiin viittaavat kohtaukset. Avaaminen käyttää alkuperäisiä työkaluja eikä kopioi tai korvaa animaatioita.',
 'Native motion presets are listed above. These larger scene examples link to original modules and controls; no duplicate animations are created.');
 d.append(note);
 for(const sample of catalog()){
  const row=document.createElement('div');row.className='anim-track';
  row.style.cssText='display:flex;gap:5px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:3px 0';
  const title=document.createElement('span');title.style.cssText='flex:1 1 160px;font-size:12px';
  title.textContent=tr(sample.fi,sample.en)+' · '+sample.id+(sample.available?'':' · '+tr('ei ladattu','not loaded'));
  row.append(title);
  const btn=document.createElement('button');btn.type='button';
  btn.textContent=sample.id==='D08f-rabbit'?tr('Lisää jakso','Add act'):tr('Avaa työkalut','Open tools');
  btn.disabled=!sample.available;
  btn.onclick=()=>{
   let ok=false;
   if(sample.group==='rabbit')ok=context.addRabbit?.()!==false;
   else if(sample.group==='routes')ok=context.showRoutes?.()!==false;
   else if(sample.group==='motion')ok=context.showMotion?.()!==false;
   else ok=context.showCircus?.()!==false;
   if(ok)context.notify?.(tr('Aiempi animaatio avattu Astralin omiin työkaluihin.','Existing animation opened in Astral native tools.'));
  };
  row.append(btn);d.append(row);
 }
 parent.append(d);return d;
}
window.AstralAnimationExamplesD14E=Object.freeze({version:'D14e',catalog,render});
})();
