// ANIM01b: model-independent local XYZ joint tree. Pure experimental module.
// Each offset is in the parent's rest coordinate system. Angles are radians.
// Per-frame joint values are absolute relative to rest, not accumulated geometry edits.
const V=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
const unit=a=>{const n=norm(a);if(!Number.isFinite(n)||n<1e-12)throw Error('invalid axis');return mul(a,1/n);};
const I=()=>[1,0,0,0,1,0,0,0,1];
const mv=(m,v)=>[0,1,2].map(i=>dot(m.slice(i*3,i*3+3),v));
const mm=(a,b)=>[0,1,2,3,4,5,6,7,8].map(i=>{const r=Math.floor(i/3),c=i%3;return a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c];});
const rot=(a,t)=>{const [x,y,z]=a,c=Math.cos(t),s=Math.sin(t),k=1-c;return [c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k];};
const euler=v=>mm(rot([0,0,1],v[2]),mm(rot([0,1,0],v[1]),rot([1,0,0],v[0])));
const limit=(v,l)=>Math.max(l[0],Math.min(l[1],v));
const L=l=>Array.isArray(l)&&l.length===2&&l.every(Number.isFinite)&&l[0]<=l[1];
const types=new Set(['fixed','hinge','spin','slide','ball']);
const idok=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_.:-]{0,79}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
export function compileRig(def){
 if(!def||!Array.isArray(def.joints)||def.joints.length<1||def.joints.length>256)throw Error('invalid joint count');
 const map=new Map(),roles=new Map(),parts=new Set();
 for(const j of def.joints){
  if(!j||!idok(j.id)||map.has(j.id)||!types.has(j.type)||!V(j.offset)||!(j.parent===null||idok(j.parent)))throw Error('invalid joint');
  const a={id:j.id,parent:j.parent,type:j.type,offset:j.offset.slice(),parts:[]};
  if(['hinge','spin','slide'].includes(j.type)){if(!V(j.axis))throw Error('invalid axis');a.axis=unit(j.axis);}
  if(['hinge','slide'].includes(j.type)){if(!L(j.limits))throw Error('limits required');a.limits=j.limits.slice();}
  if(j.type==='ball'){if(!Array.isArray(j.limits)||j.limits.length!==3||!j.limits.every(L))throw Error('XYZ limits required');a.limits=j.limits.map(x=>x.slice());}
  if(j.role!==undefined){if(!idok(j.role)||roles.has(j.role))throw Error('invalid or duplicate semantic role');roles.set(j.role,j.id);}
  if(j.parts!==undefined&&!Array.isArray(j.parts))throw Error('invalid parts');
  for(const p of j.parts||[]){if(!idok(p)||parts.has(p))throw Error('duplicate or invalid part');parts.add(p);a.parts.push(p);}
  map.set(a.id,a);
 }
 if([...map.values()].filter(j=>j.parent===null).length!==1)throw Error('one root required');
 const ordered=[],visiting=new Set(),done=new Set();
 function visit(j){if(done.has(j.id))return;if(visiting.has(j.id))throw Error('cycle');visiting.add(j.id);if(j.parent!==null){const p=map.get(j.parent);if(!p)throw Error('missing parent');visit(p);}visiting.delete(j.id);done.add(j.id);ordered.push(j);}
 for(const j of map.values())visit(j);
 const joints=ordered.map(j=>Object.freeze({...j,offset:Object.freeze(j.offset),axis:j.axis&&Object.freeze(j.axis),limits:j.limits&&Object.freeze(j.limits.map(x=>Array.isArray(x)?Object.freeze(x):x)),parts:Object.freeze(j.parts)}));
 return Object.freeze({joints:Object.freeze(joints),roles:Object.freeze(Object.fromEntries(roles))});
}
export function poseRig(rig,values={},world={position:[0,0,0],rotation:[0,0,0]}){
 if(!V(world.position)||!V(world.rotation)||!values||typeof values!=='object'||Array.isArray(values))throw Error('invalid pose');
 const ids=new Set(rig.joints.map(j=>j.id));
 for(const k of Object.keys(values))if(!ids.has(k))throw Error('unknown joint '+k);
 const frames=Object.create(null),applied=Object.create(null),bindings=Object.create(null);
 const root={position:world.position.slice(),rotation:euler(world.rotation)};
 for(const j of rig.joints){
  const parent=j.parent===null?root:frames[j.parent];
  let v=Object.hasOwn(values,j.id)?values[j.id]:(j.type==='ball'?[0,0,0]:0),local=I(),offset=j.offset;
  if(j.type==='ball'){if(!V(v))throw Error('invalid ball pose');v=v.map((x,i)=>limit(x,j.limits[i]));local=euler(v);}
  else {if(!Number.isFinite(v))throw Error('invalid scalar pose');
   if(j.type==='fixed'){if(v!==0)throw Error('fixed joint cannot move');}
   else if(j.type==='slide'){v=limit(v,j.limits);offset=add(offset,mul(j.axis,v));}
   else {if(j.type==='hinge')v=limit(v,j.limits);local=rot(j.axis,v%(2*Math.PI));}
  }
  const position=add(parent.position,mv(parent.rotation,offset)),rotation=mm(parent.rotation,local);
  if(!V(position)||!rotation.every(Number.isFinite))throw Error('nonfinite transform');
  frames[j.id]={position,rotation};applied[j.id]=v;
  for(const p of j.parts)bindings[p]=j.id;
 }
 return {frames,applied,bindings};
}
export function transformPoint(frame,local){if(!V(local))throw Error('invalid point');const result=add(frame.position,mv(frame.rotation,local));if(!V(result))throw Error('nonfinite point');return result;}
export function mapClip(rig,channels){
 if(!channels||typeof channels!=='object'||Array.isArray(channels))throw Error('invalid channels');
 const values=Object.create(null),missing=[];
 for(const [role,value] of Object.entries(channels)){
  if(Object.hasOwn(rig.roles,role))values[rig.roles[role]]=value;else missing.push(role);
 }
 return {values,missing};
}
