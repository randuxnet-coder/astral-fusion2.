/* ASTRAL D15b · TAIKURIN TALO / VIEMÄRI / fresh isolated project.
 * One native XYZ canvas. This is a conceptual plumbing study, never KVV approval.
 * Layer 1: sewage and lift-station alternative. Layer 2: gravity / pressure path.
 * Stormwater and footing drains are explicitly excluded.
 */
(()=>{'use strict';
if(window.AstralMagicHouseD15B)return;
const KEY='astral.magic.house.sewer.d15b.v1',tr=(a,b)=>document.documentElement.lang==='en'?b:a;
const M={active:false,layer1:true,layer2:true,mode:'gravity',progress:40,
  lowestFixture:null,startInvert:null,connectionInvert:null,backwater:null,run:12.5,
  minimumGradient:.01,source:'unknown'};
try{
 const stored=JSON.parse(localStorage.getItem(KEY)||'null');
 if(stored?.schema==='astral.magic-house.sewer.v1'){
  for(const key of ['layer1','layer2','mode','progress','lowestFixture','startInvert','connectionInvert','backwater','run','minimumGradient','source'])
   if(Object.hasOwn(stored,key))M[key]=stored[key];
 }
}catch(_){}
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
function validate(){
 const has=['lowestFixture','startInvert','connectionInvert','backwater','run','minimumGradient'].every(k=>isNum(M[k]));
 if(!has)return{status:'unknown',reason:'missing site levels',slope:null};
 if(M.run<=0||M.run>500||M.minimumGradient<=0||M.minimumGradient>.2)
  return{status:'invalid',reason:'invalid pipe length or comparison gradient',slope:null};
 if(M.lowestFixture<=M.startInvert)return{status:'invalid',reason:'fixture height must exceed pipe invert',slope:null};
 const slope=(M.startInvert-M.connectionInvert)/M.run;
 if(M.lowestFixture<M.backwater)return{status:'pump',reason:'lowest fixture below backwater level',slope};
 if(M.lowestFixture===M.backwater)return{status:'review',reason:'fixture equals backwater level; engineering review required',slope};
 if(slope<M.minimumGradient)return{status:'pump',reason:'gravity route does not reach chosen comparison gradient',slope};
 return{status:'gravity-possible',reason:'preliminary heights allow gravity slope; engineering verification required',slope};
}
const C={
 house:[.43,.50,.53],floor:[.68,.72,.74],sewer:[.46,.27,.19],
 pipe:[.69,.37,.21],pressure:[.79,.34,.17],flow:[.18,.72,.96],
 pump:[.74,.52,.13],accent:[.91,.76,.33],hint:[.37,.60,.58]
};
const EPS=.0001,pi=Math.PI,clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function norm(a){const d=Math.hypot(...a);return d>EPS?a.map(x=>x/d):null}
function tube(a,b,r,color,kind,sides=8){
 const delta=a.map((v,i)=>b[i]-v),axis=norm(delta);
 if(!axis||r<=0||![...a,...b,r].every(Number.isFinite))return[];
 const basis=norm(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0]));
 const V=cross(axis,basis),out=[];
 const pt=(p,t)=>p.map((x,i)=>x+r*(Math.cos(t)*basis[i]+Math.sin(t)*V[i]));
 for(let i=0;i<sides;i++){
  const t=i*2*pi/sides,t2=(i+1)*2*pi/sides;
  const A=pt(a,t),B=pt(a,t2),D=pt(b,t),E=pt(b,t2);
  out.push({v:[A,D,E],c:color,kind},{v:[A,E,B],c:color,kind});
 }
 return out;
}
function cube(pos,size,color,kind,alpha=1){
 const [x,y,z]=pos,[w,h,d]=size,lo=[x-w/2,y-h/2,z-d/2],hi=[x+w/2,y+h/2,z+d/2],
 v=[[lo[0],lo[1],lo[2]],[hi[0],lo[1],lo[2]],[hi[0],hi[1],lo[2]],[lo[0],hi[1],lo[2]],
    [lo[0],lo[1],hi[2]],[hi[0],lo[1],hi[2]],[hi[0],hi[1],hi[2]],[lo[0],hi[1],hi[2]]],
 faces=[[0,1,2,3],[1,5,6,2],[5,4,7,6],[4,0,3,7],[3,2,6,7],[4,5,1,0]],out=[];
 for(const f of faces)for(const indices of [[0,1,2],[0,2,3]])out.push({
  v:indices.map(i=>v[f[i]]),c:color,kind,a:alpha});
 return out;
}
function arrow(a,b,f,color,kind){
 const A=a.map((v,i)=>v+(b[i]-v)*f),direction=norm(b.map((v,i)=>v-a[i]));
 if(!direction)return[];
 const B=A.map((v,i)=>v+direction[i]*.18);
 return [...tube(A,B,.02,color,kind,5)];
}
function activePipe(){
 const sourceY=isNum(M.startInvert)?M.startInvert:-3.02;
 const connY=isNum(M.connectionInvert)?M.connectionInvert:-3.34;
 const start=[1.1,sourceY,1.65],end=[1.1,connY,14.15];
 if(M.mode==='pump'){
  const pad=isNum(M.backwater)?M.backwater:-2.15;
  const rise=clamp(Math.max(-1.35,pad+.25),-2.0,.2);
  const sump=[1.1,-3.54,4.1];
  return{path:[start,sump,[1.1,rise,4.35],[1.1,rise,12.9],end],
   gravitySections:[0],pressureSections:[1,2,3],type:'pump'};
 }
 return{path:[start,end],gravitySections:[0],pressureSections:[],type:'gravity'};
}
function geom(){
 if(!M.active)return[];
 const q=[],path=activePipe();
 // House reference is deliberately schematic and is NOT layered in sanitary sewer.
 q.push(...cube([0,-2.83,0],[10,.14,8],C.floor,'house-basement-reference',.13));
 for(const x of [-5,5])q.push(...cube([x,-1.45,0],[.14,2.75,8],C.house,'house-outline',.12));
 for(const z of [-4,4])q.push(...cube([0,-1.45,z],[10,2.75,.14],C.house,'house-outline',.12));
 // True bottom infrastructure, shown independently of any previous D15a foundation.
 if(M.layer1){
  q.push(...tube([-6,-3.66,14.15],[6,-3.66,14.15],.095,C.sewer,'layer1-public-sewer'));
  q.push(...tube([1.1,-3.66,14.15],path.path.at(-1),.067,C.sewer,'layer1-service-junction'));
  // Both paths can be compared, but display is NOT an approval for either solution.
  for(let i=0;i<path.path.length-1;i++){
   const pressure=path.pressureSections.includes(i);
   q.push(...tube(path.path[i],path.path[i+1],pressure?.05:.068,
    pressure?C.pressure:C.pipe,pressure?'layer1-pressure-pipe':'layer1-gravity-pipe'));
  }
  q.push(...tube([1.1,-2.55,1.65],path.path[0],.068,C.pipe,'layer1-wc-stack'));
  if(M.mode==='pump'){
   q.push(...tube([1.1,-3.8,4.1],[1.1,-3.38,4.1],.32,C.pump,'layer1-lift-station',10));
   q.push(...cube([1.1,-3.38,4.1],[.55,.16,.55],C.pump,'layer1-lift-access'));
  }
 }
 if(M.layer2){
  // Flow direction overlay: only downhill gravity segments get gravity arrows.
  // The pump's rising pressure sections are labelled and drawn separately.
  for(let i=0;i<path.path.length-1;i++){
   const from=path.path[i],to=path.path[i+1],isPressure=path.pressureSections.includes(i);
   const downward=to[1]<=from[1];
   if(!isPressure&&!downward)continue;
   for(const f of [.18,.48,.78]){
    const progress=clamp(M.progress/100,0,1);
    const local=(f+progress*.20)%1;
    q.push(...arrow(from,to,local,isPressure?C.pump:C.flow,
      isPressure?'layer2-pump-pressure-direction':'layer2-gravity-direction'));
   }
  }
 }
 if(q.length>3400)throw Error('D15b mesh density exceeds mobile budget');
 return q;
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({schema:'astral.magic-house.sewer.v1',
  ...Object.fromEntries(Object.keys(M).filter(k=>k!=='active').map(k=>[k,M[k]]))}));return true}catch(_){return false}
}
let cache=null,key='',bridge=null;
function polygons(){
 if(!M.active)return[];
 const newKey=JSON.stringify(M);
 if(key===newKey&&cache)return cache;
 cache=geom();key=newKey;return cache;
}
function rerender(){cache=null;key='';bridge?.refresh?.();updatePanel()}
function setLayer(which,on){if(!['layer1','layer2'].includes(which))return false;M[which]=!!on;save();rerender();return true}
function setMode(v){if(!['gravity','pump'].includes(v))return false;M.mode=v;save();rerender();return true}
function setProgress(v){const n=Number(v);if(!Number.isFinite(n)||n<0||n>100)return false;M.progress=n;save();rerender();return true}
function setField(k,v){
 if(!['lowestFixture','startInvert','connectionInvert','backwater','run','minimumGradient'].includes(k))return false;
 const n=String(v).trim()===''?null:Number(v);
 if(n!==null&&(!Number.isFinite(n)||Math.abs(n)>500))return false;
 M[k]=n;M.source='user-entry-unverified';save();rerender();return true;
}
function illustrative(pump=false){
 Object.assign(M,{lowestFixture:-2.70,startInvert:-3.02,connectionInvert:-3.34,
  backwater:pump?-1.9:-3.05,run:12.5,minimumGradient:.01,
  mode:pump?'pump':'gravity',source:'DEMO-NOT-SITE-DATA'});
 save();rerender();return validate();
}
function clearLevels(){
 for(const key of ['lowestFixture','startInvert','connectionInvert','backwater'])M[key]=null;
 M.source='unknown';save();rerender();return true;
}
function exportData(){return{
 schema:'astral.magic-house.sewer.v1',project:'Taikurin talo · viemäri',
 status:'CONCEPT-ONLY-UNVERIFIED',scale:'1 XYZ = 1 metre, illustrative local coordinate system',
 foundation:'new independent project; existing circus and D15a are not edited',
 layers:[{id:'layer1',name:'Jätevesiviemäri',visible:M.layer1},
  {id:'layer2',name:'Painovoimavirtaus ja painehaara',visible:M.layer2}],
 data:{...M,active:undefined},assessment:validate(),
 notes:['No pipe size or slope is an approved design','Padotuskorkeus must come from actual utility connection statement',
 'Unknown elevations never yield an approved gravity or pump decision',
 'Never connect WC sewage to footing drains or roof stormwater','Pump route schematic only, not a pump sizing or backflow-loop design'],
 sources:['https://www.finlex.fi/fi/lainsaadanto/saadoskokoelma/2017/1047',
 'https://julkaisu.hsy.fi/hsyn-vesihuollon-yleiset-toimitusehdot-2025/3.html']}}
