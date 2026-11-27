// Pure instance transform. Angles in radians; rotation order X, Y, Z.
export function instanceTransform({position=[0,0,0],rotation=[0,0,0],scale=1}={}){
 const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 if(!valid(position)||!valid(rotation)||!Number.isFinite(scale)||scale<=0)throw Error('invalid instance transform');
 const p=position.slice(),r=rotation.slice();
 const [a,b,c]=r.map(Math.cos),[d,e,f]=r.map(Math.sin);
 function vector(v){
  if(!valid(v))throw Error('invalid XYZ');
  const [x,y,z]=v.map(n=>n*scale);
  const y1=a*y-d*z,z1=d*y+a*z;
  const x2=b*x+e*z1,z2=-e*x+b*z1;
  return [c*x2-f*y1,f*x2+c*y1,z2];
 }
 return Object.freeze({point(v){return vector(v).map((n,i)=>n+p[i]);},vector});
}
