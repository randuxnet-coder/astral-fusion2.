import {buildGameRabbitRig,readEditedRabbitParts} from "./rabbit-character.mjs";
import {composeRabbitTransform,composeRabbitJointTransform} from "./rabbit-rig.mjs";
import {buildFoxRig} from "./fox-rig.mjs";
import {buildSnakeRig,getSnakeTunnelProgress,getSnakeGardenEmergence} from "./snake-rig.mjs";
// Astral Chase 3D renderer — dependency-free WebGL prototype.
const VERT = `attribute vec3 aPosition;
attribute vec2 aUv;
attribute vec3 aNormal;
attribute vec3 aColor;
uniform mat4 uVP;
uniform mat4 uModel;
uniform mat3 uNormalMatrix;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vColor;
void main(){ vUv=aUv; vNormal=uNormalMatrix*aNormal; vColor=aColor; gl_Position = uVP * uModel * vec4(aPosition,1.0); }`;
const FRAG = `precision mediump float;
uniform vec4 uColor;
uniform sampler2D uTexture;
uniform sampler2D uImageTexture;
uniform float uUseTexture;
uniform float uUseImage;
uniform float uPattern;
uniform float uPatternScale;
uniform float uPatternIntensity;
uniform float uPatternRotation;
uniform vec3 uPatternTint;
uniform float uPatternTintEnabled;
uniform float uPattern2;
uniform float uPatternScale2;
uniform float uPatternIntensity2;
uniform float uPatternRotation2;
uniform float uPattern3;
uniform float uPatternScale3;
uniform float uPatternIntensity3;
uniform float uPatternRotation3;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vColor;
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float patternShade(vec2 uv,float pattern,float scale,float rotation){
 vec2 p=uv*scale;float cs=cos(rotation),sn=sin(rotation);p=mat2(cs,-sn,sn,cs)*p;
 vec2 cell=fract(p),grid=floor(p);float shade=1.0;
 if(pattern>0.5&&pattern<1.5)shade=.82+.18*(.5+.5*sin(p.y*18.0+sin(p.x*7.0)*1.5));
 else if(pattern<2.5&&pattern>1.5){float d=abs(cell.x-.5)+abs(cell.y-.5);shade=d>.43?.62:.9+.1*hash21(grid);}
 else if(pattern<3.5&&pattern>2.5)shade=.62+.38*(.5+.5*sin(p.x*6.0));
 else if(pattern<4.5&&pattern>3.5){vec2 d=cell-.5;shade=dot(d,d)<.075?.62:.97;}
 else if(pattern<5.5&&pattern>4.5)shade=hash21(grid)>.78?.62:.98;
 else if(pattern<6.5&&pattern>5.5)shade=mod(grid.x+grid.y,2.0)<1.0?1.0:.68;
 else if(pattern<7.5&&pattern>6.5)shade=.76+.24*(sin(p.x*18.0)*sin(p.y*18.0)>.0?1.0:.45);
 else if(pattern<8.5&&pattern>7.5)shade=.72+.28*(.5+.5*sin(length(vec2(p.x,p.y*.34))*5.0));
 else if(pattern<9.5&&pattern>8.5)shade=.72+.28*hash21(floor(p*2.0));
 else if(pattern<10.5&&pattern>9.5)shade=.72+.28*hash21(floor(p*5.0));
 return shade;
}
void main(){
 vec4 texel=texture2D(uTexture,vUv);
 vec4 imageTexel=texture2D(uImageTexture,vUv);
 float shade=patternShade(vUv,uPattern,uPatternScale,uPatternRotation);
 shade*=mix(1.0,patternShade(vUv,uPattern2,uPatternScale2,uPatternRotation2),uPatternIntensity2);
 shade*=mix(1.0,patternShade(vUv,uPattern3,uPatternScale3,uPatternRotation3),uPatternIntensity3);
 vec3 base=uColor.rgb*vColor*mix(vec3(1.0),texel.rgb,uUseTexture);
 base*=mix(1.0,shade,uPatternIntensity);
 base=mix(base,base*uPatternTint,uPatternTintEnabled*uPatternIntensity*.22);
 base=mix(base,imageTexel.rgb,imageTexel.a*uUseImage);
 vec3 n=normalize(vNormal);
 float light=.42+.58*max(dot(n,normalize(vec3(-.4,.8,.5))),0.0);
 gl_FragColor=vec4(base*light,uColor.a*mix(1.0,texel.a,uUseTexture));
}`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
function perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far),o=new Float32Array(16);o[0]=f/aspect;o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf;return o}
function lookAt(eye,target,up){const z=norm(sub(eye,target)),x=norm(cross(up,z)),y=cross(z,x),o=new Float32Array(16);o[0]=x[0];o[1]=y[0];o[2]=z[0];o[4]=x[1];o[5]=y[1];o[6]=z[1];o[8]=x[2];o[9]=y[2];o[10]=z[2];o[12]=-dot(x,eye);o[13]=-dot(y,eye);o[14]=-dot(z,eye);o[15]=1;return o}
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
export function buildCubeVertices(){
  const faces=[
    [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
    [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
    [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
    [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],
    [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],
    [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]
  ];
  const p=[];for(const [a,b,c,d] of faces)p.push(...a,...b,...c,...a,...c,...d);
  return new Float32Array(p);
}
export function buildSphereVertices(rows=12,cols=16){const p=[];for(let y=0;y<rows;y++){const v0=y/rows*Math.PI,v1=(y+1)/rows*Math.PI;for(let x=0;x<cols;x++){const u0=x/cols*Math.PI*2,u1=(x+1)/cols*Math.PI*2;const at=(v,u)=>[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];const a=at(v0,u0),b=at(v1,u0),c=at(v1,u1),d=at(v0,u1);p.push(...a,...b,...c,...a,...c,...d)}}return new Float32Array(p)}
export function buildSphereUVs(rows=12,cols=16){const p=[];for(let y=0;y<rows;y++){const v0=y/rows,v1=(y+1)/rows;for(let x=0;x<cols;x++){const u0=x/cols,u1=(x+1)/cols;const a=[u0,1-v0],b=[u0,1-v1],c=[u1,1-v1],d=[u1,1-v0];p.push(...a,...b,...c,...a,...c,...d)}}return new Float32Array(p)}
export function buildSphereNormals(rows=12,cols=16){const p=buildSphereVertices(rows,cols),n=new Float32Array(p.length);for(let i=0;i<p.length;i+=3){const length=Math.hypot(p[i],p[i+1],p[i+2])||1;n[i]=p[i]/length;n[i+1]=p[i+1]/length;n[i+2]=p[i+2]/length}return n}
export function buildConeVertices(segments=16){const p=[];for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;p.push(0,.65,0,Math.cos(a)*.42,-.55,Math.sin(a)*.42,Math.cos(b)*.42,-.55,Math.sin(b)*.42,0,-.55,0,Math.cos(b)*.42,-.55,Math.sin(b)*.42,Math.cos(a)*.42,-.55,Math.sin(a)*.42)}return new Float32Array(p)}
export function buildCapsuleVertices(rows=12,cols=16){
 const p=[],uv=[],normals=[];
 const rings=[[-1,0],[-.94,.34],[-.78,.85],[-.5,1],[.5,1],[.78,.85],[.94,.34],[1,0]];
 for(let y=0;y<rings.length-1;y++)for(let x=0;x<cols;x++){
  const u0=x/cols,u1=(x+1)/cols,a=u0*Math.PI*2,b=u1*Math.PI*2;
  const point=(ring,angle)=>[Math.cos(angle)*ring[1],ring[0],Math.sin(angle)*ring[1]];
  const v0=1-y/(rings.length-1),v1=1-(y+1)/(rings.length-1);
  const a0=point(rings[y],a),b0=point(rings[y+1],a),c0=point(rings[y+1],b),d0=point(rings[y],b);
  p.push(...a0,...b0,...c0,...a0,...c0,...d0);
  uv.push(u0,v0,u0,v1,u1,v1,u0,v0,u1,v1,u1,v0);
  const normal=(index,angle)=>{const prev=rings[Math.max(0,index-1)],next=rings[Math.min(rings.length-1,index+1)],slope=(next[1]-prev[1])/(next[0]-prev[0]||1),v=[Math.cos(angle),-slope,Math.sin(angle)],length=Math.hypot(...v)||1;return v.map(x=>x/length)};
  for(const [index,angle] of [[y,a],[y+1,a],[y+1,b],[y,a],[y+1,b],[y,b]])normals.push(...normal(index,angle));
 }
 return{vertices:new Float32Array(p),uvs:new Float32Array(uv),normals:new Float32Array(normals)};
}
export const RABBIT_MERGED_SKIN_PARTS=Object.freeze([
 "pelvis","torso","chest","neck","head","muzzle","ear_left","ear_right",
 "shoulder_left","shoulder_right","upper_arm_left","upper_arm_right",
 "elbow_left","elbow_right","forearm_left","forearm_right",
 "hip_left","hip_right","thigh_left","thigh_right","knee_left","knee_right",
 "shin_left","shin_right","front_paw_left","front_paw_right",
 "hind_paw_left","hind_paw_right","tail"
]);
const RABBIT_MERGED_SKIN_SET=new Set(RABBIT_MERGED_SKIN_PARTS);
const RABBIT_SKIN_RADIUS={
 pelvis:.72,torso:.82,chest:.68,neck:.54,head:.64,muzzle:.42,
 ear_left:.48,ear_right:.48,shoulder_left:.42,shoulder_right:.42,
 upper_arm_left:.44,upper_arm_right:.44,elbow_left:.38,elbow_right:.38,
 forearm_left:.43,forearm_right:.43,hip_left:.44,hip_right:.44,
 thigh_left:.52,thigh_right:.52,knee_left:.40,knee_right:.40,
 shin_left:.44,shin_right:.44,front_paw_left:.40,front_paw_right:.40,
 hind_paw_left:.44,hind_paw_right:.44,tail:.38
};
export function buildRabbitBodyMesh(resolution=30){
 const shapes=[
  {c:[0,.405,-.17],r:[.345,.405,.535]},{c:[0,.285,.105],r:[.325,.285,.345]},
  {c:[0,.475,-.405],r:[.265,.275,.245]},{c:[0,.54,-.62],r:[.17,.20,.18]},
  {c:[-.225,.43,-.255],r:[.155,.205,.205]},{c:[.225,.43,-.255],r:[.155,.205,.205]},
  {c:[-.185,.255,.19],r:[.19,.235,.205]},{c:[.185,.255,.19],r:[.19,.235,.205]},
  {c:[-.245,.385,-.37],r:[.118,.205,.125]},{c:[.245,.385,-.37],r:[.118,.205,.125]},
  {c:[-.205,.10,.215],r:[.145,.225,.155]},{c:[.205,.10,.215],r:[.145,.225,.155]},
  // Head, muzzle and both ears are part of the same deformable skin.
  {c:[0,.68,-.74],r:[.285,.275,.29]},{c:[0,.605,-.96],r:[.16,.105,.12]},
  {c:[-.12,.925,-.725],r:[.085,.30,.075]},{c:[.12,.925,-.725],r:[.085,.30,.075]},
  // Elbows, forearms, knees, shins and paws close the limb transitions.
  {c:[-.245,.215,-.37],r:[.085,.085,.085]},{c:[.245,.215,-.37],r:[.085,.085,.085]},
  {c:[-.245,.125,-.37],r:[.082,.16,.085]},{c:[.245,.125,-.37],r:[.082,.16,.085]},
  {c:[-.205,-.09,.215],r:[.105,.105,.105]},{c:[.205,-.09,.215],r:[.105,.105,.105]},
  {c:[-.205,-.19,.215],r:[.095,.17,.10]},{c:[.205,-.19,.215],r:[.095,.17,.10]},
  {c:[-.245,-.025,-.395],r:[.105,.075,.15]},{c:[.245,-.025,-.395],r:[.105,.075,.15]},
  {c:[-.205,-.35,.18],r:[.13,.075,.19]},{c:[.205,-.35,.18],r:[.13,.075,.19]},
  {c:[0,.40,.34],r:[.16,.16,.16]}
 ];
 const bounds=[[-.58,.58],[-.58,1.32],[-1.25,.62]],step=bounds.map(([a,b])=>(b-a)/resolution);
 const dims=step.map((_,i)=>Math.ceil((bounds[i][1]-bounds[i][0])/step[i])+1);
 const field=(x,y,z)=>{let d=Infinity;for(const q of shapes){const dx=(x-q.c[0])/q.r[0],dy=(y-q.c[1])/q.r[1],dz=(z-q.c[2])/q.r[2],k0=Math.hypot(dx,dy,dz),k1=Math.hypot(dx/q.r[0],dy/q.r[1],dz/q.r[2]),sd=k0*(k0-1)/(k1||1),h=Number.isFinite(d)?Math.max(0,Math.min(1,.5+.5*(sd-d)/.17)):0;d=Number.isFinite(d)?sd*(1-h)+d*h-.17*h*(1-h):sd}return d};
 const vertices=[],uvs=[],colors=[],indices=[],vertexMap=new Map(),tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]],corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const interp=(a,b,da,db)=>{const t=da/(da-db);return a.map((v,i)=>v+(b[i]-v)*t)};
 const normals=[];
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 const blob=(p,c,r)=>{const d=Math.hypot((p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]);return 1-smooth(1.0,1.34,d)};
 const addVertex=p=>{
  const key=p.map(v=>Math.round(v*1e5)).join(",");
  if(vertexMap.has(key))return vertexMap.get(key);
  const index=vertices.length/3;vertexMap.set(key,index);
  vertices.push(...p);uvs.push((p[0]+.58)/1.16,(p[1]+.58)/1.90);
  const cream=Math.max(blob(p,[0,.605,-.96],[.17,.12,.13]),blob(p,[-.245,-.025,-.395],[.12,.09,.16]),blob(p,[.245,-.025,-.395],[.12,.09,.16]),blob(p,[-.205,-.35,.18],[.145,.09,.20]),blob(p,[.205,-.35,.18],[.145,.09,.20]),blob(p,[0,.40,.34],[.17,.17,.17]));
  colors.push(.91+.09*cream,.84+.10*cream,.69+.13*cream);
  const e=Math.min(...step)*.45,g=[field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)],length=Math.hypot(...g)||1;
  normals.push(g[0]/length,g[1]/length,g[2]/length);return index;
 };
 const emit=(a,b,c)=>{
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],area=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);
  if(area<1e-10)return;
  indices.push(addVertex(a),addVertex(b),addVertex(c));
 };
 for(let z=0;z<dims[2]-1;z++)for(let y=0;y<dims[1]-1;y++)for(let x=0;x<dims[0]-1;x++){
  const pts=corners.map(([cx,cy,cz])=>[bounds[0][0]+(x+cx)*step[0],bounds[1][0]+(y+cy)*step[1],bounds[2][0]+(z+cz)*step[2]]),ds=pts.map((p,i)=>{const [cx,cy,cz]=corners[i],gridIndex=(x+cx)+dims[0]*((y+cy)+dims[1]*(z+cz)),jitter=((Math.imul(gridIndex+1,2654435761)>>>0)/4294967295-.5)*1e-4;return field(...p)+jitter});
  for(const ids of tetra){const inside=ids.filter(i=>ds[i]<0),outside=ids.filter(i=>ds[i]>=0);if(!inside.length||!outside.length)continue;
   if(inside.length===1){const a=inside[0],p=outside.map(b=>interp(pts[a],pts[b],ds[a],ds[b]));emit(p[0],p[1],p[2])}
   else if(inside.length===3){const a=outside[0],p=inside.map(b=>interp(pts[a],pts[b],ds[a],ds[b]));emit(p[0],p[2],p[1])}
   else{const [a,b]=inside,[c,d]=outside,p=interp(pts[a],pts[c],ds[a],ds[c]),q=interp(pts[a],pts[d],ds[a],ds[d]),r=interp(pts[b],pts[c],ds[b],ds[c]),t=interp(pts[b],pts[d],ds[b],ds[d]);emit(p,q,r);emit(q,t,r)}
  }
 }
 return{vertices:new Float32Array(vertices),uvs:new Float32Array(uvs),normals:new Float32Array(normals),colors:new Float32Array(colors),indices:new Uint16Array(indices)};
}

