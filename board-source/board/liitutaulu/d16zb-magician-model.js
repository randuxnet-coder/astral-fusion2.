/* D16ZB: real magician XYZ costume, hair and face geometry. */
(()=>{'use strict';
if(window.AstralMagicianModelD16ZB)return;
const tag=' · D16ZB';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const avg=a=>mul(a.reduce(add,[0,0,0]),1/a.length),unit=v=>mul(v,1/(Math.hypot(...v)||1));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const C={hair:'#30263e',shine:'#63506e',white:'#fff8ee',iris:'#57899c',black:'#17202d',skin:'#eab89c',blush:'#db9792',lip:'#b45e6a',coat:'#3c305c',vest:'#d9c8df',gold:'#e7bd6b',cuff:'#f7e3d5',bow:'#953b5e',lapel:'#85669d',pants:'#312d48'};
function oval(name,c,r,color){
 if(!finite(c)||!finite(r))return null;
 const pts=[],edges=[],N=12;
 for(let k=0;k<3;k++){
  const start=pts.length;
  for(let i=0;i<N;i++){const a=2*Math.PI*i/N,u=Math.cos(a),v=Math.sin(a);
   pts.push(k===0?[c[0]+r[0]*u,c[1]+r[1]*v,c[2]]:
    k===1?[c[0]+r[0]*u,c[1],c[2]+r[2]*v]:
    [c[0],c[1]+r[1]*u,c[2]+r[2]*v]);}
  for(let i=0;i<N;i++)edges.push([start+i,start+(i+1)%N]);
 }
 return{name:name+tag,points:pts,edges,shape:'sphere',color,width:.008};
}
function details(base){
 if(!Array.isArray(base)||base.some(p=>p.name?.endsWith(tag)))return[];
 const H=base.find(p=>p.name==='Taikurin pää'),B=base.find(p=>p.name==='Taikurin vartalo');
 if(H?.points?.length!==36||B?.points?.length!==36)return[];
 if(!H.points.every(finite)||!B.points.every(finite))return[];
 const hc=avg(H.points),bc=avg(B.points);
 function axes(o,c){return [0,3,15].map(i=>unit(sub(o.points[i],c)))}
 const [hx,hy,hz]=axes(H,hc),[bx,by,bz]=axes(B,bc);
 // Humanoid remodel (2026-12-17): the base head/body shrank, so every detail
 // offset and radius scales with the actual ellipsoid radii. Reference radii
 // are the pre-remodel ones; a base built at the old size scales by 1.
 const radii=(o,c)=>[0,3,15].map(i=>Math.hypot(...sub(o.points[i],c)));
 const REF_H=[.19,.22,.17],REF_B=[.30,.48,.21];
 const sH=radii(H,hc).map((v,i)=>v/REF_H[i]),sB=radii(B,bc).map((v,i)=>v/REF_B[i]);
 const pos=(c,U,V,W,x,y,z)=>add(c,add(add(mul(U,x),mul(V,y)),mul(W,z)));
 const hp=(x,y,z)=>pos(hc,hx,hy,hz,x*sH[0],y*sH[1],z*sH[2]),bp=(x,y,z)=>pos(bc,bx,by,bz,x*sB[0],y*sB[1],z*sB[2]);
 const out=[],h=(name,x,y,z,a,b,c,col)=>out.push(oval('Taikurin '+name,hp(x,y,z),[a*sH[0],b*sH[1],c*sH[2]],col));
 const t=(name,x,y,z,a,b,c,col)=>out.push(oval('Taikurin '+name,bp(x,y,z),[a*sB[0],b*sB[1],c*sB[2]],col));
 h('hius laki',0,.168,-.014,.183,.084,.153,C.hair);
 // Back hair (2026-12-18): the back of the head was bare skin below the
 // crown — from behind the wizard looked bald. A dark hair oval on the
 // back of the head, meeting the crown above and reaching toward the neck.
 // V1.3 (selaintarkistus 2026-12-18): the taller V1.2 oval still left the
 // back mostly bare skin — its z-radius was too small, so it poked out
 // only ~0.017 m behind the head surface and read as a small patch.
 // This one sits further back and is deeper and wider, so it wraps the
 // back of the head (patch at the head surface: x ±0.13, y 1.38–1.69).
 h('hius taka',0,.03,-.13,.17,.20,.12,C.hair);
 for(const sign of [-1,1]){
  const n=sign<0?'vasen':'oikea';
  h('hius sivu '+n,sign*.165,.018,-.036,.038,.14,.11,C.hair);
  h('hius otsa '+n,sign*.071,.165,.110,.085,.031,.04,C.shine);
  h('kasvo korva '+n,sign*.19,-.012,.003,.027,.052,.034,C.skin);
  h('kasvo silmä '+n,sign*.075,.047,.155,.041,.035,.019,C.white);
  h('kasvo iiris '+n,sign*.075,.042,.173,.019,.021,.011,C.iris);
  h('kasvo pupilli '+n,sign*.075,.042,.183,.010,.013,.006,C.black);
  h('kasvo kulmakarva '+n,sign*.079,.105,.153,.052,.013,.012,C.hair);
  h('kasvo poski '+n,sign*.119,-.063,.122,.027,.02,.014,C.blush);
  h('kasvo viiksi '+n,sign*.042,-.097,.156,.050,.015,.014,C.hair);
  t('puku käänne '+n,sign*.159,.142,.21,.055,.258,.022,C.lapel);
  t('puku rusetti '+n,sign*.070,.415,.212,.057,.036,.019,C.bow);
  t('puku liepe '+n,sign*.178,-.418,-.035,.113,.248,.079,C.coat);
  // No housunlahje here: the base model now carries shaped thigh+calf
  // ('Oikea/Vasen reisi' + 'sääri') in the same pants colour.
  const palm=base.find(p=>p.name===(sign<0?'Vasen':'Oikea')+' kämmen');
  if(palm?.points?.length===36)out.push(oval((sign<0?'Vasen':'Oikea')+' kalvosin',add(avg(palm.points),[0,.075,0]),[.090,.045,.082],C.cuff));
 }
 h('kasvo suu',0,-.13,.165,.059,.014,.014,C.lip);
 t('puku liivi',0,.150,.197,.148,.252,.029,C.vest);
 t('puku rusetin solmu',0,.415,.233,.027,.035,.021,C.gold);
 for(let i=0;i<3;i++)t('puku nappi '+(i+1),0,.22-i*.139,.235,.018,.018,.014,C.gold);
 t('puku vyö',0,-.266,.193,.214,.041,.021,C.coat);
 return out.filter(Boolean);
}
function makeParts(base){
 if(!Array.isArray(base))return[];
 return base.some(p=>p.name?.endsWith(tag))?base:[...base,...details(base)];
}
function polygons(parts){
 if(!Array.isArray(parts))return[];
 const out=[];
 for(const p of parts){
  if(!p?.name?.endsWith(tag)||p.points?.length!==36||!p.points.every(finite))continue;
  const pts=p.points,c=avg(pts),axes=[0,3,15].map(i=>sub(pts[i],c)),r=axes.map(x=>Math.hypot(...x));
  if(r.some(v=>v<.0001||v>4))continue;
  const [U,V,W]=axes.map(unit),color=rgb(p.color||C.skin);
  const spot=(theta,phi)=>add(c,add(add(mul(U,r[0]*Math.sin(theta)*Math.cos(phi)),mul(V,r[1]*Math.cos(theta))),mul(W,r[2]*Math.sin(theta)*Math.sin(phi))));
  for(let j=0;j<5;j++)for(let i=0;i<8;i++){
   if(out.length>=3100)break;
   const a=spot(Math.PI*j/5,i*Math.PI/4),b=spot(Math.PI*(j+1)/5,i*Math.PI/4);
   const d=spot(Math.PI*j/5,(i+1)*Math.PI/4),e=spot(Math.PI*(j+1)/5,(i+1)*Math.PI/4);
   out.push({v:[a,b,e],c:color,a:1},{v:[a,e,d],c:color,a:1});
  }
 }
 return out;
}
function animate(parts,entry,sec){
 if(!Array.isArray(parts)||!Number.isFinite(sec)||!parts.some(p=>p.name==='Taikurin kasvo suu'+tag))return false;
 const phase=((sec%4.8)+4.8)%4.8,blink=phase>4.60&&phase<4.73?.12:1;
 for(const p of parts){
  const eye=/^Taikurin kasvo (silmä|iiris|pupilli) (vasen|oikea) · D16ZB$/.test(p.name);
  const mouth=p.name==='Taikurin kasvo suu'+tag;
  if(!eye&&!mouth)continue;
  const factor=eye?blink:entry?.clip==='talk'?1+.55*Math.abs(Math.sin(sec*4.8)):1;
  if(factor===1)continue;
  const c=avg(p.points);
  p.points=p.points.map(v=>[v[0],+(c[1]+(v[1]-c[1])*factor).toFixed(7),v[2]]);
 }
 return true;
}
window.AstralMagicianModelD16ZB=Object.freeze({version:'D16ZB',details,makeParts,polygons,animate,status:()=>({geometry:'native-XYZ',basePartsPreserved:true})});
})();
