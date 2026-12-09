/* ASTRAL D14b — native XYZ terrain tools; single Astral renderer.
 * Terrain, rivers and lake are actual XYZ triangles, not backgrounds.
 * User edits use the same scene, local checkpoints and existing camera.
 * Ground collision, hydrodynamics, geotechnics and global maps are NOT simulated. */
(()=>{'use strict';
if(window.AstralTerrainD14B)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const KEY='astral.terrain.d14b.v1',N=25,SIZE=10,STEP=SIZE/(N-1),MIN=-.98,MAX=1.35;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=v=>Number.isFinite(v);
const gaussian=(x,z,cx,cz,sx,sz=sx)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2)*1.55);
const inRange=p=>Array.isArray(p)&&p.length===3&&p.every(finite);
const index=(ix,iz)=>iz*N+ix,where=i=>[-SIZE/2+(i%N)*STEP,-SIZE/2+Math.floor(i/N)*STEP];
const pad=where,indexOf=(x,z)=>index(Math.round(clamp((x+SIZE/2)/STEP,0,N-1)),Math.round(clamp((z+SIZE/2)/STEP,0,N-1)));
const color={land:[.30,.48,.31],hill:[.42,.49,.32],mountain:[.60,.57,.50],snow:[.81,.82,.77],river:[.21,.47,.69],lake:[.24,.49,.69],shore:[.64,.59,.42],marker:[1,.75,.24]};
function riverLine(z,shift=0){return -3.55+.17*Math.sin(z*.9)+shift}
function terrainDefault(){
 const values=[];
 for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){
  const [x,z]=where(index(ix,iz));
  let h=-.57
   +.68*gaussian(x,z,-3.3,-3.2,1.45)
   +.35*gaussian(x,z,-2.8,-2.0,1.95)
   +.49*gaussian(x,z,3.25,-3.3,1.55)
   +.26*gaussian(x,z,-1.8,3.5,1.65);
  // Existing tent and town rest on stable ground; slopes remain elsewhere.
  const plateau=1-.93*gaussian(x,z,1.20,-.75,2.15,2.1);
  h=-.57+(h+.57)*plateau;
  // Actual riverbed and island/lake basin, never just painted surfaces.
  const rv=Math.abs(x-riverLine(z));
  h-=.26*Math.max(0,1-rv/.28);
  const lakeDist=Math.hypot((x-3.30)/1.23,(z-3.22)/.99);
  if(lakeDist<1.20)h-=.36*(1-clamp((lakeDist-.55)/.65,0,1));
  const island=Math.hypot((x-3.41)/.22,(z-3.28)/.20);
  h+=.42*Math.max(0,1-island);
  values.push(+clamp(h,MIN,MAX).toFixed(5));
 }
 return values;
}
function defaults(){
 return{version:1,heights:terrainDefault(),lake:[3.3,3.22],
  lakeSize:[1.22,.99],island:[3.41,3.28],riverShift:0,
  brush:[-2.4,2.4],radius:.72,strength:.16,visible:true,water:true,marker:true};
}
let model=defaults(),history=[],future=[],mesh=null,lastChange='default';
function validModel(x){
 if(!x||x.version!==1||!Array.isArray(x.heights)||x.heights.length!==N*N)return false;
 if(x.heights.some(y=>!finite(y)||y<MIN||y>MAX))return false;
 if(!Array.isArray(x.lake)||x.lake.length!==2||x.lake.some(y=>!finite(y)||Math.abs(y)>5))return false;
 if(!Array.isArray(x.lakeSize)||x.lakeSize.length!==2||x.lakeSize.some(y=>!finite(y)||y<.3||y>2))return false;
 if(!Array.isArray(x.brush)||x.brush.length!==2||x.brush.some(y=>!finite(y)||Math.abs(y)>5))return false;
 if(!Array.isArray(x.island)||x.island.length!==2||x.island.some(y=>!finite(y)||Math.abs(y)>5))return false;
 return finite(x.riverShift)&&Math.abs(x.riverShift)<=1.6&&finite(x.radius)&&x.radius>=.15&&x.radius<=2.2&&
  finite(x.strength)&&x.strength>=.03&&x.strength<=.4&&typeof x.visible==='boolean'&&typeof x.water==='boolean';
}
function load(){
 try{const value=JSON.parse(localStorage.getItem(KEY)||'null');if(validModel(value))model=value;}
 catch(_){}
}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(model));return true}catch(_){return false}
}
function snapshot(){history.push(JSON.stringify(model));if(history.length>16)history.shift();future=[];}
function setModel(next,record=true){
 if(!validModel(next))return false;
 if(record)snapshot();
 model=JSON.parse(JSON.stringify(next));mesh=null;persist();
 window.AstralAnimationBridge?.invalidate?.();return true;
}
function coordinate(ix,iz){return[-SIZE/2+ix*STEP,model.heights[index(ix,iz)],-SIZE/2+iz*STEP]}
function sample(x,z){
 if(!finite(x)||!finite(z)||Math.abs(x)>SIZE/2||Math.abs(z)>SIZE/2)return null;
 const fx=clamp((x+SIZE/2)/STEP,0,N-1),fz=clamp((z+SIZE/2)/STEP,0,N-1);
 const ix=Math.min(N-2,Math.floor(fx)),iz=Math.min(N-2,Math.floor(fz)),u=fx-ix,v=fz-iz;
 const a=model.heights[index(ix,iz)],b=model.heights[index(ix+1,iz)],
  c=model.heights[index(ix,iz+1)],d=model.heights[index(ix+1,iz+1)];
 return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;
}
const face=(a,b,c,col)=>({v:[a,b,c],c:col});
function point(x,z,y=sample(x,z)){return[x,y??-.57,z]}
function colorAt(h,x,z){
 const palette=model.palette;
 if(palette){if(h>.42)return palette.high;if(h>.04)return palette.mid;if(h>-.42)return palette.low;return palette.base;}
 if(h>.30)return color.snow;
 if(h>-.06)return color.mountain;
 if(h>-.38)return color.hill;
 if(h<-.76)return color.shore;
 const r=.035*Math.sin(2.3*x+z);
 return[color.land[0]+r,color.land[1]+r,color.land[2]+r*.2];
}
/* ASTRAL D14d – the D08f rabbit digs THROUGH the existing D14c XYZ height surface.
   One growing circular opening, no extra ground canvas, no baked second terrain.
   The old D08f shaft, paw animation and tube remain the actual interior geometry. */
