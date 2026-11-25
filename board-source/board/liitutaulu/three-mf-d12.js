/* ASTRAL D12a – 3MF core import into the existing XYZ scene, selection,
   transformations and the one existing cut slider. Browser-local files only.
   This module does not generate printer toolpaths or supports. */
(()=>{'use strict';
if(window.Astral3MFD12)return;
const MIME='application/vnd.ms-package.3dmanufacturing-3dmodel+xml';
const STORE='astral.3mf.archive.d12.',MAX_COMP=5*1024*1024,MAX_RAW=35*1024*1024;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const unitMM={micron:.001,millimeter:1,centimeter:10,inch:25.4,foot:304.8,meter:1000};
const cache=new Map();let loading=null,notice=null;
const math=(v,defaultValue=0)=>Number.isFinite(Number(v))?Number(v):defaultValue;
const error=msg=>{throw new Error(msg)};
const tag=(el,name)=>Array.from(el?.children||el?.childNodes||[]).filter(x=>x.nodeType===1&&(x.localName||x.nodeName.split(':').pop())===name);
const child=(el,name)=>tag(el,name)[0]||null;
const valid=p=>p&&p.length===3&&p.every(Number.isFinite);
function archiveSafety(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<22||bytes.byteLength>MAX_COMP)error('3MF-tiedoston koko ei kelpaa');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let e=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)
  if(view.getUint32(i,true)===0x06054b50){e=i;break;}
 if(e<0)error('ZIP-rakenne puuttuu');
 const count=view.getUint16(e+10,true),offset=view.getUint32(e+16,true);
 if(count<1||count>64||offset>=bytes.length)error('Liian monta ZIP-osaa');
 let cursor=offset,total=0;
 for(let i=0;i<count;i++){
  if(cursor+46>bytes.length||view.getUint32(cursor,true)!==0x02014b50)error('ZIP-hakemisto rikki');
  const raw=view.getUint32(cursor+24,true),nameSize=view.getUint16(cursor+28,true),
   extra=view.getUint16(cursor+30,true),comment=view.getUint16(cursor+32,true);
  if(raw===0xffffffff)error('ZIP64 ei vielä tuettu');
  total+=raw;if(total>MAX_RAW)error('3MF on liian suuri purettuna');
  cursor+=46+nameSize+extra+comment;
 }
 return{count,uncompressed:total};
}
function transform(v,str){
 if(!str)return v.slice();
 const t=str.trim().split(/\s+/).map(Number);
 if(t.length!==12||!t.every(Number.isFinite))error('Virheellinen 3MF-muunnos');
 return[
  v[0]*t[0]+v[1]*t[3]+v[2]*t[6]+t[9],
  v[0]*t[1]+v[1]*t[4]+v[2]*t[7]+t[10],
  v[0]*t[2]+v[1]*t[5]+v[2]*t[8]+t[11]];
}
function parseArchive(bytes){
 archiveSafety(bytes);
 const files=window.fflate?.unzipSync?.(bytes);
 if(!files)error('ZIP-lukija puuttuu');
 const name='3D/3dmodel.model',modelFile=files[name]||files['/'+name];
 if(!modelFile)error('3MF-perusmallia ei löydy');
 const xml=new TextDecoder('utf-8',{fatal:true}).decode(modelFile);
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))error('XML-entiteettejä ei hyväksytä');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)error('Virheellinen 3MF XML');
 const root=doc.documentElement;
 if(root.localName!=='model')error('3MF-malli puuttuu');
 const unit=root.getAttribute('unit')||'millimeter',mm=unitMM[unit];
 if(!mm)error('Tuntematon 3MF-mittayksikkö');
 const resources=child(root,'resources'),build=child(root,'build');
 if(!resources||!build)error('3MF-resurssit tai kokoonpano puuttuvat');
 const meshMap=new Map();
 for(const object of tag(resources,'object')){
  const id=object.getAttribute('id'),mesh=child(object,'mesh');
  if(!id||meshMap.has(id))error('3MF-objektitunniste virheellinen');
  if(!mesh)error('Komponenttihierarkia odottaa myöhempää 3MF-tukea');
  const vs=tag(child(mesh,'vertices'),'vertex').map(el=>[
   math(el.getAttribute('x'),NaN),math(el.getAttribute('y'),NaN),math(el.getAttribute('z'),NaN)]);
  const ts=tag(child(mesh,'triangles'),'triangle').map(el=>[
   Number(el.getAttribute('v1')),Number(el.getAttribute('v2')),Number(el.getAttribute('v3'))]);
  if(vs.length<3||ts.length<1||vs.length>70000||ts.length>40000||
    !vs.every(valid)||!ts.every(t=>t.every(i=>Number.isInteger(i)&&i>=0&&i<vs.length)))
   error('3MF-verkon koko tai kolmiot virheellisiä');
  meshMap.set(id,{id,name:(object.getAttribute('name')||'Osa '+id).slice(0,80),vertices:vs,triangles:ts});
 }
 const items=tag(build,'item');
 if(items.length<1||items.length>40)error('3MF-osia on liikaa');
 const parts=[];let triangles=0;
 for(const [i,item] of items.entries()){
  const src=meshMap.get(item.getAttribute('objectid'));if(!src)error('3MF-kokoonpanosta puuttuu osa');
  triangles+=src.triangles.length;
  if(triangles>45000)error('3MF:n kokonaiskolmiomäärä ylittää esikatselurajan');
  const xyz=src.vertices.map(v=>{
   const p=transform(v,item.getAttribute('transform'));
   return[p[0]*mm,p[2]*mm,-p[1]*mm];  // 3MF Z-up to Astral Y-up, right-handed.
  });
  parts.push({id:'item-'+i,sourceId:src.id,name:src.name,xyz,triangles:src.triangles,
   mm,units:unit});
 }
 if(!parts.length)error('Tyhjä 3MF');
 const mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity];
 for(const part of parts)for(const p of part.xyz)for(let i=0;i<3;i++){
  mins[i]=Math.min(mins[i],p[i]);maxs[i]=Math.max(maxs[i],p[i]);
 }
 const spans=mins.map((m,i)=>maxs[i]-m),span=Math.max(...spans);
 if(!Number.isFinite(span)||span<.0001)error('3MF-mitan lukeminen epäonnistui');
 const origin=mins.map((v,i)=>(v+maxs[i])/2),scale=1.7/span;
 for(const part of parts){
  part.xyz=part.xyz.map(p=>p.map((v,i)=>(v-origin[i])*scale));
  const low=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of part.xyz)for(let i=0;i<3;i++){low[i]=Math.min(low[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
  part.center=low.map((x,i)=>(x+hi[i])/2);
  part.radius=low.map((x,i)=>Math.max(.025,(hi[i]-x)/2));
 }
 return{parts,unit,dimensionsMM:spans.map(v=>Math.round(v*100)/100),triangles,bytes:bytes.length,scale};
}
function toBase64(bytes){
 let out='';for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(out);
}
function fromBase64(str){
 const raw=atob(str),array=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)array[i]=raw.charCodeAt(i);
 return array;
}
function ensureZip(){
 if(window.fflate?.unzipSync)return Promise.resolve();
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='./vendor/fflate-0.8.3.umd.js';s.async=true;
  s.onload=()=>window.fflate?.unzipSync?resolve():reject(new Error('ZIP-lukija ei latautunut'));
  s.onerror=()=>reject(new Error('ZIP-kirjaston verkkolataus epäonnistui'));
  document.head.append(s);
 });
 return loading;
}
const editor=()=>window.Astral3MFEditorD12;
function message(fi,en){if(notice)notice.textContent=tr(fi,en||fi);}
function showNotice(el){notice=el;}
function asProxy(part,key,index,planeId){
 const c=part.center,r=part.radius;
 return{plane:planeId,shape:'3mf-mesh',name:part.name,actorName:part.name,
  sourceId:'3mf-'+key+'-'+index,points:[c.slice(),
    [c[0]+r[0],c[1],c[2]],[c[0],c[1]+r[1],c[2]],[c[0],c[1],c[2]+r[2]]],
  edges:[],color:'#d7d9b7',width:.002,
  _3mf:{key,part:index,unit:part.unit,mm:part.mm}};
}
const tri=(a,b,c,color)=>({v:[a,b,c],c:color});
function clip(poly,limit){
 const result=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],insideA=a[1]>=limit,insideB=b[1]>=limit;
  if(insideA)result.push(a);
  if(insideA!==insideB){
   const t=(limit-a[1])/(b[1]-a[1]);
   result.push(a.map((v,k)=>v+(b[k]-v)*t));
  }
 }
 return result;
}
const palette=[[.87,.67,.36],[.46,.76,.91],[.73,.62,.86],[.96,.56,.40]];
function projector(part,s){
 if(!s?.points||s.points.length!==4)return null;
 const [c,bx,by,bz]=s.points;
 if(![c,bx,by,bz].every(valid))return null;
 const bxv=bx.map((v,i)=>v-c[i]),byv=by.map((v,i)=>v-c[i]),bzv=bz.map((v,i)=>v-c[i]);
 return v=>{
  const fx=(v[0]-part.center[0])/part.radius[0],
   fy=(v[1]-part.center[1])/part.radius[1],fz=(v[2]-part.center[2])/part.radius[2];
  return c.map((q,i)=>q+fx*bxv[i]+fy*byv[i]+fz*bzv[i]);
 };
}
function libraryRecords(model,key){
 return model.parts.map((part,i)=>{
  const pos=new Float64Array(part.triangles.length*9);let ptr=0;
  for(const t of part.triangles)for(const index of t){const v=part.xyz[index];
   for(const n of [v[0],-v[2],v[1]])pos[ptr++]=n/model.scale;}
  return{schema:'ASTRAL_REACTOR_PART_V1',key:'3mf:'+key+':'+i,
   id:'3MF-'+(i+1),label:'3MF · '+part.name,group:'3MF',complete:true,
   sourceUnit:'millimeter',mmPerWorldUnit:1,
   originalWorldTransform:'3mf-normalized-origin',from3mf:{key,part:i},
   sourceTriangles:part.triangles.length,copiedTriangles:part.triangles.length,
   sourceMeshCount:1,meshCount:1,
   meshes:[{id:'3mf-mesh-'+i,positions:pos,triangleCount:part.triangles.length,sourceTriangleCount:part.triangles.length}],
   importedAt:Date.now()};
 });
}
function printPart(base,strokes){
 const ref=base?.from3mf;
 if(!ref)return base;
 const part=cache.get(ref.key)?.parts?.[ref.part];
 const stub=strokes.find(s=>s?._3mf?.key===ref.key&&s?._3mf?.part===ref.part);
 if(!part||!stub)return base;
 const f=projector(part,stub);if(!f)return base;
 const pos=new Float64Array(part.triangles.length*9);let ptr=0;
 const k=cache.get(ref.key).scale;
 for(const t of part.triangles)for(const index of t){const v=f(part.xyz[index]);
  for(const n of [v[0],-v[2],v[1]])pos[ptr++]=n/k;}
 return {...base,meshes:[{...base.meshes[0],positions:pos}]};
}
function scenePreview(part,strokes){
 const key=part?.supportFor;
 if(typeof key!=='string'||!key.startsWith('3mf:'))return part;
 const base=strokes.find(s=>s?._3mf&&'3mf:'+s._3mf.key+':'+s._3mf.part===key);
 const ref=base?._3mf,model=cache.get(ref?.key),mesh=model?.parts?.[ref?.part];
 if(!mesh)return part;
 const map=projector(mesh,base);if(!map)return part;
 const fromPrinter=(x,y,z)=>map([x*model.scale,z*model.scale,-y*model.scale]);
 const meshes=(part.meshes||[]).map(src=>{
  const old=src.positions,out=new Float64Array(old.length);
  for(let i=0;i<old.length;i+=3){
   const v=fromPrinter(old[i],old[i+1],old[i+2]);
   out[i]=v[0];out[i+1]=v[1];out[i+2]=v[2];
  }
  return {...src,positions:out};
 });
 return {...part,meshes};
}
function geometry(strokes,cutPercent=0,selected=-1){
 const material=[];
 for(const [idx,s] of strokes.entries()){
  const metadata=s._3mf;
  if(!metadata)continue;
  const part=cache.get(metadata.key)?.parts?.[metadata.part];
  if(!part)continue;
  const f=projector(part,s);if(!f)continue;
  const xs=part.xyz.map(f);
  const yMax=Math.max(...xs.map(p=>p[1])),yMin=Math.min(...xs.map(p=>p[1]));
  const level=Number(cutPercent)||0;
  const limit=level>0?yMin+(yMax-yMin)*Math.min(level,99.999)/100:-Infinity;
  const color=selected===idx?[1,.89,.37]:palette[metadata.part%palette.length];
  for(const t of part.triangles){
   const q=level>0?clip(t.map(i=>xs[i]),limit):t.map(i=>xs[i]);
   for(let i=1;i<q.length-1;i++)material.push(tri(q[0],q[i],q[i+1],color));
  }
 }
 return material;
}
async function importFile(file){
 try{
  if(!file||!(/\.3mf$/i.test(file.name)))error('Valitse .3mf-tiedosto');
  message('Luetaan 3MF…');
  if(file.size>MAX_COMP)error('Tiedosto ylittää 5 Mt:n rajan');
  await ensureZip();
  const bytes=new Uint8Array(await file.arrayBuffer());
  const model=parseArchive(bytes);
  if(!editor()?.addParts)error('Astralin 3D-työpöytä ei ole avoinna');
  const key=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));
  const proxies=model.parts.map((p,i)=>asProxy(p,key,i,editor().planeId()));
  const storageKey=STORE+key;
  try{localStorage.setItem(storageKey,toBase64(bytes));}catch(_){error('Paikallinen tallennustila ei riitä 3MF-tiedostolle');}
  cache.set(key,model);
  try{
   if(editor().count()+proxies.length>2048)error('3D-työpöydän kapasiteetti ei riitä');
   if(!window.AstralPrintLibraryD12?.importParts)
    error('Astralin yhteinen tulostusosakirjasto ei ole käytettävissä');
   await window.AstralPrintLibraryD12.importParts(libraryRecords(model,key));
   if(!editor().addParts(proxies))error('3D-työpöydän kapasiteetti ei riitä');
  }catch(err){localStorage.removeItem(storageKey);cache.delete(key);throw err;}
  message('Tuotu '+model.parts.length+' osaa · '+model.triangles+' kolmiota · '+model.dimensionsMM.join('×')+' mm');
  return{ok:true,key,parts:model.parts.length,triangles:model.triangles,dimensionsMM:model.dimensionsMM};
 }catch(err){message('3MF-tuonti epäonnistui: '+err.message);return{ok:false,error:err.message};}
}
async function example(){
 try{
  const response=await fetch('./palapeli/3MF/00_Sovituskoe.3mf',{cache:'no-store'});
  if(!response.ok)error('Esimerkkimallia ei voi ladata: HTTP '+response.status);
  const data=await response.arrayBuffer();
  return importFile({name:'00_Sovituskoe.3mf',size:data.byteLength,arrayBuffer:async()=>data});
 }catch(err){
  message('3MF-esimerkin avaus epäonnistui: '+err.message);
  return {ok:false,error:err.message};
 }
}
async function hydrate(){
 const stubs=editor()?.proxies?.()||[];
 const keys=[...new Set(stubs.map(x=>x._3mf?.key).filter(Boolean))];
 if(!keys.length)return{loaded:0};
 try{await ensureZip();}catch(e){message('3MF-kirjasto ei lataudu');return{loaded:0,error:e.message};}
 let loaded=0;
 for(const key of keys){
  if(cache.has(key))continue;
  const b64=localStorage.getItem(STORE+key);if(!b64)continue;
  try{cache.set(key,parseArchive(fromBase64(b64)));loaded++;}catch(e){console.warn('Astral 3MF:',e.message);}
 }
 if(loaded)editor()?.invalidate?.();
 return{loaded};
}
let initialized=false;
function init(){
 if(initialized)return;
 const ui=document.getElementById('astral-3d-canvas');if(!ui)return;
 initialized=true;
 void hydrate();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.Astral3MFD12=Object.freeze({
 version:'D12a',importFile,example,metric:s=>{
  const model=cache.get(s?._3mf?.key);
  return model?{mmPerWorldUnit:1/model.scale,unit:'mm',originalDimensions:model.dimensionsMM.slice()}:null;
 },parseArchive,archiveSafety,hydrate,polygons:geometry,libraryRecords,printPart,scenePreview,
 setNotice:showNotice,hasData:key=>cache.has(key),
 status:()=>({models:cache.size,parts:editor()?.proxies?.().length||0,storedModelKeys:Object.keys(localStorage).filter(k=>k.startsWith(STORE)).length}),
 testing:{transform,clip,asProxy}
});
})();
