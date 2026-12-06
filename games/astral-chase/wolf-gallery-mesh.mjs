// CP-WOLF-01: generate explicit triangle surfaces from editable wolf XYZ guide rings.
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
const scale=(a,s)=>a.map(v=>v*s);
const normalize=a=>{const n=norm(a);return n>1e-10?scale(a,1/n):[1,0,0]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function axesFor(points){
 const center=points.reduce((s,p)=>add(s,p),[0,0,0]).map(v=>v/points.length);
 const covariance=Array.from({length:3},()=>[0,0,0]);
 for(const p of points){const d=sub(p,center);for(let r=0;r<3;r++)for(let c=0;c<3;c++)covariance[r][c]+=d[r]*d[c]/points.length;}
 const a=covariance.map(row=>row.slice()),v=[[1,0,0],[0,1,0],[0,0,1]];
 for(let iter=0;iter<32;iter++){
  let p=0,q=1,max=Math.abs(a[0][1]);
  for(const [r,c] of [[0,2],[1,2]])if(Math.abs(a[r][c])>max){p=r;q=c;max=Math.abs(a[r][c]);}
  if(max<1e-12)break;
  const angle=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),cs=Math.cos(angle),sn=Math.sin(angle);
  const app=cs*cs*a[p][p]-2*sn*cs*a[p][q]+sn*sn*a[q][q],aqq=sn*sn*a[p][p]+2*sn*cs*a[p][q]+cs*cs*a[q][q];
  for(let k=0;k<3;k++)if(k!==p&&k!==q){const x=cs*a[k][p]-sn*a[k][q],y=sn*a[k][p]+cs*a[k][q];a[k][p]=a[p][k]=x;a[k][q]=a[q][k]=y;}
  a[p][p]=app;a[q][q]=aqq;a[p][q]=a[q][p]=0;
  for(let k=0;k<3;k++){const x=cs*v[k][p]-sn*v[k][q],y=sn*v[k][p]+cs*v[k][q];v[k][p]=x;v[k][q]=y;}
 }
 const order=[0,1,2].sort((x,y)=>a[y][y]-a[x][x]);
 const basis=order.map(i=>normalize([v[0][i],v[1][i],v[2][i]]));
 basis[1]=normalize(sub(basis[1],scale(basis[0],dot(basis[1],basis[0]))));
 basis[2]=normalize(cross(basis[0],basis[1]));
 const radii=basis.map(axis=>Math.max(...points.map(p=>Math.abs(dot(sub(p,center),axis)))));
 return {center,basis,radii};
}
function surfaceFromRings(points,options={}){
 if(!Array.isArray(points)||points.length<12||points.some(p=>!finite3(p)))throw new TypeError("wolf-source-points-invalid");
 const {center,basis,radii}=axesFor(points);
 if(radii.some(r=>!Number.isFinite(r)||r<1e-5))throw new TypeError("wolf-source-degenerate-part");
 const lat=Number.isInteger(options.latitudes)?Math.max(4,Math.min(32,options.latitudes)):12;
 const lon=Number.isInteger(options.longitudes)?Math.max(8,Math.min(32,options.longitudes)):16;
 const vertices=[],normals=[],uvs=[],triangles=[];
 for(let y=0;y<=lat;y++){const theta=Math.PI*y/lat,st=Math.sin(theta),ct=Math.cos(theta);
  for(let x=0;x<lon;x++){const phi=2*Math.PI*x/lon,local=[st*Math.cos(phi),ct,st*Math.sin(phi)];
   const normal=normalize(basis.reduce((s,axis,i)=>add(s,scale(axis,local[i]/radii[i])),[0,0,0]));
   const position=basis.reduce((s,axis,i)=>add(s,scale(axis,local[i]*radii[i])),center.slice());
   vertices.push(position);normals.push(normal);uvs.push([x/lon,1-y/lat]);
  }
 }
 for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*lon+x,b=y*lon+(x+1)%lon,c=(y+1)*lon+x,d=(y+1)*lon+(x+1)%lon;if(y>0)triangles.push([a,c,b]);if(y<lat-1)triangles.push([b,c,d]);}
 return {vertices,normals,uvs,triangles,topology:"wolf-ellipsoid-surface-from-editable-xyz"};
}
export function triangulateWolfLibraryPacket(packet,options={}){
 if(!packet||typeof packet!=="object"||!Array.isArray(packet.strokes)||packet.strokes.length===0)throw new TypeError("wolf-library-packet-invalid");
 const strokes=packet.strokes.map(part=>{const mesh=surfaceFromRings(part?.points,options);return {...part,surfaceVertices:mesh.vertices,normals:mesh.normals,uvs:mesh.uvs,triangles:mesh.triangles,surfaceTopology:mesh.topology};});
 return {...packet,strokes,meshBuild:{schema:"astral.wolf.surface.v1",source:"editable-xyz-guide-rings",parts:strokes.length,triangleParts:strokes.length,vertexCount:strokes.reduce((n,p)=>n+p.surfaceVertices.length,0),triangleCount:strokes.reduce((n,p)=>n+p.triangles.length,0)}};
}