let d14dLastHoleKey='';
function d14dHole(){
 const tunn=window.AstralRabbitTunnelD08f;
 const s=tunn?.status?.(),mouth=tunn?.mouth?.();
 if(!s?.active||!finite(s.opening)||s.opening<.001||
   !inRange(mouth)||!finite(mouth[1]))return null;
 const x=mouth[0],z=mouth[2],radius=clamp(s.opening,0,.168);
 if(x<-SIZE/2+.4||x>SIZE/2-.4||z<-SIZE/2+.4||z>SIZE/2-.4)return null;
 const ix=Math.floor((x+SIZE/2)/STEP),iz=Math.floor((z+SIZE/2)/STEP);
 const ix0=Math.max(0,ix-1),ix1=Math.min(N-1,ix+2);
 const iz0=Math.max(0,iz-1),iz1=Math.min(N-1,iz+2);
 return{x,z,y:sample(x,z)??mouth[1],radius,ix0,ix1,iz0,iz1,
  key:[x.toFixed(4),z.toFixed(4),radius.toFixed(5),mouth[1].toFixed(4)].join(':')};
}
function d14dHolePatch(h){
 const border=[];
 for(let i=h.ix0;i<h.ix1;i++)border.push(coordinate(i,h.iz0));
 for(let j=h.iz0;j<h.iz1;j++)border.push(coordinate(h.ix1,j));
 for(let i=h.ix1;i>h.ix0;i--)border.push(coordinate(i,h.iz1));
 for(let j=h.iz1;j>h.iz0;j--)border.push(coordinate(h.ix0,j));
 if(border.length<4)return[];
 const inner=p=>{
  const a=Math.atan2(p[2]-h.z,p[0]-h.x);
  return[h.x+h.radius*Math.cos(a),h.y,h.z+h.radius*Math.sin(a)];
 };
 const rings=border.map(inner),faces=[];
 for(let i=0;i<border.length;i++){
  const j=(i+1)%border.length,a=border[i],b=border[j],
   c=rings[i],d=rings[j],colorAtPoint=colorAt((a[1]+b[1]+c[1]+d[1])/4,h.x,h.z);
  faces.push(face(a,b,c,colorAtPoint),face(b,d,c,colorAtPoint));
 }
 return faces;
}


