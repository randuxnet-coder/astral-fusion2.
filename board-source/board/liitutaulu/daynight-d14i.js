/* ASTRAL D14i — one sun, one moon, one clock and lightweight shared XYZ lighting.
   Shadow: a deliberately approximate projected dragon footprint on actual sculpted terrain.
   No shadow maps, textures, extra RAF, renderer, canvas or independent scene clock. */
(()=>{'use strict';
if(window.AstralDayNightD14I)return;
const KEY='astral.lighting.d14i.v1';
const pi=Math.PI,TAU=2*pi,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=n=>Number.isFinite(n),p3=p=>Array.isArray(p)&&p.length===3&&p.every(finite);
const en=()=>document.documentElement.lang==='en',tr=(fi,english)=>en()?english:fi;
let hour=15,quality='auto',follow=false,frameTime=0,anchorTime=0,anchorHour=15;
let dragon=null,controls=[],lastSceneKey='',currentState=null;
try{
 const saved=JSON.parse(localStorage.getItem(KEY)||'null');
 if(saved&&finite(saved.hour)&&saved.hour>=0&&saved.hour<=23.99)hour=saved.hour;
 if(['auto','low','high'].includes(saved?.quality))quality=saved.quality;
 if(typeof saved?.follow==='boolean')follow=saved.follow;
}catch(_){}
anchorHour=hour;
function save(){try{localStorage.setItem(KEY,JSON.stringify({hour,quality,follow}));return true}catch(_){return false}}
function time(){
 // The scene timeline never wraps automatically; no new clock or endless sun loop.
 return clamp(hour+(follow?(frameTime-anchorTime)*.045:0),0,23.99);
}
function lightAt(h){
 const rad=TAU*h/24,altitude=Math.sin(pi*(h-6)/12);
 const horizon=Math.max(0,altitude);
 const azimuth=rad+.85;
 const horizontal=Math.sqrt(Math.max(0,1-altitude*altitude));
 const sun=[Math.cos(azimuth)*horizontal,altitude,Math.sin(azimuth)*horizontal];
 const moon=[-sun[0],-sun[1],-sun[2]];
 const sunPower=clamp((altitude+.02)/.23,0,1);
 const moonPower=clamp((-altitude-.03)/.35,0,1)*.19;
 const ambient=.27+.19*sunPower+.04*moonPower;
 const color=sunPower>.05?[1,.92+.08*sunPower,.81+.19*sunPower]:[.70,.79,1];
 return{hour:h,sun,moon,sunPower,moonPower,ambient,color,isNight:sunPower<.08,
  activeLight:sunPower>=.08?'sun':'moon',direction:sunPower>=.08?sun:moon};
}
function state(){return lightAt(time());}
function refresh(){
 const next=state(),key=[next.hour.toFixed(3),quality,follow].join(':');
 if(key===lastSceneKey)return false;
 lastSceneKey=key;currentState=next;
 window.AstralAnimationBridge?.invalidate?.();
 for(const c of controls)if(c?.isConnected)c.update(next);
 return true;
}
function setHour(value){
 if(!finite(value)||value<0||value>=24)return false;
 hour=value;anchorHour=hour;anchorTime=frameTime;save();refresh();return true;
}
function setQuality(q){
 if(!['auto','low','high'].includes(q))return false;
 quality=q;save();refresh();return true;
}
function setFollow(v){
 follow=!!v;anchorTime=frameTime;anchorHour=hour;save();refresh();return follow;
}
function setFrame(t){
 if(!finite(t))return false;
 frameTime=Math.max(0,t);
 if(follow){
  const next=state();currentState=next;
  for(const c of controls)if(c?.isConnected)c.update(next);
 }
 return true;
}
function setDragonFrame(entries,getParts,t){
 if(finite(t))setFrame(t);
 if(!Array.isArray(entries)||typeof getParts!=='function'){dragon=null;return false}
 const entry=entries.find(e=>e&&(e.cityRole==='dragon'||e.assetTag==='dragon'||String(e.id).startsWith('dragon:')));
 if(!entry){dragon=null;return false}
 const pts=(getParts(entry.id)||[]).flatMap(p=>Array.isArray(p?.points)?p.points:[]).filter(p3);
 if(!pts.length){dragon=null;return false}
 let sx=0,sy=0,sz=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 const stride=Math.max(1,Math.floor(pts.length/600));
 let n=0;
 for(let i=0;i<pts.length;i+=stride){
  const p=pts[i];sx+=p[0];sy+=p[1];sz+=p[2];n++;
  minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);
  minZ=Math.min(minZ,p[2]);maxZ=Math.max(maxZ,p[2]);
 }
 dragon={center:[sx/n,sy/n,sz/n],radiusX:clamp((maxX-minX)*.43,.15,1.45),
  radiusZ:clamp((maxZ-minZ)*.46,.12,1.15),id:entry.id,time:frameTime};
 return true;
}
function shade(face){
 if(!face||!Array.isArray(face.c)||!Array.isArray(face.v)||face.v.length<3||face.unlit)return face?.c||[1,1,1];
 const [a,b,c]=face.v;
 if(!p3(a)||!p3(b)||!p3(c))return face.c;
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],
       vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
 const norm=Math.hypot(nx,ny,nz);
 if(norm<1e-7)return face.c;
 const s=currentState||state(),d=s.direction;
 // Double-sided surfaces get gentle light regardless of winding.
 const diffuse=Math.abs((nx*d[0]+ny*d[1]+nz*d[2])/norm);
 const direct=s.sunPower*.46+s.moonPower*.40;
 const factor=clamp(s.ambient+direct*(.18+.82*diffuse),.16,1.2);
 return face.c.slice(0,3).map((v,i)=>clamp(v*factor*s.color[i],0,1));
}
function shadow(){
 const s=currentState||state(),ground=window.AstralTerrainD14B?.sample;
 if(!dragon||s.sunPower<.16||!finite(s.sun[1])||s.sun[1]<.18||typeof ground!=='function')return[];
 const [x,y,z]=dragon.center;
 const height=Math.max(.03,y-(ground(x,z)??-.57));
 const offset=clamp(height/s.sun[1],0,3.5);
 const cx=x-s.sun[0]*offset,cz=z-s.sun[2]*offset;
 const radiusX=clamp(dragon.radiusX*(1+offset*.12),.16,1.7);
 const radiusZ=clamp(dragon.radiusZ*(1+offset*.12),.14,1.4);
 if(Math.abs(cx)>4.7||Math.abs(cz)>4.7)return[];
 const segments=quality==='high'?28:quality==='low'?12:18;
 const alpha=quality==='low'?.22:.30;
 const polygons=[],col=[.045,.052,.075],floor=(xx,zz)=>{
  const h=ground(xx,zz);
  return finite(h)?[xx,h+.012,zz]:null;
 };
 const centre=floor(cx,cz);if(!centre)return[];
 for(let i=0;i<segments;i++){
  const a=TAU*i/segments,b=TAU*(i+1)/segments;
  const ax=cx+Math.cos(a)*radiusX,az=cz+Math.sin(a)*radiusZ;
  const bx=cx+Math.cos(b)*radiusX,bz=cz+Math.sin(b)*radiusZ;
  const A=floor(ax,az),B=floor(bx,bz);
  if(A&&B)polygons.push({v:[centre,A,B],c:col,a:alpha,unlit:true,kind:'sun-shadow'});
 }
 return polygons;
}
function celestial(){
 const s=currentState||state(),faces=[];
 // Small directional symbols in world XYZ (not a giant second sky or image).
 for(const kind of ['sun','moon']){
  const dir=kind==='sun'?s.sun:s.moon;
  if(dir[1]<.05)continue;
  const centre=[dir[0]*3.8,dir[1]*3.8+.2,dir[2]*3.8],r=kind==='sun'?.11:.084;
  const tint=kind==='sun'?[1,.82,.43]:[.71,.81,1],segments=12;
  for(let i=0;i<segments;i++){
   const a=TAU*i/segments,b=TAU*(i+1)/segments;
   faces.push({v:[centre,[centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a),centre[2]],
    [centre[0]+r*Math.cos(b),centre[1]+r*Math.sin(b),centre[2]]],
    c:tint,unlit:true,kind:'celestial'});
  }
 }
 return faces;
}
function render(parent){
 const d=document.createElement('details');d.id='astral-daynight-d14i';
 const heading=document.createElement('summary');
 heading.textContent=tr('☀️ / 🌙 Valo ja varjot','☀️ / 🌙 Light and shadows');d.append(heading);
 const note=document.createElement('p');note.className='anim-note';
 note.textContent=tr('Yksi auringon ja kuun valaistustila koko Astralille. Ensimmäinen heittovarjo seuraa lohikäärmettä epätasaisella maalla. Varjokarttoja eikä loputonta päivä-yö-silmukkaa ole lisätty.',
 'One lighting state for the whole scene. First approximate projected dragon shadow follows terrain. No shadow maps or endless day/night loop.');
 d.append(note);
 const row=document.createElement('div');row.style.cssText='display:flex;gap:7px;align-items:center;min-height:42px';
 const label=document.createElement('label');label.textContent=tr('Kellonaika','Time');
 const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='23.75';slider.step='.25';slider.value=String(hour);slider.style.cssText='flex:1;min-width:70px';
 slider.setAttribute('aria-label',tr('Auringon ja kuun kellonaika','Sun and moon time'));
 const output=document.createElement('output');
 slider.oninput=()=>setHour(Number(slider.value));
 row.append(label,slider,output);d.append(row);
 const followLabel=document.createElement('label');followLabel.style.cssText='display:flex;gap:8px;align-items:center;min-height:38px';
 const box=document.createElement('input');box.type='checkbox';box.checked=follow;
 box.onchange=()=>setFollow(box.checked);
 followLabel.append(box,document.createTextNode(tr('Seuraa yhteistä animaatioaikaa (ei silmukkaa)','Follow shared animation time (no loop)')));
 d.append(followLabel);
 const selectLabel=document.createElement('label');selectLabel.textContent=tr('Varjot','Shadow quality');
 const select=document.createElement('select');select.style.cssText='width:100%;min-height:38px';
 for(const [id,fi,english] of [['auto','Automaattinen','Automatic'],['low','Kevyt','Low'],['high','Tarkempi','More detail']]){
  const o=document.createElement('option');o.value=id;o.textContent=tr(fi,english);select.append(o);
 }
 select.value=quality;select.onchange=()=>setQuality(select.value);
 selectLabel.append(select);d.append(selectLabel);
 const update=s=>{
  const h=s.hour,m=Math.floor((h-Math.floor(h))*60);
  output.textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(m).padStart(2,'0')+(s.isNight?' 🌙':' ☀️');
  slider.value=String(h);
 };
 const entry={get isConnected(){return d.isConnected},update};
 controls=controls.filter(x=>x.isConnected);
 controls.push(entry);d.addEventListener('toggle',()=>{if(d.open)update(state())});
 update(state());parent.append(d);return d;
}
function status(){const s=state();return{version:'D14i',hour:s.hour,quality,follow,time:frameTime,
 sunPower:s.sunPower,moonPower:s.moonPower,ambient:s.ambient,
 sun:s.sun.slice(),moon:s.moon.slice(),dragonId:dragon?.id||null,shadowTriangles:shadow().length}}
