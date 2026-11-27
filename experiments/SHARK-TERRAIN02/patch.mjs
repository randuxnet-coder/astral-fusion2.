import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const d='dist/liitutaulu/',t=d+'terrain-d14b.js',p=d+'02cz-3d.js',h=d+'index.html';
let terrain=fs.readFileSync(t,'utf8'),native=fs.readFileSync(p,'utf8'),html=fs.readFileSync(h,'utf8');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,110));return s.replace(a,b)};
const guard="new URLSearchParams(location.search).get('terrain02')==='1'&&window.AstralPreviewStorageUI03b?.isolated===true";
// Normalize older combined links before any shark, placement or menu controller reads them.
function configureRabbitPreview() {
 const url=new URL(location.href);
 const q=url.searchParams;
 if(!location.hostname.endsWith('-randuxnet-4977.vercel.app')||q.get('rabbitLoad')!=='1'||
    !['25','50','100'].includes(q.get('actorCapacity')))return;
 for(const key of ['uiTest','sharkTest','placeTest','terrain02','seikkailu01'])q.delete(key);
 q.set('view','3d');
 q.set('tyhja','1');
 if(url.href!==location.href)history.replaceState(history.state,'',url.href);
 window.AstralRabbitTerrainMode=q.get('rabbitTerrain')==='original'?'original':'dry';
}
// Run the embedded bootstrap against preview and production URLs in CI.
for(const [host,query,mode] of [
 ['sample-randuxnet-4977.vercel.app','rabbitLoad=1&actorCapacity=25&sharkTest=1','dry'],
 ['sample-randuxnet-4977.vercel.app','rabbitLoad=1&actorCapacity=100&rabbitTerrain=original','original'],
 ['sample-randuxnet-4977.vercel.app','rabbitLoad=1&actorCapacity=1000',undefined],
 ['astral-fusion2-alfa.vercel.app','rabbitLoad=1&actorCapacity=25',undefined]
]){
 const location=new URL('https://'+host+'/liitutaulu/?'+query);
 const window={};
 let replacement;
 const history={replaceState(_state,_title,url){replacement=new URL(url)}};
 vm.runInNewContext('('+configureRabbitPreview.toString()+')()', {URL,location,window,history});
 assert.equal(window.AstralRabbitTerrainMode,mode);
 if(mode){
  assert.equal(replacement.searchParams.get('view'),'3d');
  assert.equal(replacement.searchParams.has('sharkTest'),false);
 }else assert.equal(replacement,undefined);
}
const setup='<script id="actor05b-preview">('+configureRabbitPreview.toString()+')();</script>';
html=once(html,'<script id="ui03-preview-storage">',setup+'<script id="ui03-preview-storage">');
const source=fs.readFileSync('experiments/SHARK-TERRAIN02/site.js','utf8');new vm.Script(source);
fs.writeFileSync(d+'dry-site02.js',source);
// Activate the original terrain editor on a new dry height-grid; no second renderer.
terrain=once(terrain,'function defaults(){',"const drySite02=()=>("+guard+"||(window.AstralRabbitTerrainMode==='dry'&&window.AstralPreviewStorageUI03b?.isolated===true));"+'\nfunction defaults(){\n if(drySite02()&&window.AstralDrySite02){return{version:1,heights:Array.from({length:N*N},(_,i)=>window.AstralDrySite02.elevation(...where(i))),lake:[3.3,3.22],lakeSize:[1.22,.99],island:[3.41,3.28],riverShift:0,brush:[0,0],radius:.72,strength:.16,visible:true,water:false,marker:false};}');
terrain=once(terrain,'function colorAt(h,x,z){','function colorAt(h,x,z){\n if(drySite02()&&window.AstralDrySite02)return window.AstralDrySite02.color(x,z,h);');
// Dry site uses the exact two triangles of each native terrain cell, not bilinear interpolation.
terrain=once(terrain,'return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;', 'if(drySite02()||(window.AstralRabbitTerrainMode&&window.AstralPreviewStorageUI03b?.isolated))return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);\n return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;');
const tag=html.match(/<script src="\.\/terrain-d14b\.js[^"]*" defer><\/script>/)?.[0];assert.ok(tag,'terrain script');
html=once(html,tag,'<script src="./dry-site02.js?v=DRY02" defer></script>'+tag);
// Separate tab-scoped storage from shark/menu test. Only approved preview hosts or localhost.
const storageGuard="['uiTest','sharkTest','placeTest'].every(k=>new URLSearchParams(location.search).get(k)==='1')";
html=once(html,storageGuard,'('+storageGuard+"||new URLSearchParams(location.search).get('terrain02')==='1'||!!window.AstralRabbitTerrainMode)");
html=once(html,"ns='__astral.ui03b.preview.v1:'","ns=new URLSearchParams(location.search).get('terrain02')==='1'?'__astral.drysite02.preview.v1:':window.AstralRabbitTerrainMode?'__astral.actor05b.'+window.AstralRabbitTerrainMode+'.'+new URLSearchParams(location.search).get('actorCapacity')+':':'__astral.ui03b.preview.v1:'");
// In this site generation the pool does not exist. Block the native shark entry point, not merely the button.
native=once(native,'function sh01Insert(){','function sh01Insert(){if('+guard+')return false;');
native=once(native,'function sh01Run(kind){','function sh01Run(kind){if('+guard+')return false;');
const boot=`
 if(${guard}){
  let dryReady=false,dryError=null;
  function dryFocus(){cameraStopTween();cameraFocus=[0,.30,-.30];cameraDistance=9.5;cameraEyePosition=null;cameraNavEnabled=false;cameraTravelActive=false;drawMode='turn';yaw=.17;pitch=.54;zoom=.78;schedule();return true;}
  function dryInsert(){
   if(!active||!loaded||dryReady)return false;
   if(strokes.length){dryReady=strokes.every(p=>p.libraryModel==='astral-dry-site02');if(!dryReady)dryError='existing-work-preserved';else dryFocus();return dryReady;}
   try{
    const terrain=window.AstralTerrainD14B,model=window.AstralDrySite02;
    if(!terrain||!model||terrain.status().water)throw Error('dry terrain required');
    const parts=model.parts(window.AstralLinkedGeometryB13C5.compute,window.AstralSkin.fit,terrain.sample,planeId);
    if(parts.length>2048)throw Error('object limit');
    remember();for(const p of parts){strokes.push(p);b13c7Attach(p);}selectedObject=-1;n3Id='';changed();n3Update();dryReady=true;dryFocus();return true;
   }catch(e){dryError=String(e.message||e);return false;}
  }
  window.AstralDrySiteNative02=Object.freeze({status:()=>({ready:dryReady,error:dryError,parts:strokes.filter(s=>s.libraryModel==='astral-dry-site02').length,total:strokes.length,water:window.AstralTerrainD14B?.status().water,model:window.AstralTerrainD14B?.exportData(),reference:strokes.find(s=>s.sourceId&&s.name==='Punainen mittausmerkkiehdokas')?.points?.map(p=>p.slice())||null}),focus:dryFocus});
  let attempts=0;const timer=setInterval(()=>{if(dryInsert()||dryError||++attempts>=100)clearInterval(timer);},150);
 }
`;
const initAnchors=["\n setTool('free');syncUI();updateObjects();","\n syncUI();updateObjects();"];
const initMatches=initAnchors.filter(anchor=>native.includes(anchor));
assert.equal(initMatches.length,1,'unique native initialization variant');
native=once(native,initMatches[0],initMatches[0]+boot);
for(const [file,data] of [[t,terrain],[p,native]]){new vm.Script(data);fs.writeFileSync(file,data);}
fs.writeFileSync(h,html);
console.log('DRYSITE02 native build integration prepared: dry height grid, native XYZ shapes and skin; preview only');
