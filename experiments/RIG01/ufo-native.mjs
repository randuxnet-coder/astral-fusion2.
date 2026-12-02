// RIG01e1: use original D17A geometry; no legacy transport singleton or private clock.
export function makeNativeUfo(raw,group,fit){
 if(!Array.isArray(raw)||raw.length!==298||typeof fit!=='function'||typeof group!=='string'||!group)return null;
 const parts=JSON.parse(JSON.stringify(raw)),root=parts.find(p=>p.ufoGroup==='hull'),rotor=parts.find(p=>p.ufoGroup==='rotor');
 if(!root||!rotor||new Set(parts.map(p=>p.ufoPart)).size!==298)return null;
 const id=p=>'ufo-part-'+p.ufoPart;
 for(const p of parts){
  if(!Array.isArray(p.points)||p.points.length<2||!p.points.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)))return null;
  const oldGroup=p.ufoGroup;
  p.sourceId=group+'-'+p.ufoPart;p._n3=group;p.shape=p.shape||'line';
  p.ufoNativeRig=1;
  p.ufoSubsystem=oldGroup==='rotor'?'rotor':oldGroup;
  // Independent source-ID namespace deliberately excludes legacy D17D craft discovery.
  p.jointRig={id:id(p),parent:p===root?null:oldGroup==='rotor'&&p!==rotor?id(rotor):id(root),pivotIndex:0};
  if((oldGroup==='surface'||oldGroup==='glass')&&p.points.length>=3){
   p.edges=p.points.map((_,i)=>[i,(i+1)%p.points.length]);
   p.skin=fit(p,oldGroup==='glass'?'glass':'solid')||null;
   p._ufoMaterial=p.skin;
  }
 }
 // The rotor annulus axis is a real additional XYZ vertex, not a visible spoke.
 // Preserve every original line and index; explicit edges exclude the new pivot.
 const n=rotor.points.length;
 rotor.edges=Array.from({length:n-1},(_,i)=>[i,i+1]);
 rotor.points.push([0,-.065,0]);rotor.jointRig.pivotIndex=n;
 rotor.jointRig.limits={x:[0,0],z:[0,0]};
 // Original D17A has four pairs of strut/foot geometry, not separate doors
 // or tilting motor housings. Keep all 298 parts, with each foot a child
 // of its own rigid sliding strut. +Y .12 matches the old retraction travel.
 const legs=parts.filter(p=>p.ufoGroup==='landing');
 if(legs.length!==8)return null;
 for(let i=0;i<4;i++){
  const strut=legs[2*i],foot=legs[2*i+1];
  if(strut.points.length!==3||foot.points.length!==7)return null;
  strut.ufoSubsystem=foot.ufoSubsystem='landing-'+(i+1);
  strut.jointRig.limits={x:[0,0],y:[0,0],z:[0,0]};
  strut.jointRig.slideLimits={y:[0,.12]};
  foot.jointRig.parent=id(strut);
  foot.jointRig.limits={x:[0,0],y:[0,0],z:[0,0]};
 }
 return parts;
}