export function analyzeTriangleMesh(mesh,tolerance=1e-5){
 const positions=mesh.vertices,indices=mesh.indices||Uint32Array.from({length:positions.length/3},(_,i)=>i),vertexIds=new Map(),edges=new Map(),parent=[],rank=[];
 const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x};
 const unite=(a,b)=>{a=find(a);b=find(b);if(a===b)return;if(rank[a]<rank[b])[a,b]=[b,a];parent[b]=a;if(rank[a]===rank[b])rank[a]++};
 const idAt=vertex=>{
  const offset=vertex*3,x=Math.round(positions[offset]/tolerance),y=Math.round(positions[offset+1]/tolerance),z=Math.round(positions[offset+2]/tolerance),key=x+","+y+","+z;
  if(!vertexIds.has(key)){const id=parent.length;vertexIds.set(key,id);parent.push(id);rank.push(0)}
  return vertexIds.get(key);
 };
 let degenerateTriangles=0;
 for(let i=0;i<indices.length;i+=3){
  const offsets=[indices[i]*3,indices[i+1]*3,indices[i+2]*3],ids=[idAt(indices[i]),idAt(indices[i+1]),idAt(indices[i+2])];
  const ax=positions[offsets[1]]-positions[offsets[0]],ay=positions[offsets[1]+1]-positions[offsets[0]+1],az=positions[offsets[1]+2]-positions[offsets[0]+2];
  const bx=positions[offsets[2]]-positions[offsets[0]],by=positions[offsets[2]+1]-positions[offsets[0]+1],bz=positions[offsets[2]+2]-positions[offsets[0]+2];
  if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)<tolerance*tolerance)degenerateTriangles++;
  for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){unite(a,b);const key=a<b?a+","+b:b+","+a;edges.set(key,(edges.get(key)||0)+1)}
 }
 let boundaryEdges=0,nonManifoldEdges=0;
 for(const count of edges.values()){if(count===1)boundaryEdges++;else if(count!==2)nonManifoldEdges++}
 const components=new Set(parent.map((_,id)=>find(id))).size;
 return{vertices:vertexIds.size,triangles:indices.length/3,edges:edges.size,components,boundaryEdges,nonManifoldEdges,degenerateTriangles};
}
const IDENTITY4=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function invertSkinMatrix(m){
 const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10];
 const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=c*h-b*i,E=a*i-c*g,F=b*g-a*h,G=b*f-c*e,H=c*d-a*f,I=a*e-b*d,det=a*A+b*B+c*C;
 if(!Number.isFinite(det)||Math.abs(det)<1e-10)return IDENTITY4();
 const q=1/det,o=IDENTITY4();
 o[0]=A*q;o[4]=D*q;o[8]=G*q;o[1]=B*q;o[5]=E*q;o[9]=H*q;o[2]=C*q;o[6]=F*q;o[10]=I*q;
 const x=m[12],y=m[13],z=m[14];o[12]=-(o[0]*x+o[4]*y+o[8]*z);o[13]=-(o[1]*x+o[5]*y+o[9]*z);o[14]=-(o[2]*x+o[6]*y+o[10]*z);return o;
}
const transformSkinPoint=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const transformSkinVector=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];
function rabbitJointWorld(rig){
 const world=new Map(),identity=IDENTITY4();
 for(const bone of rig){const local=bone.name==="root"?identity:composeRabbitJointTransform(bone.transform),parent=bone.parent?world.get(bone.parent):identity;world.set(bone.name,multiply(parent,local))}
 return world;
}
export function analyzeRabbitSkinBind(rig){
 const world=rabbitJointWorld(rig);
 return RABBIT_MERGED_SKIN_PARTS.map(name=>{
  const matrix=world.get(name);if(!matrix)return{name,missing:true,delta:Infinity};
  const identity=multiply(matrix,invertSkinMatrix(matrix));
  let delta=0;for(let i=0;i<16;i++)delta=Math.max(delta,Math.abs(identity[i]-(i%5===0?1:0)));
  return{name,delta};
 });
}
const RABBIT_SKIN_JOINTS=RABBIT_MERGED_SKIN_PARTS;

