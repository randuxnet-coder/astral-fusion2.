// TEST-DICE01a: deterministic XYZ fixture in existing stroke/skin format.
// No renderer, animation loop, storage writes or scene activation.
const frames=[
 ['front',1,[0,0,1],[1,0,0],[0,1,0]],
 ['back',6,[0,0,-1],[-1,0,0],[0,1,0]],
 ['left',2,[-1,0,0],[0,0,1],[0,1,0]],
 ['right',5,[1,0,0],[0,0,-1],[0,1,0]],
 ['top',3,[0,1,0],[1,0,0],[0,0,-1]],
 ['bottom',4,[0,-1,0],[1,0,0],[0,0,1]]
];
const patterns={
 1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],
 4:[[-1,-1],[-1,1],[1,-1],[1,1]],
 5:[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],
 6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]
};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const routeUnits=[[-2,0,0],[2,0,0],[2,2,0],[2,2,2],[-2,0,-2],[-2,0,0]];
export function diceFixture(side=.8){
 if(!Number.isFinite(side)||side<=0||side>2)throw RangeError('side');
 const stroke=(name,points,edges,faces,color)=>({name,plane:1,shape:'polyline',points,edges,color,width:.003,skin:{kind:'solid',layout:'mesh',faces}});
 const vertices=[],indices=new Map(),edges=[],edgeSet=new Set(),faces=[];
 const vertex=p=>{const key=p.join(',');if(!indices.has(key)){indices.set(key,vertices.length);vertices.push(p);}return indices.get(key);};
 const edge=(a,b)=>{const key=[Math.min(a,b),Math.max(a,b)].join(':');if(!edgeSet.has(key)){edgeSet.add(key);edges.push([a,b]);}};
 const pips=[],marks=[],sides=[];
 for(const [direction,value,n,u,v] of frames){
  const at=(x,y,d=.5)=>n.map((c,i)=>side*(d*c+x*u[i]+y*v[i]));
  const quad=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>vertex(at(x,y)));
  faces.push([quad[0],quad[1],quad[2]],[quad[0],quad[2],quad[3]]);
  quad.forEach((a,i)=>edge(a,quad[(i+1)%4]));
  const centers=[];
  for(const [x,y] of patterns[value]){
   const cx=x*.24,cy=y*.24,center=at(cx,cy,.503),points=[center];
   for(let i=0;i<16;i++){const a=i*Math.PI/8;points.push(at(cx+.064*Math.cos(a),cy+.064*Math.sin(a),.503));}
   const edges=Array.from({length:16},(_,i)=>[i+1,(i+1)%16+1]);
   const faces=edges.map(([a,b])=>[0,a,b]);
   centers.push(center);pips.push(stroke('dice-'+direction+'-pip-'+centers.length,points,edges,faces,'#17232f'));
  }
  sides.push({direction,value,normal:n.slice(),centers});
  // Mark the same +X,+Y,+Z corner on its three adjacent faces.
  if(dot(n,[1,1,1])===1){
   const x=dot(u,[1,1,1]),y=dot(v,[1,1,1]);
   const points=[[x*.49,y*.49],[x*.34,y*.49],[x*.49,y*.34]].map(([a,b])=>at(a,b,.505));
   marks.push(stroke('dice-corner-'+direction,points,[[0,1],[1,2],[2,0]],[[0,1,2]],'#e35e36'));
  }
 }
 return {side,strokes:[stroke('dice-body',vertices,edges,faces,'#f1e7d2'),...pips,...marks],sides,
  route:routeUnits.map(p=>p.map(x=>x*side))};
}

 // DICE-TERRAIN01: fixed world-space 8×8 checkerboard. Independent of actor,
 // routes, project strokes and animations. Matte colors; no reflection or lighting.
export function diceCheckerboard(dual=false){
 const faces=[],cell=dual?.9:.6,y=-.62,offsetZ=dual?-1.8:0;
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const x=(col-4)*cell,z=(row-4)*cell+offsetZ;
  faces.push({v:[[x,y,z],[x,y,z+cell],[x+cell,y,z+cell],[x+cell,y,z]],c:(row+col)%2?[.16,.19,.23]:[.86,.84,.77],a:1});
 }
 return faces;
}
