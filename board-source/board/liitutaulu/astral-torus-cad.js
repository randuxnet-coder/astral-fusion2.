
(function(root){
'use strict';
const number=(x,min,max,label)=>{const n=Number(x);if(!Number.isFinite(n)||n<min||n>max)throw Error(label+' ei kelpaa');return n;};
function make(job){
 const R=number(job.majorRadius,1,100000,'Pääsäde'),ro=number(job.tubeRadius,.5,100000,'Putken ulkosäde'),wall=number(job.wallMm,.2,10000,'Seinämä');
 if(R<=ro*1.1)throw Error('Pääsäteen täytyy olla suurempi kuin putken säde');
 const ri=ro-wall;if(ri<.2)throw Error('Sisäontelo puuttuu: pienennä seinämää');
 const mode=String(job.mode||'full');if(!['full','upper','lower'].includes(mode))throw Error('Tuntematon torusosa');
 const N=32,M=16,scale=(R+ro)/.7,start=mode==='lower'?Math.PI:0,span=mode==='full'?2*Math.PI:Math.PI;
 const pts=[],faces=[],idx=(layer,i,j)=>layer*(M+1)*N+j*N+(i%N);
 for(let layer=0;layer<2;layer++){const radius=layer?ri:ro;
  for(let j=0;j<=M;j++)for(let i=0;i<N;i++){const phi=2*Math.PI*i/N,theta=start+span*j/M,r=R+radius*Math.cos(theta);
   pts.push([r*Math.cos(phi)/scale,r*Math.sin(phi)/scale,radius*Math.sin(theta)/scale]);}}
 const tri=(a,b,c)=>faces.push(a,b,c);
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const n=(i+1)%N;
  let a=idx(0,i,j),b=idx(0,n,j),c=idx(0,n,j+1),d=idx(0,i,j+1);tri(a,b,c);tri(a,c,d);
  a=idx(1,i,j);b=idx(1,n,j);c=idx(1,n,j+1);d=idx(1,i,j+1);tri(a,c,b);tri(a,d,c);}
 if(mode!=='full')for(let i=0;i<N;i++){const n=(i+1)%N;
  let a=idx(0,i,0),b=idx(0,n,0),c=idx(1,n,0),d=idx(1,i,0);tri(b,a,d);tri(b,d,c);
  a=idx(0,i,M);b=idx(0,n,M);c=idx(1,n,M);d=idx(1,i,M);tri(a,b,c);tri(a,c,d);}
 const positions=new Float32Array(faces.length*3);let k=0;
 for(const f of faces){for(let j=0;j<3;j++)positions[k++]=pts[f][j];}
 return {positions,triangles:faces.length/3,mmPerWorldUnit:scale,
  dimensionsMm:{majorRadius:R,tubeOuterRadius:ro,tubeInnerRadius:ri,wallThickness:wall,
   fullDiameter:2*(R+ro),mode,cutPlane:'z=0'}};
}
const api=Object.freeze({make});if(typeof module==='object'&&module.exports)module.exports=api;
root.AstralTorusCAD=api;
})(typeof window!=='undefined'?window:globalThis);