export function buildRabbitSkinWeights(mesh,joints){
 const vertexCount=mesh.vertices.length/3,indices=new Uint8Array(vertexCount*4),weights=new Float32Array(vertexCount*4);
 for(let vertex=0;vertex<vertexCount;vertex++){
  const offset=vertex*3,p=[mesh.vertices[offset],mesh.vertices[offset+1],mesh.vertices[offset+2]];
  const candidates=joints.map((joint,index)=>{
   const d=Math.hypot(p[0]-joint.center[0],p[1]-joint.center[1],p[2]-joint.center[2]),radius=joint.radius||.5;
   const falloff=Math.max(0,1-(d/radius)*(d/radius));
   return{index,d,score:falloff*falloff/Math.pow(Math.max(d,.045),2.0)};
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,4);
  // A vertex outside every anatomical influence region still receives a stable nearest-joint fallback.
  const selected=candidates.length?candidates:joints.map((joint,index)=>({index,d:Math.hypot(p[0]-joint.center[0],p[1]-joint.center[1],p[2]-joint.center[2]),score:0})).sort((a,b)=>a.d-b.d).slice(0,4);
  const raw=selected.map(item=>item.score>0?item.score:1/Math.pow(Math.max(item.d,.055),2.2)),sum=raw.reduce((a,b)=>a+b,0)||1;
  for(let k=0;k<selected.length;k++){indices[vertex*4+k]=selected[k].index;weights[vertex*4+k]=raw[k]/sum}
 }
 return{indices,weights};
}
export function buildRabbitSkinDeformer(mesh,restRig){
 const restWorld=rabbitJointWorld(restRig),joints=RABBIT_SKIN_JOINTS.filter(name=>restWorld.has(name)).map(name=>({name,inverse:invertSkinMatrix(restWorld.get(name)),center:[restWorld.get(name)[12],restWorld.get(name)[13],restWorld.get(name)[14]],radius:RABBIT_SKIN_RADIUS[name]||.5}));
 const vertexCount=mesh.vertices.length/3,{indices,weights}=buildRabbitSkinWeights(mesh,joints);
 const deltas=joints.map(()=>IDENTITY4()),normalDeltas=joints.map(()=>IDENTITY4());
 const baseNormals=mesh.normals,vertices=new Float32Array(mesh.vertices.length),normals=new Float32Array(baseNormals.length),result={vertices,uvs:mesh.uvs,normals};
 return currentRig=>{
  const currentWorld=rabbitJointWorld(currentRig);
  for(let j=0;j<joints.length;j++){deltas[j]=multiply(currentWorld.get(joints[j].name)||IDENTITY4(),joints[j].inverse);normalDeltas[j]=invertSkinMatrix(deltas[j]);}
  for(let vertex=0;vertex<vertexCount;vertex++){
   const offset=vertex*3,io=vertex*4,x=mesh.vertices[offset],y=mesh.vertices[offset+1],z=mesh.vertices[offset+2],nx=baseNormals[offset],ny=baseNormals[offset+1],nz=baseNormals[offset+2];
   let px=0,py=0,pz=0,vx=0,vy=0,vz=0;
   for(let k=0;k<4;k++){
    const weight=weights[io+k];if(weight===0)continue;
    const m=deltas[indices[io+k]],normal=normalDeltas[indices[io+k]];
    px+=(m[0]*x+m[4]*y+m[8]*z+m[12])*weight;
    py+=(m[1]*x+m[5]*y+m[9]*z+m[13])*weight;
    pz+=(m[2]*x+m[6]*y+m[10]*z+m[14])*weight;
    // Normals use the inverse-transpose of each joint's deformation matrix.
    vx+=(normal[0]*nx+normal[1]*ny+normal[2]*nz)*weight;
    vy+=(normal[4]*nx+normal[5]*ny+normal[6]*nz)*weight;
    vz+=(normal[8]*nx+normal[9]*ny+normal[10]*nz)*weight;
   }
   const length=Math.hypot(vx,vy,vz)||1;
   vertices[offset]=px;vertices[offset+1]=py;vertices[offset+2]=pz;
   normals[offset]=vx/length;normals[offset+1]=vy/length;normals[offset+2]=vz/length;
  }
  return result;
 };
}

export function createScene3D(canvas){
  const gl=canvas.getContext("webgl",{antialias:true,alpha:false});
  if(!gl)throw new Error("WebGL ei ole käytettävissä tässä selaimessa.");
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,"aPosition"),uvLoc=gl.getAttribLocation(program,"aUv"),normalLoc=gl.getAttribLocation(program,"aNormal"),colorAttrLoc=gl.getAttribLocation(program,"aColor"),vpLoc=gl.getUniformLocation(program,"uVP"),modelLoc=gl.getUniformLocation(program,"uModel"),normalMatrixLoc=gl.getUniformLocation(program,"uNormalMatrix"),colorLoc=gl.getUniformLocation(program,"uColor"),textureLoc=gl.getUniformLocation(program,"uTexture"),imageTextureLoc=gl.getUniformLocation(program,"uImageTexture"),useTextureLoc=gl.getUniformLocation(program,"uUseTexture"),useImageLoc=gl.getUniformLocation(program,"uUseImage"),patternLoc=gl.getUniformLocation(program,"uPattern"),patternScaleLoc=gl.getUniformLocation(program,"uPatternScale"),patternIntensityLoc=gl.getUniformLocation(program,"uPatternIntensity"),patternRotationLoc=gl.getUniformLocation(program,"uPatternRotation"),patternTintLoc=gl.getUniformLocation(program,"uPatternTint"),patternTintEnabledLoc=gl.getUniformLocation(program,"uPatternTintEnabled"),pattern2Loc=gl.getUniformLocation(program,"uPattern2"),patternScale2Loc=gl.getUniformLocation(program,"uPatternScale2"),patternIntensity2Loc=gl.getUniformLocation(program,"uPatternIntensity2"),patternRotation2Loc=gl.getUniformLocation(program,"uPatternRotation2"),pattern3Loc=gl.getUniformLocation(program,"uPattern3"),patternScale3Loc=gl.getUniformLocation(program,"uPatternScale3"),patternIntensity3Loc=gl.getUniformLocation(program,"uPatternIntensity3"),patternRotation3Loc=gl.getUniformLocation(program,"uPatternRotation3");
  const mesh=(data,uvs=null,normals=null,colors=null,indices=null)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const ub=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,uvs||new Float32Array(data.length/3*2),gl.STATIC_DRAW);const generated=normals||new Float32Array(data.length);if(!normals){for(let i=0;i<data.length;i+=9){const ax=data[i+3]-data[i],ay=data[i+4]-data[i+1],az=data[i+5]-data[i+2],bx=data[i+6]-data[i],by=data[i+7]-data[i+1],bz=data[i+8]-data[i+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1;for(let j=0;j<3;j++)generated.set([nx/len,ny/len,nz/len],i+j*3)}}const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,generated,gl.STATIC_DRAW);const cb=gl.createBuffer(),colorData=colors||new Float32Array(data.length).fill(1);gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,colorData,gl.STATIC_DRAW);const ib=indices?gl.createBuffer():null;if(ib){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)}return{buffer:b,uvBuffer:ub,normalBuffer:nb,colorBuffer:cb,indicesBuffer:ib,indexType:gl.UNSIGNED_SHORT,count:indices?indices.length:data.length/3}};
  const capsule=buildCapsuleVertices();
  const rabbitBody=buildRabbitBodyMesh();
  const rabbitRestRig=buildGameRabbitRig({tick:0,player:{facing:"right",jumping:false}},[]);
  const deformRabbitBody=buildRabbitSkinDeformer(rabbitBody,rabbitRestRig);
  const meshes={cube:mesh(buildCubeVertices()),sphere:mesh(buildSphereVertices(),buildSphereUVs(),buildSphereNormals()),cone:mesh(buildConeVertices()),capsule:mesh(capsule.vertices,capsule.uvs,capsule.normals),rabbitBody:mesh(rabbitBody.vertices,rabbitBody.uvs,rabbitBody.normals,rabbitBody.colors,rabbitBody.indices)};
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uvLoc);gl.enableVertexAttribArray(colorAttrLoc);gl.enable(gl.DEPTH_TEST);gl.clearDepth(1);
  function createFurTexture(){
    const c=document.createElement("canvas");c.width=128;c.height=128;const ctx=c.getContext("2d");
    ctx.fillStyle="#fff8eb";ctx.fillRect(0,0,128,128);
    let seed=0x5a17c9;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<1150;i++){const x=random()*128,y=random()*128,r=.25+random()*1.25,v=Math.floor(218+random()*34);ctx.fillStyle="rgba("+v+","+Math.floor(v*.965)+","+Math.floor(v*.90)+","+(.12+random()*.22)+")";ctx.beginPath();ctx.ellipse(x,y,r*.45,r,random()*Math.PI,0,Math.PI*2);ctx.fill()}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
  }
  const furTexture=createFurTexture();
  let yaw=-.62,pitch=.62,distance=17;
  let foxCatchStart=null,foxCatchFramePending=false,foxEatStart=null,foxEatEventTick=null,foxEatPosition=null,foxEatFramePending=false;
  const colors={grass:[.27,.48,.25,1],soil:[.25,.21,.17,1],sky:[.34,.66,.82,1],wall:[.25,.36,.28,1],rock:[.34,.31,.27,1],cloud:[.82,.9,.91,1],rabbit:[.92,.86,.68,1],cream:[1,.94,.82,1],white:[1,1,1,1],pink:[.9,.48,.53,1],fox:[.83,.34,.12,1],black:[.07,.08,.09,1],dark:[.13,.1,.08,1],carrot:[1,.38,.07,1],leaf:[.2,.55,.18,1],snake:[.23,.7,.42,1],"snake-light":[.44,.72,.47,1],"snake-head":[.26,.56,.36,1],"snake-eye":[.06,.08,.08,1],"snake-white":[1,1,1,1],"snake-tongue":[.86,.28,.40,1],basket:[.55,.32,.13,1],portal:[.96,.72,.24,1]};
  const model=(x,y,z,sx,sy,sz)=>{const m=new Float32Array(16);m[0]=sx;m[5]=sy;m[10]=sz;m[12]=x;m[13]=y;m[14]=z;m[15]=1;return m};
  const normalMatrix=matrix=>{
    const a=matrix[0],b=matrix[4],c=matrix[8],d=matrix[1],e=matrix[5],f=matrix[9],g=matrix[2],h=matrix[6],i=matrix[10];
    const c00=e*i-f*h,c01=f*g-d*i,c02=d*h-e*g,c10=c*h-b*i,c11=a*i-c*g,c12=b*g-a*h,c20=b*f-c*e,c21=c*d-a*f,c22=a*e-b*d,det=a*c00+b*c01+c*c02||1;
    return new Float32Array([c00,c10,c20,c01,c11,c21,c02,c12,c22].map(v=>v/det));
  };
  const texturePatterns={none:0,fur:1,scales:2,stripes:3,spots:4,dots:5,checker:6,fabric:7,wood:8,stone:9,noise:10};
  let foxTextureCacheRaw=null,foxTextureCache=new Map(),foxImageTextureCache=new Map(),foxImageLibraryRaw=null,foxImageLibrary=new Map();
  function readFoxTextureSpecs(){
    try{
      const raw=globalThis.localStorage?.getItem("astral.character.library.fox.v1")||"";
      const imageRaw=globalThis.localStorage?.getItem("astral.character.texture.library.v1")||"";
      const cacheKey=raw+"\\n"+imageRaw;
      if(cacheKey===foxTextureCacheRaw)return foxTextureCache;
      foxTextureCacheRaw=cacheKey;foxTextureCache=new Map();
      if(imageRaw!==foxImageLibraryRaw){foxImageLibraryRaw=imageRaw;const packet=JSON.parse(imageRaw||"null");foxImageLibrary=new Map((packet?.version===1&&Array.isArray(packet.items)?packet.items:[]).filter(x=>x&&typeof x.id==="string"&&typeof x.dataUrl==="string").map(x=>[x.id,x.dataUrl]));}
      const packet=JSON.parse(raw||"null");
      if(packet?.schema!=="astral.character.library.fox.v1"||!Array.isArray(packet.strokes))return foxTextureCache;
      for(const part of packet.strokes){
        if(part?.libraryModel!=="astral-fox-01"||typeof part.jointName!=="string")continue;
        const spec=part.texture;if(!spec||typeof spec!=="object")continue;
        const layers=(Array.isArray(spec.layers)?spec.layers:[spec]).slice(0,3).filter(x=>x&&typeof x==="object").map(layer=>{
          const tintValid=/^#[0-9a-f]{6}$/i.test(layer.tint||"");
          return{pattern:texturePatterns[layer.pattern]??0,scale:clamp(Number(layer.scale)||4,.5,16),intensity:clamp(Number(layer.intensity??.55),0,1),rotation:clamp(Number(layer.rotation)||0,-180,180)*Math.PI/180,tint:tintValid?[parseInt(layer.tint.slice(1,3),16)/255,parseInt(layer.tint.slice(3,5),16)/255,parseInt(layer.tint.slice(5,7),16)/255]:[1,1,1],tintEnabled:tintValid?1:0,imageData:typeof layer.imageId==="string"?foxImageLibrary.get(layer.imageId)||null:null,imageScale:clamp(Number(layer.imageScale)||1,.25,8),imageOpacity:clamp(Number(layer.imageOpacity??.85),0,1)};
        });
        if(layers.length)foxTextureCache.set(part.jointName,{layers});
      }
      return foxTextureCache;
    }catch(_){foxTextureCacheRaw=null;foxTextureCache=new Map();return foxTextureCache}
  }
  let snakeTextureCacheRaw=null,snakeTextureCache=new Map(),snakeImageLibraryRaw=null,snakeImageLibrary=new Map();
  function readSnakeTextureSpecs(){
    try{
      const raw=globalThis.localStorage?.getItem("astral.character.library.snake.v1")||"";
      const imageRaw=globalThis.localStorage?.getItem("astral.character.texture.library.v1")||"";
      const cacheKey=raw+"\\n"+imageRaw;
      if(cacheKey===snakeTextureCacheRaw)return snakeTextureCache;
      snakeTextureCacheRaw=cacheKey;snakeTextureCache=new Map();
      if(imageRaw!==snakeImageLibraryRaw){snakeImageLibraryRaw=imageRaw;const packet=JSON.parse(imageRaw||"null");snakeImageLibrary=new Map((packet?.version===1&&Array.isArray(packet.items)?packet.items:[]).filter(x=>x&&typeof x.id==="string"&&typeof x.dataUrl==="string").map(x=>[x.id,x.dataUrl]));}
      const packet=JSON.parse(raw||"null");
      if(packet?.schema!=="astral.character.library.snake.v1"||!Array.isArray(packet.strokes))return snakeTextureCache;
      for(const part of packet.strokes){
        if(part?.libraryModel!=="astral-snake-01"||typeof part.jointName!=="string")continue;
        const spec=part.texture;if(!spec||typeof spec!=="object")continue;
        const layers=(Array.isArray(spec.layers)?spec.layers:[spec]).slice(0,3).filter(x=>x&&typeof x==="object").map(layer=>{
          const tintValid=/^#[0-9a-f]{6}$/i.test(layer.tint||"");
          return{pattern:texturePatterns[layer.pattern]??0,scale:clamp(Number(layer.scale)||4,.5,16),intensity:clamp(Number(layer.intensity??.55),0,1),rotation:clamp(Number(layer.rotation)||0,-180,180)*Math.PI/180,tint:tintValid?[parseInt(layer.tint.slice(1,3),16)/255,parseInt(layer.tint.slice(3,5),16)/255,parseInt(layer.tint.slice(5,7),16)/255]:[1,1,1],tintEnabled:tintValid?1:0,imageData:typeof layer.imageId==="string"?snakeImageLibrary.get(layer.imageId)||null:null,imageScale:clamp(Number(layer.imageScale)||1,.25,8),imageOpacity:clamp(Number(layer.imageOpacity??.85),0,1)};
        });
        if(layers.length)snakeTextureCache.set(part.jointName,{layers});
      }
      return snakeTextureCache;
    }catch(_){snakeTextureCacheRaw=null;snakeTextureCache=new Map();return snakeTextureCache}
  }
  function foxImageTexture(spec){
    const layers=(spec?.layers||[]).filter(x=>x.imageData&&x.imageOpacity>0);
    if(!layers.length)return null;
    const key=layers.map(x=>x.imageData+"|"+x.imageScale+"|"+x.imageOpacity).join(";");
    if(foxImageTextureCache.has(key))return foxImageTextureCache.get(key);
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,0]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    foxImageTextureCache.set(key,texture);
    Promise.all(layers.map(layer=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve({img,layer});img.onerror=()=>resolve(null);img.src=layer.imageData}))).then(loaded=>{
      const valid=loaded.filter(Boolean);if(!valid.length)return;
      const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
      const ctx=canvas.getContext("2d");if(!ctx)return;
      for(const item of valid){
        const {img,layer}=item,tile=Math.max(8,Math.round(256/layer.imageScale));
        ctx.globalAlpha=layer.imageOpacity;
        for(let y=0;y<256;y+=tile)for(let x=0;x<256;x+=tile)ctx.drawImage(img,x,y,tile,tile);
      }
      ctx.globalAlpha=1;
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    });
    if(foxImageTextureCache.size>24){const first=foxImageTextureCache.keys().next().value;const old=foxImageTextureCache.get(first);if(old)gl.deleteTexture(old);foxImageTextureCache.delete(first);}
    return texture;
  }
  function bindAndDraw(kind,matrix,color,fur=false,textureSpec=null){const m=meshes[kind];gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.uvBuffer);gl.vertexAttribPointer(uvLoc,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.normalBuffer);gl.vertexAttribPointer(normalLoc,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.colorBuffer);gl.vertexAttribPointer(colorAttrLoc,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(modelLoc,false,matrix);gl.uniformMatrix3fv(normalMatrixLoc,false,normalMatrix(matrix));gl.uniform4fv(colorLoc,color);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,furTexture);gl.uniform1i(textureLoc,0);gl.uniform1f(useTextureLoc,fur?1:0);const layers=textureSpec?.layers||[];const first=layers[0]||null,second=layers[1]||null,third=layers[2]||null;gl.uniform1f(patternLoc,first?first.pattern:(fur?1:0));gl.uniform1f(patternScaleLoc,first?.scale||4);gl.uniform1f(patternIntensityLoc,first?.intensity??(fur?.28:0));gl.uniform1f(patternRotationLoc,first?.rotation||0);gl.uniform3fv(patternTintLoc,first?.tint||[1,1,1]);gl.uniform1f(patternTintEnabledLoc,first?.tintEnabled||0);gl.uniform1f(pattern2Loc,second?.pattern||0);gl.uniform1f(patternScale2Loc,second?.scale||4);gl.uniform1f(patternIntensity2Loc,second?.intensity||0);gl.uniform1f(patternRotation2Loc,second?.rotation||0);gl.uniform1f(pattern3Loc,third?.pattern||0);gl.uniform1f(patternScale3Loc,third?.scale||4);gl.uniform1f(patternIntensity3Loc,third?.intensity||0);gl.uniform1f(patternRotation3Loc,third?.rotation||0);const imageTexture=foxImageTexture(textureSpec);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,imageTexture);gl.uniform1i(imageTextureLoc,1);gl.uniform1f(useImageLoc,imageTexture?1:0);if(m.indicesBuffer){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.indicesBuffer);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0)}else gl.drawArrays(gl.TRIANGLES,0,m.count)}
  function draw(kind,x,y,z,sx,sy,sz,color){bindAndDraw(kind,model(x,y,z,sx,sy,sz),color,false)}
  function drawMatrix(kind,matrix,color,fur=false,textureSpec=null){bindAndDraw(kind,matrix,color,fur,textureSpec)}
  const point=(p,l)=>[p[0]-(l.width-1)/2,p[1]-(l.height-1)/2];
  function render(state,levels){
    const foxTextureSpecs=readFoxTextureSpecs();\n    const snakeTextureSpecs=readSnakeTextureSpecs();
    const l=levels[state.level];if(!l)return;
    if(state.status==="caught"){if(foxCatchStart===null)foxCatchStart=Date.now()}else foxCatchStart=null;
    const catchPhase=foxCatchStart===null?-1:clamp((Date.now()-foxCatchStart)/1250,0,1);
    const eatEvent=(state.events||[]).find(event=>event.type==="fox-ate-snake");
    if(eatEvent&&eatEvent.tick!==foxEatEventTick){foxEatEventTick=eatEvent.tick;foxEatStart=Date.now();foxEatPosition=eatEvent.pos||state.fox?.pos||null;}
    const eatPhase=foxEatStart===null?-1:clamp((Date.now()-foxEatStart)/1100,0,1);
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    gl.viewport(0,0,canvas.width,canvas.height);
    const clear=state.level==="surface"?[.52,.76,.83,1]:state.level==="sky"?[.29,.57,.79,1]:[.12,.13,.15,1];gl.clearColor(...clear);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cp=Math.cos(pitch),eye=[Math.sin(yaw)*distance*cp,Math.sin(pitch)*distance,Math.cos(yaw)*distance*cp],vp=multiply(perspective(Math.PI/4,canvas.width/canvas.height,.1,100),lookAt(eye,[0,0,0],[0,1,0]));gl.uniformMatrix4fv(vpLoc,false,vp);
    const floor=state.level==="surface"?colors.grass:state.level==="sky"?colors.cloud:colors.soil;
    draw("cube",0,-.28,0,l.width/2,.25,l.height/2,floor);
    for(let y=0;y<l.height;y++)for(let x=0;x<l.width;x++){const p=[x-(l.width-1)/2,-.015,y-(l.height-1)/2];draw("cube",p[0],p[1],p[2],.485,.025,.485,state.level==="sky"?[.77,.88,.92,1]:state.level==="surface"?[.32,.54,.29,1]:[.31,.27,.23,1])}
    for(const p of l.walls){const q=point(p,l);draw("cube",q[0],.55,q[1],.48,.78,.48,state.kind==="underground"?colors.rock:state.kind==="sky"?[.72,.83,.88,1]:colors.wall)}
    for(const e of l.exits){const q=point(e.at,l);draw("cube",q[0],.13,q[1],.34,.13,.34,colors.portal)}
    for(const p of state.collectibles[state.level]||[]){const q=point(p,l);draw("cone",q[0],.32,q[1],.24,.42,.24,colors.carrot);draw("sphere",q[0]-.12,.78,q[1],.12,.22,.12,colors.leaf);draw("sphere",q[0]+.12,.76,q[1],.12,.2,.12,colors.leaf)}
    for(const p of l.hazards){const q=point(p,l),rabbit=state.player.pos,fox=state.level==="surface"&&state.fox?state.fox.pos:null,rabbitDistance=Math.abs(rabbit[0]-p[0])+Math.abs(rabbit[1]-p[1]),foxDistance=fox?Math.abs(fox[0]-p[0])+Math.abs(fox[1]-p[1]):Infinity,target=foxDistance<rabbitDistance&&foxDistance<=3?fox:rabbit,near=Math.min(rabbitDistance,foxDistance)<=3,dx=target[0]-p[0],dz=target[1]-p[1],facingYaw=near?Math.atan2(-dx,-dz):0,snakeRig=buildSnakeRig({tick:state.tick,mode:near?"alert":"slither",facingYaw}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake,false,snakeTextureSpecs.get(bone.name)||null)}}
    if(state.level==="surface"&&state.snake?.status==="active"){const q=point(state.snake.pos,l),emergence=getSnakeGardenEmergence(state.tick,state.snake.respawnedAt),snakeRig=buildSnakeRig({tick:state.tick,mode:emergence<1?"tunnel":"slither",emergence}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake,false,snakeTextureSpecs.get(bone.name)||null)}}
    const tunnelProgress=getSnakeTunnelProgress(state.tick+(l.kind==="underground"?90:0));
    for(const exit of l.exits||[]){const destination=levels[exit.to];if(!destination||!((l.kind==="surface"&&destination.kind==="underground")||(l.kind==="underground"&&destination.kind==="surface")))continue;if(tunnelProgress<.06)continue;const q=point(exit.at,l),snakeRig=buildSnakeRig({tick:state.tick,mode:"tunnel",emergence:tunnelProgress}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake,false,snakeTextureSpecs.get(bone.name)||null)}}
    if(l.den){const q=point(l.den,l);draw("cube",q[0],.18,q[1],.43,.2,.43,colors.basket);draw("cube",q[0],.42,q[1]-.38,.46,.07,.07,[.73,.52,.25,1])}
    if(state.level==="surface"&&state.fox){
      const foxPoint=point(state.fox.pos,l),rabbitPoint=point(state.player.pos,l);
      const snakeThreat=[...(l.hazards||[]),...(state.snake?.status==="active"?[state.snake.pos]:[])].map(p=>({p,d:Math.abs(p[0]-state.fox.pos[0])+Math.abs(p[1]-state.fox.pos[1])})).filter(x=>x.d<=3).sort((a,b)=>a.d-b.d)[0]||null;
      const focus=snakeThreat?point(snakeThreat.p,l):rabbitPoint;
      const dx=focus[0]-foxPoint[0],dz=focus[1]-foxPoint[1];
      const facingYaw=Math.atan2(-dx,-dz);
      const foxPose=state.status==="caught"||snakeThreat||eatPhase>=0?"idle":state.fox.mode==="chase"?"run":state.fox.mode==="investigate"?"walk":"walk";
      const foxRig=buildFoxRig({tick:state.tick,pose:foxPose,expression:eatPhase>=0?"happy":snakeThreat?"cautious":state.status==="caught"?"alert":state.fox.mode==="chase"?"alert":"neutral",soundDirection:snakeThreat?Math.sign(snakeThreat.p[0]-state.fox.pos[0]):0,facingYaw,catchPhase,eatPhase});
      const foxWorld=new Map();
      for(const bone of foxRig){
        const local=composeRabbitTransform(bone.transform);
        const parent=bone.parent?foxWorld.get(bone.parent):model(foxPoint[0],0,foxPoint[1],1,1,1);
        const matrix=multiply(parent,local);
        foxWorld.set(bone.name,matrix);
        if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.fox,bone.color==="fox"||bone.color==="cream",foxTextureSpecs.get(bone.name)||null);
      }
    }
    const q=point(state.player.pos,l),edited=readEditedRabbitParts();
    const editedByJoint=new Map(edited.filter(part=>part.jointName).map(part=>[part.jointName,part]));
    const rig=buildGameRabbitRig({...state,catchPhase},edited),world=new Map();
    const rgba=hex=>{const h=String(hex).replace("#","");if(!/^[0-9a-f]{6}$/i.test(h))return colors.rabbit;return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,1]};
    for(const bone of rig){
      const local=composeRabbitTransform(bone.transform),jointLocal=composeRabbitJointTransform(bone.transform);
      const parent=bone.parent?world.get(bone.parent):model(q[0],0,q[1],1,1,1);
      const matrix=multiply(parent,local),jointMatrix=multiply(parent,bone.name==="root"?local:jointLocal);
      world.set(bone.name,jointMatrix);
      if(bone.name==="root"){
        // Deform one continuous implicit skin against the current articulated skeleton.
        const skinned=deformRabbitBody(rig);
        const body=meshes.rabbitBody;
        gl.bindBuffer(gl.ARRAY_BUFFER,body.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,skinned.vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER,body.normalBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,skinned.normals);
        drawMatrix("rabbitBody",matrix,colors.rabbit,true);
      }
      if(bone.shape!=="none"&&!RABBIT_MERGED_SKIN_SET.has(bone.name)){
        const part=editedByJoint.get(bone.name);
        const color=part?rgba(part.color):(colors[bone.color]||colors.rabbit);
        const fur=part?(part.material==="rabbit-fur"||part.material==="rabbit-cream"):bone.fur;
        drawMatrix(bone.shape,matrix,color,fur);
      }
    }
    if(state.status==="caught"&&foxCatchStart!==null&&catchPhase<1&&typeof requestAnimationFrame==="function"&&!foxCatchFramePending){
      foxCatchFramePending=true;
      requestAnimationFrame(()=>{foxCatchFramePending=false;render(state,levels)});
    }
  }
  canvas.addEventListener("wheel",e=>{e.preventDefault();distance=clamp(distance+Math.sign(e.deltaY),10,28)},{passive:false});
  let dragging=false,lastX=0,lastY=0;canvas.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener("pointermove",e=>{if(!dragging)return;yaw+=(e.clientX-lastX)*.008;pitch=clamp(pitch+(e.clientY-lastY)*.006,.18,1.18);lastX=e.clientX;lastY=e.clientY});canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
  return{render,resetCamera(){yaw=-.62;pitch=.62;distance=17},get webgl(){return true}};
}