const LANDSCAPE_LIBRARY_KEY='astral.terrain.library.d16zz.v1';
function fantasyPreset(id){
 const sky=id==='heaven',heights=[];
 for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){
  const [x,z]=where(index(ix,iz)),g=(cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2)*1.7);
  let h=sky?-.88:-.78;
  if(sky)h+=1.02*g(-2.8,-2.4,1.35,1.2)+.88*g(2.6,-1.7,1.45,1.25)+.78*g(-.2,2.7,1.65,1.25)+.42*g(-2.8,-2.4,.62,.55)+.35*g(2.6,-1.7,.7,.6)+.32*g(-.2,2.7,.8,.6);
  else h+=1.05*g(-2.8,-2.7,1.6,1.3)+.92*g(2.7,-1.4,1.55,1.2)+.84*g(.2,2.8,1.8,1.25)-.40*Math.exp(-Math.pow((x-(.65+.35*Math.sin(z*1.1)))/.32,2))-.24*g(-2.2,1.8,.65,.7);
  heights.push(+clamp(h,MIN,MAX).toFixed(5));
 }
 const palette=sky?{base:[.55,.72,.86],low:[.63,.82,.94],mid:[.82,.91,.98],high:[.96,.98,1],liquid:[.68,.88,1]}:{base:[.20,.12,.15],low:[.34,.16,.13],mid:[.55,.20,.12],high:[.78,.34,.12],liquid:[1,.19,.035]};
 return{version:1,heights,lake:sky?[0,0]:[.65,0],lakeSize:sky?[.75,.55]:[.48,1.9],island:sky?[0,0]:[.65,0],riverShift:sky?0:-.1,brush:[0,0],radius:.72,strength:.16,visible:true,water:true,marker:false,palette,landscapeId:id};
}
function landscapeLibrary(){
 try{const x=JSON.parse(localStorage.getItem(LANDSCAPE_LIBRARY_KEY)||'null');if(x?.schema==='astral.terrain.library.v1'&&x.items?.length===2)return x;}catch(_){}
 const x={schema:'astral.terrain.library.v1',items:[{id:'heaven',name:'Taivas · kelluvat saaret',geometry:'XYZ-heightmesh',model:fantasyPreset('heaven')},{id:'hell',name:'Helvetti · laavakuilut',geometry:'XYZ-heightmesh',model:fantasyPreset('hell')}]};
 try{localStorage.setItem(LANDSCAPE_LIBRARY_KEY,JSON.stringify(x));}catch(_){} return x;
}
function applyLandscape(id){
 const item=landscapeLibrary().items.find(x=>x.id===id);if(!item||!validModel(item.model))return false;
 const next=JSON.parse(JSON.stringify(item.model));lastChange='landscape-'+id;return setModel(next,true);
}
function ellipsoidFaces(cx,cy,cz,rx,ry,rz,col){
 const out=[],rings=7,sectors=16;
 for(let r=0;r<rings;r++)for(let q=0;q<sectors;q++){
  const a=Math.PI*(-.5+r/rings),b=Math.PI*(-.5+(r+1)/rings),u=2*Math.PI*q/sectors,v=2*Math.PI*(q+1)/sectors;
  const pt=(lat,lon)=>[cx+rx*Math.cos(lat)*Math.cos(lon),cy+ry*Math.sin(lat),cz+rz*Math.cos(lat)*Math.sin(lon)];
  const p1=pt(a,u),p2=pt(b,u),p3=pt(a,v),p4=pt(b,v);
  out.push(face(p1,p2,p3,col),face(p3,p2,p4,col));
 }
 return out;
}
function land(hole=null){
 const out=[];
 for(let iz=0;iz<N-1;iz++)for(let ix=0;ix<N-1;ix++){
  if(hole&&ix>=hole.ix0&&ix<hole.ix1&&iz>=hole.iz0&&iz<hole.iz1)continue;
  const a=coordinate(ix,iz),b=coordinate(ix+1,iz),c=coordinate(ix,iz+1),d=coordinate(ix+1,iz+1);
  const landColor=colorAt((a[1]+b[1]+c[1]+d[1])/4,a[0],a[2]);
  out.push(face(a,b,c,landColor),face(b,d,c,landColor));
 }
 if(hole&&!window.AstralArchitectD14N?.section?.())out.push(...d14dHolePatch(hole));
 if(model.landscapeId==='heaven'){const rock=model.palette.low;out.push(...ellipsoidFaces(-2.8,-.25,-2.4,.78,.38,.72,rock),...ellipsoidFaces(2.6,-.28,-1.7,.82,.34,.68,rock),...ellipsoidFaces(-.2,-.30,2.7,.92,.36,.72,rock));}
 return out;
}
function ellipse(center,rx,rz,y,col,rings=28){
 const arr=[],c=[center[0],y,center[1]];
 for(let k=0;k<rings;k++){
  const t=k*Math.PI*2/rings,u=(k+1)*Math.PI*2/rings;
  arr.push(face(c,[center[0]+rx*Math.cos(t),y,center[1]+rz*Math.sin(t)],
   [center[0]+rx*Math.cos(u),y,center[1]+rz*Math.sin(u)],col));
 }
 return arr;
}
function waterFaces(){
 if(!model.water)return[];
 const liquid=model.palette?.liquid||color.lake;
 const result=ellipse(model.lake,model.lakeSize[0],model.lakeSize[1],-.588,color.lake,40);
 result.forEach(face=>{face.c=liquid;});
 // Keep island exposed above lake water by cutting away central lake triangles.
 const filtered=result.filter(f=>{
  const cx=f.v.reduce((a,p)=>a+p[0],0)/3,cz=f.v.reduce((a,p)=>a+p[2],0)/3;
  return Math.hypot((cx-model.island[0])/.21,(cz-model.island[1])/.19)>1;
 });
 const ribbons=24,width=.15,shift=model.riverShift;
 for(let i=0;i<ribbons;i++){
  const z=-4.9+i*9.8/ribbons,z1=-4.9+(i+1)*9.8/ribbons;
  const x=riverLine(z,shift),x1=riverLine(z1,shift),y=-.585;
  const a=[x-width,y,z],b=[x+width,y,z],c=[x1-width,y,z1],d=[x1+width,y,z1];
  filtered.push(face(a,b,c,liquid),face(b,d,c,liquid));
 }
 return filtered;
}
function markerFaces(){
 if(!model.marker)return[];
 const mouth=d14dHole();
 if(mouth&&Math.hypot(model.brush[0]-mouth.x,model.brush[1]-mouth.z)<mouth.radius+.05)return [];
 const [x,z]=model.brush,y=(sample(x,z)??-.57)+.03,r=Math.min(.2,model.radius*.3);
 return[
  face(point(x-r,z,y),point(x+r,z,y),point(x,z-r,y),color.marker),
  face(point(x-r,z,y),point(x+r,z,y),point(x,z+r,y),color.marker)
 ];
}
function polygons(){
 if(!model.visible)return[];
 const hole=d14dHole(),key=(hole?.key||'none')+'|section:'+(window.AstralArchitectD14N?.section?.()?'1':'0');
 if(!mesh||key!==d14dLastHoleKey){mesh=[...land(hole),...waterFaces()];d14dLastHoleKey=key;}
 return model.marker?[...mesh,...markerFaces()]:mesh;
}
function edit(what){
 const x=model.brush[0],z=model.brush[1],radius=model.radius,strength=model.strength;
 const next=JSON.parse(JSON.stringify(model));
 if(what==='raise'||what==='lower'||what==='flatten'||what==='mountain'){
  const target=what==='flatten'?-.57:null;
  for(let i=0;i<next.heights.length;i++){
   const [px,pz]=where(i),dist=Math.hypot(px-x,pz-z);if(dist>radius)continue;
   const w=(1-(dist/radius)**2)**2,old=next.heights[i];
   let change=what==='raise'?strength*w:what==='lower'?-strength*w:
    what==='mountain'?strength*2*w:(target-old)*w*.8;
   next.heights[i]=+clamp(old+change,MIN,MAX).toFixed(5);
  }
 }else if(what==='lake'){
  next.lake=[x,z];next.island=[clamp(x+.12,-5,5),clamp(z+.08,-5,5)];
  next.lakeSize=[clamp(radius,.45,1.9),clamp(radius*.75,.4,1.8)];
  for(let i=0;i<next.heights.length;i++){
   const [px,pz]=where(i),dist=Math.hypot((px-x)/next.lakeSize[0],(pz-z)/next.lakeSize[1]);
   if(dist<1.15)next.heights[i]=+clamp(next.heights[i]-.32*(1-clamp((dist-.45)/.7,0,1)),MIN,MAX).toFixed(5);
  }
 }else if(what==='river'){
  next.riverShift=clamp(x+3.55,-1.6,1.6);
  for(let i=0;i<next.heights.length;i++){
   const [px,pz]=where(i),dist=Math.abs(px-riverLine(pz,next.riverShift));
   if(dist<.30)next.heights[i]=+clamp(next.heights[i]-.24*(1-dist/.30),MIN,MAX).toFixed(5);
  }
 }else if(what==='island'){
  next.island=[x,z];
  for(let i=0;i<next.heights.length;i++){
   const [px,pz]=where(i),dist=Math.hypot(px-x,pz-z);if(dist>radius*.8)continue;
   next.heights[i]=+clamp(next.heights[i]+strength*2.5*(1-dist/(radius*.8))**2,MIN,MAX).toFixed(5);
  }
 }else return false;
 lastChange=what;return setModel(next);
}
function setBrush(x,z,radius=model.radius,strength=model.strength){
 if(![x,z,radius,strength].every(v=>finite(+v)))return false;
 model.brush=[clamp(+x,-5,5),clamp(+z,-5,5)];
 model.radius=clamp(+radius,.15,2.2);model.strength=clamp(+strength,.03,.4);
 // Slider edits change only the small XYZ brush marker, never the 1152 land triangles.
 persist();window.AstralAnimationBridge?.invalidate?.();return true;
}
function undo(){
 if(!history.length)return false;
 future.push(JSON.stringify(model));model=JSON.parse(history.pop());mesh=null;persist();
 window.AstralAnimationBridge?.invalidate?.();return true;
}
function redo(){
 if(!future.length)return false;
 history.push(JSON.stringify(model));model=JSON.parse(future.pop());mesh=null;persist();
 window.AstralAnimationBridge?.invalidate?.();return true;
}
function reset(){return setModel(defaults());}
function exportData(){return{schema:'astral.terrain.xyz.v1',width:SIZE,grid:N,
 units:'Astral XYZ, Y-up (not mm)',...JSON.parse(JSON.stringify(model)),
 features:[{id:'water:lake',type:'water',center:model.lake},
 {id:'water:river',type:'water',riverShift:model.riverShift},
 {id:'land:island',type:'terrain',center:model.island}],
 controls:['raise','lower','flatten','mountain','lake','river','island']};}
