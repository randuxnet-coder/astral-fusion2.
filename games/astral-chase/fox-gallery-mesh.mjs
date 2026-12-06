// CP06d-B: convert editable Fox XYZ guide rings into explicit triangle surfaces.
// Original editable points/edges remain intact; generated surfaces are additional data.
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a);
const scale=(a,s)=>a.map(v=>v*s);
const normalize=a=>{const n=norm(a);return n>1e-10?scale(a,1/n):[1,0,0]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function principalAxes(points) {
  const center=points.reduce((sum,p)=>add(sum,p),[0,0,0]).map(v=>v/points.length);
  const covariance=Array.from({length:3},()=>[0,0,0]);
  for(const p of points){const d=sub(p,center);for(let r=0;r<3;r++)for(let c=0;c<3;c++)covariance[r][c]+=d[r]*d[c]/points.length;}
  const a=covariance.map(row=>row.slice()),v=[[1,0,0],[0,1,0],[0,0,1]];
  for(let iter=0;iter<32;iter++){
    let p=0,q=1,max=Math.abs(a[0][1]);
    for(const [r,c] of [[0,2],[1,2]])if(Math.abs(a[r][c])>max){p=r;q=c;max=Math.abs(a[r][c]);}
    if(max<1e-12)break;
    const angle=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),cs=Math.cos(angle),sn=Math.sin(angle);
    const app=cs*cs*a[p][p]-2*sn*cs*a[p][q]+sn*sn*a[q][q];
    const aqq=sn*sn*a[p][p]+2*sn*cs*a[p][q]+cs*cs*a[q][q];
    for(let k=0;k<3;k++)if(k!==p&&k!==q){const akp=cs*a[k][p]-sn*a[k][q],akq=sn*a[k][p]+cs*a[k][q];a[k][p]=a[p][k]=akp;a[k][q]=a[q][k]=akq;}
    a[p][p]=app;a[q][q]=aqq;a[p][q]=a[q][p]=0;
    for(let k=0;k<3;k++){const vp=cs*v[k][p]-sn*v[k][q],vq=sn*v[k][p]+cs*v[k][q];v[k][p]=vp;v[k][q]=vq;}
  }
  const order=[0,1,2].sort((x,y)=>a[y][y]-a[x][x]);
  let axes=order.map(i=>normalize([v[0][i],v[1][i],v[2][i]]));
  axes[1]=normalize(sub(axes[1],scale(axes[0],dot(axes[1],axes[0]))));
  axes[2]=normalize(cross(axes[0],axes[1]));
  const radii=axes.map(axis=>Math.max(...points.map(p=>Math.abs(dot(sub(p,center),axis)))));
  return {center,axes,radii};
}

function buildEllipsoidSurface(points, options={}) {
  if(!Array.isArray(points)||points.length<12||points.some(p=>!finite3(p)))throw new TypeError("fox-source-points-invalid");
  const {center,axes,radii}=principalAxes(points);
  if(radii.some(r=>!Number.isFinite(r)||r<1e-5))throw new TypeError("fox-source-degenerate-part");
  const latitudes=Number.isInteger(options.latitudes)?Math.max(4,Math.min(32,options.latitudes)):12;
  const longitudes=Number.isInteger(options.longitudes)?Math.max(8,Math.min(32,options.longitudes)):16;
  const vertices=[],normals=[],uvs=[],triangles=[];
  for(let lat=0;lat<=latitudes;lat++){
    const theta=Math.PI*lat/latitudes,st=Math.sin(theta),ct=Math.cos(theta);
    for(let lon=0;lon<longitudes;lon++){
      const phi=2*Math.PI*lon/longitudes;
      const local=[st*Math.cos(phi),ct,st*Math.sin(phi)];
      const normal=normalize(axes.reduce((sum,axis,i)=>add(sum,scale(axis,local[i]/radii[i])),[0,0,0]));
      const position=axes.reduce((sum,axis,i)=>add(sum,scale(axis,local[i]*radii[i])),center.slice());
      vertices.push(position);normals.push(normal);uvs.push([lon/longitudes,1-lat/latitudes]);
    }
  }
  for(let lat=0;lat<latitudes;lat++)for(let lon=0;lon<longitudes;lon++){
    const a=lat*longitudes+lon,b=lat*longitudes+(lon+1)%longitudes,c=(lat+1)*longitudes+lon,d=(lat+1)*longitudes+(lon+1)%longitudes;
    if(lat>0)triangles.push([a,c,b]);
    if(lat<latitudes-1)triangles.push([b,c,d]);
  }
  return {vertices,normals,uvs,triangles,frame:{center:center.slice(),axes:axes.map(axis=>axis.slice()),radii:radii.slice()},topology:"ellipsoid-surface-from-edited-xyz",sourcePointCount:points.length};
}

export function triangulateFoxLibraryPacket(packet, options={}) {
  if(!packet||typeof packet!=="object"||!Array.isArray(packet.strokes)||!packet.strokes.length)throw new TypeError("fox-library-packet-invalid");
  const strokes=packet.strokes.map((part,index)=>{
    const surface=buildEllipsoidSurface(part?.points,options);
    return {...part,triangles:surface.triangles,surfaceVertices:surface.vertices,normals:surface.normals,uvs:surface.uvs,surfaceFrame:surface.frame,surfaceTopology:surface.topology,surfaceSourcePointCount:surface.sourcePointCount};
  });
  return {...packet,strokes,meshBuild:{schema:"astral.fox.surface.v1",source:"edited-xyz-guide-rings",parts:strokes.length,triangleParts:strokes.length,vertexCount:strokes.reduce((n,p)=>n+p.surfaceVertices.length,0),triangleCount:strokes.reduce((n,p)=>n+p.triangles.length,0)}};
}