const panel=document.createElement('section');panel.id='astral-magic-sewer-panel-d15b';panel.hidden=true;
panel.style.cssText='position:absolute;left:8px;top:7px;z-index:95;max-height:63%;overflow:auto;width:min(336px,calc(100vw - 16px));padding:9px;box-sizing:border-box;border:1px solid #dfc58b;border-radius:10px;background:rgba(10,32,47,.97);color:#fff3dc;font:12px system-ui';
const headline=document.createElement('strong');headline.textContent=tr('🪄 Taikurin talo · viemäri 1:1','🪄 Magician house · sewer 1:1');
const message=document.createElement('p');message.id='astral-magic-sewer-status-d15b';message.setAttribute('role','status');
message.style.cssText='line-height:1.45;color:#ffdf9f;font-weight:500';
const note=document.createElement('p');
note.textContent=tr('Uusi oma projekti. Harmaan veden/salaojien ja sadevesien järjestelmät EIVÄT kuulu tähän WC-viemäriin. KVV-suunnitelma ja liittymätiedot puuttuvat.',
 'Independent project. Stormwater and footing drains are NOT connected to sewage. KVV design and actual sewer levels are missing.');
const rows=document.createElement('div');rows.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:5px';
function button(fi,eng,handler){
 const b=document.createElement('button');b.type='button';b.textContent=tr(fi,eng);
 b.style.cssText='min-height:40px;padding:7px;background:#23495c;color:#fff2dd;border:1px solid #819fb1;border-radius:7px;touch-action:manipulation';
 b.onclick=handler;rows.append(b);return b;
}
function toggle(label,key){
 const line=document.createElement('label');line.style.cssText='display:flex;gap:9px;align-items:center;min-height:38px';
 const input=document.createElement('input');input.type='checkbox';input.checked=M[key];input.onchange=()=>setLayer(key,input.checked);
 line.append(input,document.createTextNode(label));panel.append(line);return input;
}
function field(k,label){
 const line=document.createElement('label');line.style.cssText='display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:40px';
 const input=document.createElement('input');input.type='number';input.step='0.01';input.inputMode='decimal';
 input.style.cssText='width:94px;max-width:43%;min-height:35px;background:#214457;color:white;border:1px solid #98b1bf;border-radius:6px;padding:4px';
 input.placeholder='?';input.value=isNum(M[k])?String(M[k]):'';
 input.onchange=()=>{if(!setField(k,input.value)){input.value=isNum(M[k])?String(M[k]):''}};
 line.append(document.createTextNode(label),input);return{line,input,key:k};
}
const controls=document.createElement('details'),sum=document.createElement('summary');
sum.textContent=tr('Liitoskorkeudet ja pumpputarkistus','Connection levels and pump check');controls.append(sum);
const fields=[
 field('lowestFixture',tr('Alin viemäripiste (m)','Lowest fixture (m)')),
 field('startInvert',tr('WC-haaran putkipohja (m)','Outlet invert (m)')),
 field('connectionInvert',tr('Liitosputken putkipohja (m)','Connection invert (m)')),
 field('backwater',tr('Padotuskorkeus (m)','Backwater elevation (m)')),
 field('run',tr('Viemärireitin pituus (m)','Pipe route length (m)')),
 field('minimumGradient',tr('Vertailukaltevuus, ei normi','Comparison gradient, not code'))
];
for(const f of fields)controls.append(f.line);
const phase=document.createElement('label');phase.textContent=tr('Layer 2 - etenemänäkymä','Layer 2 - progress view');
const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.step=5;slider.value=M.progress;slider.style.width='100%';
slider.oninput=()=>setProgress(slider.value);phase.append(slider);
let l1,l2,choose;
function updatePanel(){
 if(!panel.isConnected)return;
 panel.hidden=!M.active;
 if(!M.active)return;
 l1.checked=M.layer1;l2.checked=M.layer2;choose.value=M.mode;slider.value=String(M.progress);
 const a=validate();
 message.textContent=tr(
  a.status==='unknown'?'Pumppaamon tarve: EI RATKAISTU — padotuskorkeus ja mitatut tasot puuttuvat.':
  a.status==='gravity-possible'?'Viettoviemäri alustavasti mahdollinen, mutta KVV-mitoitus puuttuu.':
  a.status==='pump'?'PUMPPU TARVITAAN valituilla korkeuksilla, tai reitti/korkeudet on suunniteltava uudelleen.':
  'Tarkista korkeusasemat ja oletukset. Päätöstä ei voida tehdä.',
  a.status==='unknown'?'Pump requirement UNDECIDED — backwater and actual levels missing.':
  a.status==='gravity-possible'?'Gravity route preliminarily possible; engineering design still needed.':
  a.status==='pump'?'PUMP required for current levels, unless design/elevations are changed.':
  'Invalid or borderline levels; engineering review required.'
 );
 message.textContent+=' '+(M.source==='DEMO-NOT-SITE-DATA'?
  tr('ESIMERKKI, EI TONTIN TIETO.','DEMO ONLY, NOT SITE DATA.'):'');
}
function append(){
 panel.append(headline,note,message);
 l1=toggle(tr('Layer 1 · Jätevesiviemäri','Layer 1 · Sewer'),'layer1');
 l2=toggle(tr('Layer 2 · Veden/painevirtauksen suunta','Layer 2 · Flow direction'),'layer2');
 const selectLabel=document.createElement('label');selectLabel.textContent=tr('Tarkasteltava vaihtoehto','Viewed alternative');
 choose=document.createElement('select');choose.style.cssText='display:block;min-height:40px;width:100%;background:#1e465d;color:#fff3d7';
 for(const [id,fi,eng] of [['gravity','Viettoviemäri · havainne','Gravity sewer · concept'],
  ['pump','Pumppaamo · havainne','Pump station · concept']]){
  const o=document.createElement('option');o.value=id;o.textContent=tr(fi,eng);choose.append(o);
 }
 choose.value=M.mode;choose.onchange=()=>setMode(choose.value);
 selectLabel.append(choose);panel.append(selectLabel,phase,controls);
 button('Testaa viettoesimerkki','Test gravity demo',()=>{illustrative(false);refreshInputs()});
 button('Testaa pumppaamoesimerkki','Test pump demo',()=>{illustrative(true);refreshInputs()});
 button('Tyhjennä tonttikorkeudet','Clear site levels',()=>{clearLevels();refreshInputs()});
 button('Vie uusi projekti JSON','Export new project JSON',()=>{
  const blob=new Blob([JSON.stringify(exportData(),null,2)],{type:'application/json'}),
   url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='taikurin-talo-viemari-d15b.json';a.click();URL.revokeObjectURL(url);
 });
 button('Sulje projektinäkymä','Close project view',close);
 panel.append(rows);
 const small=document.createElement('p');small.style.cssText='font-size:11px;color:#eacfab;line-height:1.45';
 small.textContent=tr('Putkien geometria ja vertailukaltevuus ovat esimerkkejä. Layer 2 näyttää suunnan, EI laske virtaamia, hydraulista mitoitusta tai pumpputehoa.',
  'Pipe geometry and reference slope are illustrations. Layer 2 shows direction, NOT hydraulic flow rates, pump power or pipe sizing.');
 panel.append(small);
}
function refreshInputs(){for(const f of fields)f.input.value=isNum(M[f.key])?String(M[f.key]):'';updatePanel()}
append();
const root=document.getElementById('board-wrap');if(root)root.append(panel);
const style=document.createElement('style');
style.textContent='body[data-astral-magic-sewer="true"] #astral-architect-toggle-d14n,body[data-astral-magic-sewer="true"] #astral-light-quick-d14i,body[data-astral-magic-sewer="true"] #astral-shortcuts-toggle-d14m{display:none!important}';
document.head.append(style);
for(const ev of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])
 panel.addEventListener(ev,e=>e.stopPropagation());
async function open(){
 if(!bridge||M.active||window.AstralBasementD15A?.active?.()||window.AstralTerrainD14C?.active?.())return false;
 if(!await bridge.activate())return false;
 M.active=true;document.body.dataset.astralMagicSewer='true';rerender();return true;
}
function close(){
 if(!M.active)return true;
 M.active=false;delete document.body.dataset.astralMagicSewer;
 rerender();bridge?.deactivate?.();return true;
}
function bind(b){if(!b||typeof b.activate!=='function'||typeof b.deactivate!=='function'||typeof b.refresh!=='function')return false;bridge=b;return true}
window.AstralMagicHouseD15B=Object.freeze({
 version:'D15b',active:()=>M.active,open,close,bind,polygons,validate,setLayer,setMode,setField,
 setProgress,illustrative,clearLevels,exportData,
 status:()=>({...M,assessment:validate(),triangles:polygons().length})});
window.AstralMagicHouseNativeD15B?.bind?.();
})();

