// Read-only snapshot of one native XYZ stroke. No board writes or ID allocation.
export function readSelectedObjectSource(strokes, selectedIndex){
 if(!Array.isArray(strokes)||strokes.length>2048||
    !Number.isInteger(selectedIndex)||selectedIndex<0||selectedIndex>=strokes.length)return null;
 const item=strokes[selectedIndex];
 if(!item||typeof item!=='object'||!/^3d[a-z0-9]+-[a-z0-9]+$/.test(item._b13cUID||'')||
    strokes.filter(s=>s?._b13cUID===item._b13cUID).length!==1||
    item._n3||item._b13cLink||item._b13c8Link||item.bridgeType||item.libraryModel||
    item.actorName||item._3mf||item.catRig||item.towerExplosion||item._k055gExplode)return null;
 const points=item.points;
 if(!Array.isArray(points)||points.length<2||points.length>4096||
    !points.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000)))return null;
 const validPairs=(pairs,max)=>pairs===undefined||
  (Array.isArray(pairs)&&pairs.length<=max&&pairs.every(pair=>Array.isArray(pair)&&pair.length===2&&
   pair.every(index=>Number.isInteger(index)&&index>=0&&index<points.length)&&pair[0]!==pair[1]));
 if(!validPairs(item.edges,8192))return null;
 let skin;
 if(item.skin!==undefined){
  if(!item.skin||typeof item.skin!=='object'||!Array.isArray(item.skin.faces)||
     item.skin.faces.length>8192||!item.skin.faces.every(face=>Array.isArray(face)&&face.length>=3&&face.length<=16&&
      face.every(index=>Number.isInteger(index)&&index>=0&&index<points.length)))return null;
  skin=Object.freeze({kind:item.skin.kind==='solid'?'solid':'surface',
   layout:typeof item.skin.layout==='string'?item.skin.layout:'faces',
   faces:Object.freeze(item.skin.faces.map(face=>Object.freeze([...face])))});
 }
 const geometry={shape:typeof item.shape==='string'?item.shape:'polyline',
  points:Object.freeze(points.map(point=>Object.freeze([...point])))};
 if(item.edges!==undefined)geometry.edges=Object.freeze(item.edges.map(pair=>Object.freeze([...pair])));
 if(skin)geometry.skin=skin;
 if(typeof item.color==='string'&&/^#[0-9a-f]{6}$/i.test(item.color))geometry.color=item.color;
 if(Number.isFinite(item.width)&&item.width>0&&item.width<=1)geometry.width=item.width;
 return Object.freeze({uid:item._b13cUID,geometry:Object.freeze(geometry)});
}

export function objectScaleValid(value){
 return Number.isFinite(value)&&value>=0.25&&value<=2;
}
