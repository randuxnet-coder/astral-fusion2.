// Definition data only. The native reader returns a copy and never assigns IDs.
export function readLineSource(strokes, selectedIndex, uid=null){
 if(!Array.isArray(strokes)||strokes.length>2048)return null;
 const item=uid===null?strokes[selectedIndex]:strokes.find(s=>s?._b13cUID===uid);
 if(!item||!/^3d[a-z0-9]+-[a-z0-9]+$/.test(item._b13cUID||'')||
    strokes.filter(s=>s?._b13cUID===item._b13cUID).length!==1||
    item._n3||item._b13cLink||item._b13c8Link||item.bridgeType||item.libraryModel||item.actorName||
    item._3mf||item.catRig||item.towerExplosion||item._k055gExplode||
    (item.shape!==undefined&&item.shape!=='line'))return null;
 const points=item.points;
 if(!Array.isArray(points)||points.length!==2||
    !points.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000))||
    (item.edges!==undefined&&(!Array.isArray(item.edges)||item.edges.length!==1||
      !Array.isArray(item.edges[0])||String(item.edges[0])!=='0,1'))||
    Math.hypot(...points[1].map((n,i)=>n-points[0][i]))<=0)return null;
 return Object.freeze({uid:item._b13cUID,points:Object.freeze(points.map(p=>Object.freeze([...p])))});
}

export function lineScaleValid(value){
 return Number.isFinite(value)&&value>=0.25&&value<=2;
}