function parts(){
 return[
  {id:'terrain:ground',kind:'xyz-heightmesh',vertices:N*N},
  {id:'terrain:lake',kind:'water',center:model.lake,
    anchors:[{role:'start',point:point(model.lake[0]-model.lakeSize[0],model.lake[1],-.588)},
    {role:'middle',point:point(...model.lake,-.588)},
    {role:'end',point:point(model.lake[0]+model.lakeSize[0],model.lake[1],-.588)}]},
  {id:'terrain:river',kind:'water',anchors:[{role:'start',point:point(riverLine(-4.9,model.riverShift),-4.9,-.585)},
    {role:'middle',point:point(riverLine(0,model.riverShift),0,-.585)},
    {role:'end',point:point(riverLine(4.9,model.riverShift),4.9,-.585)}]},
  {id:'terrain:island',kind:'land',center:model.island}
 ];
}
function render(parent){
 const d=document.createElement('details'),heading=document.createElement('summary');
 heading.textContent=tr('🏔 Maasto, joet, järvet ja saaret','🏔 Terrain, rivers, lakes and islands');
 d.append(heading);
 const intro=document.createElement('p');intro.className='anim-note';
 intro.textContent=tr('Astralin oma XYZ-maastotyökalu. Sirkuksen paikka pidetään lähtötilassa tasattuna. Muokkaa kohdista X ja Z ja paina työkalua. Muutokset näkyvät samalla 3D-kankaalla.',
 'Astral native XYZ terrain tool. Circus area starts level. Choose X and Z, then apply tool. Same original 3D canvas.');
 d.append(intro);
 const info=document.createElement('p');info.className='anim-note';info.setAttribute('role','status');
 function makeRange(label,mi,ma,step,initial,update,format){
  const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:5px;min-height:36px;font-size:11px';
  const caption=document.createElement('span');caption.textContent=label;caption.style.cssText='width:48px;flex-shrink:0';
  const input=document.createElement('input');input.type='range';input.min=mi;input.max=ma;input.step=step;input.value=initial;
  input.style.cssText='flex:1;min-width:60px';input.setAttribute('aria-label',label);
  const val=document.createElement('output');val.textContent=format(+initial);val.style.cssText='width:44px;text-align:right';
  input.addEventListener('input',()=>{val.textContent=format(+input.value);update(+input.value);});
  l.append(caption,input,val);d.append(l);return input;
 }
 const fmt=n=>n.toFixed(2);
 let x=model.brush[0],z=model.brush[1],radius=model.radius,strength=model.strength;
 makeRange('X',-5,5,.1,x,v=>{x=v;setBrush(x,z,radius,strength)},fmt);
 makeRange('Z',-5,5,.1,z,v=>{z=v;setBrush(x,z,radius,strength)},fmt);
 makeRange(tr('Säde','Radius'),.2,2.2,.1,radius,v=>{radius=v;setBrush(x,z,radius,strength)},fmt);
 makeRange(tr('Voima','Power'),.03,.4,.01,strength,v=>{strength=v;setBrush(x,z,radius,strength)},fmt);
 const bar=document.createElement('div');bar.style.cssText='display:flex;gap:4px;flex-wrap:wrap';
 function button(fi,en,action){
  const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);
  b.style.cssText='min-height:38px;font-size:12px;padding:4px 9px;touch-action:manipulation';
  b.addEventListener('click',()=>{const ok=action();info.textContent=ok?
   tr('Päivitetty Astralin XYZ-maastoon.','Updated native Astral XYZ terrain.'):
   tr('Toimintoa ei voitu tehdä.','No change available.');});
  bar.append(b);
 }
 for(const [fi,en,id] of [
  ['Nosta','Raise','raise'],['Laske','Lower','lower'],
  ['Tasoita','Flatten','flatten'],['Vuori','Mountain','mountain'],
  ['Järvi','Lake','lake'],['Joki','River','river'],['Saari','Island','island']
 ])button(fi,en,()=>edit(id));
 button('Kumoa','Undo',undo);button('Tee uudelleen','Redo',redo);
 button('Näytä/piilota','Show/hide',()=>{const n={...model,visible:!model.visible};return setModel(n,false)});
 button('Palauta maasto','Reset terrain',()=>{
  if(typeof window.confirm==='function'&&!window.confirm(tr('Palautetaanko alkuperäinen maasto?','Reset terrain to defaults?')))return false;
  return reset();
 });
 d.append(bar,info);parent.append(d);return d;
}
load();
landscapeLibrary();
/* D14c: one reversible XYZ height-edit per entire gesture, not a 2D image or extra scene. */
function d14cPaintPath(pts,operation='raise'){
 if(!Array.isArray(pts)||!pts.length||pts.length>512||
    pts.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!finite(v)||Math.abs(v)>5)))return false;
 if(!['raise','lower','flatten','mountain'].includes(operation))return false;
 const next=JSON.parse(JSON.stringify(model)),r=model.radius,power=model.strength;
 let changed=0;
 for(let i=0;i<next.heights.length;i++){
  const [x,z]=where(i),old=next.heights[i];let weight=0;
  for(const p of pts){
   const dist=Math.hypot(x-p[0],z-p[1]);
   if(dist<r)weight=Math.max(weight,(1-(dist/r)**2)**2);
  }
  if(weight<=0)continue;
  const delta=operation==='raise'?power*weight:
   operation==='lower'?-power*weight:
   operation==='mountain'?power*2*weight:(-.57-old)*weight*.8;
  const value=+clamp(old+delta,MIN,MAX).toFixed(5);
  if(value!==old){next.heights[i]=value;changed++;}
 }
 if(changed===0)return false;
 next.brush=pts[pts.length-1].slice();
 lastChange='stroke-'+operation;
 return setModel(next,true); // single shared history checkpoint
}


window.AstralTerrainD14B=Object.freeze({version:'D14d',applyLandscape,landscapeLibrary,holeState:d14dHole,sample,polygons,parts,edit,paintPath:d14cPaintPath,
 setBrush,undo,redo,reset,render,exportData,status:()=>({
  version:'D14b',visible:model.visible,water:model.water,brush:model.brush.slice(),
  lake:model.lake.slice(),riverShift:model.riverShift,vertices:N*N,
  triangles:polygons().length,history:history.length,lastChange
 })});
})();