function installQuick(){
 const wrap=document.getElementById('board-wrap');
 if(!wrap||document.getElementById('astral-light-quick-d14i'))return false;
 const btn=document.createElement('button');btn.id='astral-light-quick-d14i';btn.type='button';
 btn.textContent=tr('☀️ Valo','☀️ Light');btn.setAttribute('aria-label',tr('Avaa auringon ja kuun valo','Open sunlight and moonlight'));
 btn.style.cssText='position:absolute;right:9px;top:61px;z-index:87;min-height:38px;background:#193a52;border:1px solid #d7bd89;border-radius:9px;padding:6px 11px;color:#fff4de;font:600 12px system-ui;touch-action:manipulation';
 const panel=document.createElement('div');panel.hidden=true;panel.id='astral-light-panel-d14i';
 panel.style.cssText='position:absolute;top:103px;right:9px;z-index:90;width:min(310px,calc(100% - 18px));max-height:54%;overflow:auto;background:rgba(11,31,48,.96);border:1px solid #d7bd89;border-radius:12px;padding:9px;color:#fff0d9;font:12px system-ui';
 const close=document.createElement('button');close.type='button';close.textContent=tr('Sulje','Close');
 close.style.cssText='display:block;margin-left:auto;min-height:32px';close.onclick=()=>{panel.hidden=true;btn.setAttribute('aria-expanded','false')};
 panel.append(close);const details=render(panel);details.open=true;
 btn.setAttribute('aria-expanded','false');btn.onclick=()=>{
  panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',String(!panel.hidden));
 };
 for(const name of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])panel.addEventListener(name,e=>e.stopPropagation());
 wrap.append(btn,panel);return true;
}
currentState=state();
window.AstralDayNightD14I=Object.freeze({version:'D14i',setHour,setQuality,setFollow,
 setFrame,setDragonFrame,shade,shadow,celestial,render,open:()=>{installQuick();document.getElementById('astral-light-quick-d14i')?.click()},status,lightAt,
 testing:{dragon:()=>dragon?{...dragon,center:dragon.center.slice()}:null}});
installQuick();
})();
