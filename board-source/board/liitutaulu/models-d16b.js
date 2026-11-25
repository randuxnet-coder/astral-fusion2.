/* ASTRAL D16B — Independent editable XYZ house objects. Uses AstralCity and AstralAnimationBridge. */
(()=>{'use strict';
if(window.AstralHouseObjectsD16B)return;
const FI=document.documentElement.lang!=='en';
const tr=(a,b)=>FI?a:b;
const STORE='astral.house.objects.d16b.v1';
const defs=[
{id:'cellar',category:'rooms',floor:'kellari',fi:'Kellari ja varasto',en:'Cellar and storage',dims:[1.15,.54,.90]},
{id:'garage',category:'rooms',floor:'kellari',fi:'Autotalli',en:'Garage',dims:[1.18,.58,1.04]},
{id:'sauna',category:'rooms',floor:'kellari',fi:'Saunahuone',en:'Sauna room',dims:[.79,.54,.70]},
{id:'washroom',category:'rooms',floor:'kellari',fi:'Pesuhuone',en:'Washroom',dims:[.70,.54,.70]},
{id:'wc-down',category:'rooms',floor:'keskikerros',fi:'Alakerran WC',en:'Downstairs toilet',dims:[.49,.50,.50]},
{id:'utility',category:'rooms',floor:'kellari',fi:'Kodinhoitohuone',en:'Utility room',dims:[.80,.53,.67]},
{id:'technical',category:'rooms',floor:'kellari',fi:'Tekninen tila',en:'Plant room',dims:[.70,.53,.60]},
{id:'hall',category:'rooms',floor:'keskikerros',fi:'Eteinen',en:'Entrance hall',dims:[.76,.54,.68]},
{id:'living',category:'rooms',floor:'keskikerros',fi:'Olohuone',en:'Living room',dims:[1.17,.54,1.04]},
{id:'kitchen',category:'rooms',floor:'keskikerros',fi:'Keittiö ja ruokailu',en:'Kitchen and dining',dims:[1.05,.54,.85]},
{id:'study',category:'rooms',floor:'keskikerros',fi:'Työhuone',en:'Study',dims:[.78,.54,.66]},
{id:'wc-up',category:'rooms',floor:'yläkerta',fi:'Yläkerran WC/kylpyhuone',en:'Upstairs bathroom',dims:[.65,.52,.58]},
{id:'bedroom',category:'rooms',floor:'yläkerta',fi:'Päämakuuhuone',en:'Main bedroom',dims:[.92,.52,.82]},
{id:'wardrobe-room',category:'rooms',floor:'yläkerta',fi:'Vaatehuone',en:'Walk-in wardrobe',dims:[.53,.52,.59]},
{id:'child-one',category:'rooms',floor:'yläkerta',fi:'Lastenhuone 1',en:'Child room 1',dims:[.75,.52,.69]},
{id:'child-two',category:'rooms',floor:'yläkerta',fi:'Lastenhuone 2',en:'Child room 2',dims:[.75,.52,.69]},
{id:'upper-landing',category:'rooms',floor:'yläkerta',fi:'Yläkerran aula',en:'Upper landing',dims:[.71,.52,.65]},
{id:'fridge',category:'equipment',fi:'Jääkaappi',en:'Fridge',dims:[.28,.61,.30],sockets:['sähkö','ovi','lattia']},
{id:'sink',category:'equipment',fi:'Lavuaari ja hana',en:'Sink and tap',dims:[.43,.31,.35],sockets:['kylmävesi','lämminvesi','viemäri','seinä']},
{id:'heater',category:'equipment',fi:'Kiuas',en:'Sauna heater',dims:[.27,.35,.27],sockets:['sähkö','ilmanvaihto','suoja-alue','lattia']},
{id:'benches',category:'equipment',fi:'Saunan lauteet',en:'Sauna benches',dims:[.74,.44,.62],sockets:['seinä','lattia']},
{id:'toilet',category:'equipment',fi:'WC-istuin',en:'Toilet',dims:[.30,.36,.39],sockets:['kylmävesi','viemäri','lattia']},
{id:'shower',category:'equipment',fi:'Suihku',en:'Shower',dims:[.40,.58,.37],sockets:['kylmävesi','lämminvesi','viemäri']},
{id:'washer',category:'equipment',fi:'Pesukone',en:'Washing machine',dims:[.34,.38,.36],sockets:['sähkö','kylmävesi','viemäri']},
{id:'cupboard',category:'equipment',fi:'Vaatekaappi',en:'Wardrobe cabinet',dims:[.54,.65,.38],sockets:['seinä','lattia']},
{id:'bed',category:'equipment',fi:'Sänky',en:'Bed',dims:[.68,.22,.84],sockets:['lattia']},
{id:'desk',category:'equipment',fi:'Työpöytä',en:'Desk',dims:[.62,.33,.35],sockets:['lattia']}
];
const byId=new Map(defs.map(d=>[d.id,d]));
let records=[];
try{const v=JSON.parse(localStorage.getItem(STORE)||'null');if(v?.schema==='astral.house.objects.d16b.v1'&&Array.isArray(v.objects))records=v.objects.filter(x=>typeof x?.actorId==='string'&&byId.has(x.type)).slice(-80)}catch(_){}
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify({schema:'astral.house.objects.d16b.v1',objects:records}))}catch(_){}};
const p=(x,y,z)=>[x,y,z];
const part=(name,pts,edges,color='#a7c4c0')=>({name,points:pts,edges,color,shape:'line'});
function wireBox(name,x,y,z,w,h,d,col){
 const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2;
 return part(name,[p(l,b,n),p(r,b,n),p(r,b,f),p(l,b,f),p(l,t,n),p(r,t,n),p(r,t,f),p(l,t,f)],
 [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],col);
}
function curve(name,vertices,col='#aecbd0',closed=false){
 return part(name,vertices,vertices.slice(1).map((_,i)=>[i,i+1]).concat(closed?[[vertices.length-1,0]]:[]),col);
}
function oval(name,x,y,z,rx,rz,col='#cddcdb',n=18){
 return curve(name,Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return p(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz)}),col,true);
}
function socketsFor(def){
 const [w,h,d]=def.dims;
 const base=[{name:'lattia',local:p(0,-h/2,0),kind:'support'}];
 if(def.category==='rooms')return base.concat([{name:'ovi',local:p(0,0,d/2),kind:'passage'},{name:'seinä',local:p(-w/2,0,0),kind:'wall'}]);
 const sockets=(def.sockets||[]).filter(x=>x!=='lattia');
 return base.concat(sockets.map((name,i)=>({name,kind:name==='viemäri'?'drain':name.includes('vesi')?'water':name==='sähkö'?'power':name==='suoja-alue'?'clearance':'connection',local:name==='viemäri'?p(0,-h/2,0):name==='ovi'?p(0,0,d/2):p((i%3-1)*w*.33,h*(i%2?.13:-.3),-d/2)})));
}
function build(def,origin=[0,0,0]){
 const [w,h,d]=def.dims,items=[];
 const put=x=>items.push(x),title=tr(def.fi,def.en);
 if(def.category==='rooms'){
  put(wireBox(title+' · '+tr('lattia','floor'),0,-h/2+.018,0,w,.03,d,'#b8a47c'));
  put(wireBox(title+' · '+tr('vasen seinä','left wall'),-w/2+.015,0,0,.03,h,d,'#729cae'));
  put(wireBox(title+' · '+tr('oikea seinä','right wall'),w/2-.015,0,0,.03,h,d,'#729cae'));
  put(wireBox(title+' · '+tr('takaseinä','rear wall'),0,0,-d/2+.015,w,h,.03,'#729cae'));
  put(curve(title+' · '+tr('oviaukko','door opening'),[p(-.12,-h/2,d/2),p(-.12,h*.34,d/2),p(.12,h*.34,d/2),p(.12,-h/2,d/2)],'#edcf8f'));
 } else if(def.id==='fridge'){
  put(wireBox(title+' · runko',0,0,0,w,h,d,'#c4dce3'));
  put(wireBox(title+' · ovi',0,0,d/2+.009,w*.93,h*.96,.012,'#dfeaf0'));
  put(curve(title+' · kahva',[p(w*.30,-h*.16,d/2+.03),p(w*.30,h*.17,d/2+.03)],'#9cbac7'));
  put(curve(title+' · saranat',[p(-w*.45,-h*.36,d/2+.02),p(-w*.45,h*.36,d/2+.02)],'#b5c9cd'));
 } else if(def.id==='sink'){
  put(wireBox(title+' · allaskaappi',0,-h*.22,0,w,h*.55,d,'#91aaba'));
  put(wireBox(title+' · reunus',0,h*.10,0,w,.025,d,'#dce7e5'));
  put(oval(title+' · allas',0,h*.12,0,w*.34,d*.31,'#e1eeef'));
  put(curve(title+' · hana',[p(-.05,h*.13,-d*.28),p(-.05,h*.47,-d*.28),p(.05,h*.53,-d*.28),p(.10,h*.32,-d*.21)],'#b9d5d8'));
  put(curve(title+' · poistoputki',[p(0,h*.11,0),p(0,-h*.45,0)],'#6b9ab8'));
 } else if(def.id==='heater'){
  put(wireBox(title+' · kiuasrunko',0,-h*.13,0,w,h*.75,d,'#99a1a9'));
  for(let i=0;i<4;i++)put(oval(title+' · kivi '+(i+1),(.5-i%2)*w*.26,h*.34,(i-1.5)*d*.15,w*.21,d*.20,'#767f83',10));
  put(wireBox(title+' · suojaetäisyyden havainne',0,0,0,w*1.7,h*1.4,d*1.7,'#dfb063'));
 } else if(def.id==='benches'){
  for(let tier=0;tier<2;tier++){
   const level=-h*.25+tier*h*.53,offset=tier?-.13:.12;
   for(let i=0;i<5;i++)put(wireBox(title+' · laude '+(tier+1)+' · '+(i+1),-w*.36+i*w*.18,level,offset,w*.17,.025,d*.42,'#c9a16a'));
   put(wireBox(title+' · jalusta '+(tier+1),0,level*.52,offset,w*.81,Math.max(.08,level+h*.32),.024,'#9d825c'));
  }
 } else if(def.id==='toilet'){
  put(oval(title+' · istuin',0,-h*.05,d*.13,w*.43,d*.35,'#e5f0e9'));
  put(wireBox(title+' · vesisäiliö',0,h*.24,-d*.32,w*.82,h*.37,d*.25,'#d8e8e2'));
  put(curve(title+' · viemärikaula',[p(0,-h*.05,0),p(0,-h*.5,0)],'#6f9ba7'));
 } else if(def.id==='shower'){
  put(curve(title+' · nousuputki',[p(-w*.34,-h*.5,-d*.25),p(-w*.34,h*.46,-d*.25),p(.08,h*.46,-d*.25)],'#7fb6c8'));
  put(oval(title+' · suihkusihti',.08,h*.39,-d*.25,w*.17,d*.14,'#b2d3d8'));
  put(oval(title+' · lattiakaivo',0,-h*.49,0,.06,.06,'#739ab0'));
 } else if(def.id==='washer'){
  put(wireBox(title+' · runko',0,0,0,w,h,d,'#bad3da'));
  put(oval(title+' · rumpu',0,0,d*.5+.008,w*.33,h*.32,'#7599aa'));
 } else if(def.id==='bed'){
  put(wireBox(title+' · patja',0,0,0,w,h*.55,d,'#b0adcb'));
  put(wireBox(title+' · pääty',0,h*.36,-d*.48,w,h*.70,.03,'#7b665b'));
 } else {
  put(wireBox(title+' · runko',0,0,0,w,h,d,'#bba684'));
  if(def.id==='cupboard')put(curve(title+' · kaapin ovet',[p(0,-h*.47,d*.52),p(0,h*.47,d*.52)],'#ebd09c'));
  if(def.id==='desk')put(wireBox(title+' · pöytälevy',0,h*.4,0,w,.045,d,'#997555'));
 }
 // World-space XYZ, same data type as Astral 3D lines and models.
 return items.map(obj=>({...obj,points:obj.points.map(q=>q.map((value,i)=>value+origin[i]))}));
}
function insert(id,placement='workspace'){
 const def=byId.get(id),bridge=window.AstralAnimationBridge;
 if(!def)return {ok:false,reason:'unknown-object'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return {ok:false,reason:'native-3d-unavailable'};
 if(!window.AstralBoard3D?.getStatus?.().active)return {ok:false,reason:'open-3d-first'};
 let origin=[0,0,0],parent=null;
 if(placement==='house'){
  const house=window.AstralWizardResidenceD15C;
  if(!house?.status?.().cityAvailable)return {ok:false,reason:'house-not-in-scene'};
  const at=house.scenePlacement?.();
  if(!at?.position)return {ok:false,reason:'house-unavailable'};
  origin=at.position.slice();
  parent=at.source;
 }else{
  // Each new independent object lands near workspace origin.
  const slot=records.length%6;
  origin=[(slot%3-1)*1.15,0,Math.floor(slot/3)*1.05];
 }
 try{
  const pieces=build(def,origin);
  const selection=bridge.insertCharacter(pieces,tr(def.fi,def.en));
  if(!selection?.id)return {ok:false,reason:'capacity-or-import'};
  const record={actorId:selection.id,type:def.id,category:def.category,floor:def.floor||null,parent,
   units:'astral-scenic-xyz',dimensions:def.dims.slice(),sockets:socketsFor(def),created:Date.now()};
  records.push(record);records=records.slice(-80);save();
  bridge.selectActor?.(selection.id);
  document.dispatchEvent(new CustomEvent('astral:d16b-added',{detail:{id:selection.id,type:def.id}}));
  return {ok:true,record,parts:pieces.length};
 }catch(error){return {ok:false,reason:String(error?.message||error)}}
}
function present(){
 const dock=document.getElementById('cz-3d-dock');
 if(!dock||document.getElementById('astral-d16b-launch'))return;
 const style=document.createElement('style');
 style.textContent='body:not(#astral-3d-active) #astral-d16b-launch{display:none!important}#astral-d16b-launch{min-height:40px;border:1px solid #c5a86e;border-radius:9px;background:#25455c;color:#ffecc2;padding:6px 10px;font:600 13px system-ui}#astral-d16b-dialog{width:min(94vw,470px);max-height:75dvh;margin:auto;background:#11283a;color:#f5e6c6;border:1px solid #caa968;border-radius:12px;padding:12px;overflow:auto}#astral-d16b-dialog::backdrop{background:#000a}#astral-d16b-dialog button,#astral-d16b-dialog select{font:13px system-ui;min-height:38px;border-radius:8px}#astral-d16b-dialog .astral-d16b-row{display:flex;gap:8px;align-items:center;border-bottom:1px solid #486074;padding:7px 0}#astral-d16b-dialog .astral-d16b-row button{margin-left:auto;flex-shrink:0;background:#33556e;color:#fff;border:1px solid #a9bfca;padding:0 12px}';
 document.head.append(style);
 const trigger=document.createElement('button');trigger.id='astral-d16b-launch';trigger.type='button';trigger.textContent=tr('🏠 Huoneet ja kalusteet','🏠 Rooms and furniture');
 dock.prepend(trigger);
 const dialog=document.createElement('dialog');dialog.id='astral-d16b-dialog';
 const title=document.createElement('h3');title.textContent=tr('3D-huone- ja kalustekirjasto','3D rooms and furniture library');title.style.margin='4px 0 8px';
 const info=document.createElement('p');info.textContent=tr('Lisää itsenäinen muokattava XYZ-objekti. Ryhmä-, piste-, nivel- ja magneettityökalut ovat Astralin omat. Liitännät ovat nimettyjä suunnittelupisteitä, eivät toimivia LVI- tai sähkökytkentöjä.','Add an independent editable XYZ object using Astral group, point, joint and magnet tools. Connection names describe intent, not operational services.');
 info.style.cssText='font:12px/1.4 system-ui;color:#d2dfeb';
 const category=document.createElement('select');
 for(const [value,fi,en] of [['rooms','Huoneet','Rooms'],['equipment','Kalusteet ja laitteet','Furniture and equipment']]){
  const opt=document.createElement('option');opt.value=value;opt.textContent=tr(fi,en);category.append(opt);
 }
 const place=document.createElement('select');
 for(const [value,fi,en] of [['workspace','Työpöydälle','On workspace'],['house','Taikurin taloon','Into wizard house']]){
  const opt=document.createElement('option');opt.value=value;opt.textContent=tr(fi,en);place.append(opt);
 }
 for(const el of [category,place])el.style.cssText='max-width:100%;background:#243e52;color:#fff;border:1px solid #819ab0;padding:6px;margin:0 6px 8px 0';
 const rows=document.createElement('div');rows.style.maxHeight='40dvh';rows.style.overflowY='auto';
 const message=document.createElement('p');message.style.cssText='min-height:20px;color:#eacb8a;font-size:12px';
 function redraw(){
  rows.replaceChildren();
  for(const def of defs.filter(x=>x.category===category.value)){
   const row=document.createElement('div');row.className='astral-d16b-row';
   const label=document.createElement('span');label.textContent=tr(def.fi,def.en)+(def.floor?' · '+def.floor:'');label.style.cssText='font:13px system-ui';
   const add=document.createElement('button');add.type='button';add.textContent=tr('Lisää 3D','Add 3D');
   add.onclick=()=>{
    const result=insert(def.id,place.value);
    message.textContent=result.ok
     ?tr('Lisätty muokattava 3D-objekti: ','Editable 3D object added: ')+tr(def.fi,def.en)+'. '+tr('Ryhmä/Ankkurit Astralin työkaluissa.','Use Astral Group/Anchors tools.')
     :tr('Lisäys ei onnistunut: ','Unable to add: ')+result.reason;
   };
   row.append(label,add);rows.append(row);
  }
 }
 category.onchange=redraw;redraw();
 const finish=document.createElement('button');finish.type='button';finish.textContent=tr('Sulje','Close');
 finish.style.cssText='padding:5px 14px;background:#314f64;color:#fff';
 finish.onclick=()=>dialog.close();
 dialog.append(title,info,category,place,rows,message,finish);document.body.append(dialog);
 trigger.onclick=()=>{redraw();dialog.showModal();};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',present,{once:true});else present();
window.AstralHouseObjectsD16B=Object.freeze({
 version:'D16B',defs:()=>defs.map(d=>({...d,dims:d.dims.slice()})),create:build,
 insert,records:()=>records.map(r=>JSON.parse(JSON.stringify(r))),
 socketTypes:id=>byId.has(id)?socketsFor(byId.get(id)).map(s=>({name:s.name,kind:s.kind,local:s.local.slice()})):[],
 status:()=>({modelCount:defs.length,roomCount:defs.filter(x=>x.category==='rooms').length,
 furnitureCount:defs.filter(x=>x.category==='equipment').length,instances:records.length})
});
})();