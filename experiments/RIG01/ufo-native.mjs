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
 return parts;
}
