/* Original Astral Pupu XYZ geometry from checkpoint dpl_7GqnHgx65d4g2GBApYH1tgXbdNgC. */
(()=>{'use strict';
 function p37Part(fi,enName,shape,points,edges,color){
  return {points,edges,color,width:.008,shape,
   _pupuSandbox:1,_pupuPartName:{fi,en:enName}};
 }
 function p37Ellipsoid(fi,enName,c,r,color){
  const p=[],edges=[],n=16;

  // Three real 3D circular-section rings. No image, texture or 2D source shape.
  for(const plane of [0,1,2]){
   const start=p.length;
   for(let j=0;j<n;j++){
    const t=2*Math.PI*j/n,cs=Math.cos(t),sn=Math.sin(t);
    const q=plane===0?[r[0]*cs,r[1]*sn,0]:plane===1?[r[0]*cs,0,r[2]*sn]:[0,r[1]*cs,r[2]*sn];
    p.push([c[0]+q[0],c[1]+q[1],c[2]+q[2]]);
   }
   for(let j=0;j<n;j++)edges.push([start+j,start+(j+1)%n]);
  }
  return p37Part(fi,enName,'sphere',p,edges,color);
 }
 function p37Curve(fi,enName,points,color){
  const edges=[];for(let i=1;i<points.length;i++)edges.push([i-1,i]);
  return p37Part(fi,enName,'line',points,edges,color);
 }
 function p37Arc(fi,enName,c,rx,ry,start,end,color,z=.32){
  const pts=[];for(let i=0;i<=12;i++){const a=start+(end-start)*i/12;pts.push([c[0]+Math.cos(a)*rx,c[1]+Math.sin(a)*ry,z]);}
  return p37Curve(fi,enName,pts,color);
 }
 function p37Parts(offset=0){
  const parts=[],w='#f1e9d1',line='#badcdd',accent='#efb8c6',dark='#233f59',belly='#d6ecea';
  const E=(fi,eng,c,r,color)=>parts.push(p37Ellipsoid(fi,eng,[c[0]+offset,c[1],c[2]],r,color));
  const C=(fi,eng,coords,color)=>parts.push(p37Curve(fi,eng,coords.map(q=>[q[0]+offset,q[1],q[2]]),color));
  const A=(fi,eng,c,rx,ry,t1,t2,col,z)=>parts.push(p37Arc(fi,eng,[c[0]+offset,c[1],c[2]],rx,ry,t1,t2,col,z));
  E('Vartalo','Body',[0,-.34,0],[.43,.56,.27],w);
  E('Vatsa','Belly',[0,-.39,.26],[.29,.39,.045],belly);
  E('Vasen käsi','Left arm',[-.39,-.25,.04],[.13,.30,.13],line);
  E('Oikea käsi','Right arm',[.39,-.25,.04],[.13,.30,.13],line);
  E('Vasen tassu','Left foot',[-.26,-.83,.19],[.23,.13,.17],w);
  E('Oikea tassu','Right foot',[.26,-.83,.19],[.23,.13,.17],w);
  E('Häntä','Tail',[.43,-.62,-.22],[.22,.22,.22],w);
  E('Pää','Head',[0,.42,.06],[.37,.35,.27],w);
  E('Vasen korva','Left ear',[-.20,1.00,-.02],[.15,.46,.11],w);
  E('Oikea korva','Right ear',[.20,1.00,-.02],[.15,.46,.11],w);
  E('Vasemman korvan sisus','Inner left ear',[-.20,1.02,.099],[.075,.36,.018],accent);
  E('Oikean korvan sisus','Inner right ear',[.20,1.02,.099],[.075,.36,.018],accent);
  E('Vasen poski','Left cheek',[-.19,.23,.28],[.18,.13,.048],belly);
  E('Oikea poski','Right cheek',[.19,.23,.28],[.18,.13,.048],belly);
  E('Vasen silmä','Left eye',[-.13,.48,.328],[.047,.067,.028],dark);
  E('Oikea silmä','Right eye',[.13,.48,.328],[.047,.067,.028],dark);
  E('Nenä','Nose',[0,.30,.36],[.075,.05,.025],accent);
  A('Vasen suu','Left smile',[-.065,.20,.365],.071,.067,Math.PI*.98,Math.PI*.04,dark,.365);
  A('Oikea suu','Right smile',[.065,.20,.365],.071,.067,Math.PI*.98,Math.PI*.04,dark,.365);
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const y=.25+(i-1)*.065;
    C((side<0?'Vasen':'Oikea')+' viiksi '+(i+1),(side<0?'Left':'Right')+' whisker '+(i+1),
      [[side*.22,y,.354],[side*.35,y+(.5-i)*.025,.355],[side*(.51+i*.025),y+(1-i)*.04,.356]],line);
   }
  }
  return parts;
 }
function rabbit(en){
 return p37Parts().map(part=>({...part,name:part._pupuPartName[en?'en':'fi'],
  points:part.points.map(([x,y,z])=>[x*.144,(y+.96)*.144,z*.144]),width:.0025}));
}
function geometry(data,label){
 if(!Array.isArray(data)||!data.length||data.length>100)throw Error('model');
 let total=0;const group='n3-character-'+crypto.randomUUID();
 return data.map((s,i)=>{
  if(!Array.isArray(s?.points)||s.points.length<2||s.points.length>3000||
   (total+=s.points.length)>10000||!s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=12)))throw Error('XYZ');
  const edges=s.edges??s.points.slice(1).map((_,j)=>[j,j+1]);
  if(!Array.isArray(edges)||edges.length>6000||!edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(j=>Number.isInteger(j)&&j>=0&&j<s.points.length)))throw Error('edges');
  return {name:String(s.name||label).slice(0,80),actorName:label,sourceId:group+'-'+i,sourceCharacterId:typeof s.sourceCharacterId==='string'&&s.sourceCharacterId?s.sourceCharacterId:typeof s.sourceId==='string'?s.sourceId:'',_n3:group,
   libraryModel:typeof s.libraryModel==='string'?s.libraryModel:'',jointName:typeof s.jointName==='string'?s.jointName:'',
   parentJoint:typeof s.parentJoint==='string'?s.parentJoint:null,material:typeof s.material==='string'?s.material:'',texture:s.texture&&typeof s.texture==='object'?JSON.parse(JSON.stringify(s.texture)):null,editable:s.editable===true,
   shape:s.shape==='sphere'?'sphere':'line',points:s.points.map(p=>p.slice()),edges:edges.map(e=>e.slice()),width:.003,
   color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#cfdec9'};
 });
}
function orbit(point,center,time,motion){
 const a=time*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
 return [center[0]+.46*c+point[0]*c+point[2]*s,
 center[1]+point[1]+(window.AstralCharacterMotionD07c?.hop?.(time,motion?.period)?.height??.14*Math.abs(Math.sin(time*Math.PI*1.5))),
 center[2]+.46*s-point[0]*s+point[2]*c];
}
function contacts(particles,targets,intersect){
 const hits=[];
 for(const target of targets)for(const p of particles){
  const at=intersect(p,target);if(at!==null)hits.push({at,id:p.id,source:p.sourceActorId,target:target.id,type:'contact'});
 }
 return hits.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)||a.target.localeCompare(b.target));
}
window.AstralCity=Object.freeze({rabbit,geometry,orbit,contacts});
})();
