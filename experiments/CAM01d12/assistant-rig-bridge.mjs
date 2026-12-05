// CAM01d12a: inspect the existing D16L assistant's native XYZ leg parts.
// This is an adapter only: it neither edits strokes nor changes the character rig.
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const center=(part,half)=>{
  if(!part||!Array.isArray(part.points)||part.points.length<12||part.points.length%2!==0||!part.points.every(validPoint))return null;
  const n=part.points.length/2,points=part.points.slice(half*n,(half+1)*n);
  return mul(points.reduce(add,[0,0,0]),1/n);
};
const find=(parts,name)=>parts.find(p=>p?.name===name+' · D16L')||null;
const tube=(part)=>!!part&&Array.isArray(part.points)&&part.points.length>=12&&part.points.length%2===0&&part.points.every(validPoint);
const mesh=(part)=>!!part&&Array.isArray(part.points)&&part.points.length>=12&&part.points.every(validPoint);
export function inspectAssistantRig(parts){
  if(!Array.isArray(parts)||parts.length<8||!parts.every(p=>p?.actorName==='Taikurin apulainen'||p?.actorName==='Magician assistant'))return null;
  const legs=[];
  for(const side of ['Vasen','Oikea']){
    const upper=find(parts,side+' reisi'),lower=find(parts,side+' sääri');
    const toe=find(parts,side+' juhlakengän kärki'),heel=find(parts,side+' kengän korko');
    if(!tube(upper)||!tube(lower)||!mesh(toe)||!tube(heel))return null;
    const hip=center(upper,0),knee=center(upper,1),lowerStart=center(lower,0),ankle=center(lower,1);
    if(![hip,knee,lowerStart,ankle].every(validPoint)||distance(knee,lowerStart)>2e-5)return null;
    if(distance(hip,knee)<1e-5||distance(ankle,lowerStart)<1e-5)return null;
    legs.push({upper,lower,toe,heel});
  }
  return legs;
}
export function createAssistantRigBridge(nativeJoints){
  if(!nativeJoints||typeof nativeJoints.inspect!=='function')throw new TypeError('Native human-joint inspector required');
  return Object.freeze({
    inspect:nativeJoints.inspect,
    assistantInspect:inspectAssistantRig
  });
}
