// ASTRAL – SEIKKA field core 01
// Pathfinding operates on a walkability projection derived from the authoritative
// XYZ field geometry. This module never owns or changes the rendered terrain.
const finite = Number.isFinite;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createSeikkaField({bounds, cellSize=0.5, terrainHeight, isWalkable}) {
  if (!bounds || ![bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].every(finite) ||
      bounds.maxX<=bounds.minX || bounds.maxZ<=bounds.minZ) throw new TypeError("Valid field bounds are required");
  if (!finite(cellSize) || cellSize<=0) throw new TypeError("cellSize must be positive");
  if (typeof terrainHeight!=="function" || typeof isWalkable!=="function")
    throw new TypeError("terrainHeight and isWalkable must be geometry callbacks");
  const cols=Math.floor((bounds.maxX-bounds.minX)/cellSize)+1;
  const rows=Math.floor((bounds.maxZ-bounds.minZ)/cellSize)+1;
  const cells=Array.from({length:rows},(_,row)=>Array.from({length:cols},(_,col)=>{
    const x=bounds.minX+col*cellSize, z=bounds.minZ+row*cellSize;
    const y=terrainHeight(x,z);
    return Object.freeze({x,z,y,walkable:finite(y)&&isWalkable(x,z,y)===true});
  }));
  return Object.freeze({schema:"astral.seikka.field-projection.v1",bounds:Object.freeze({...bounds}),
    cellSize,rows,cols,cells:Object.freeze(cells.map(row=>Object.freeze(row)))});
}
export function worldToFieldCell(field, point) {
  if (!field || !finite(point?.x) || !finite(point?.z) || point.x<field.bounds.minX || point.x>field.bounds.maxX || point.z<field.bounds.minZ || point.z>field.bounds.maxZ) return null;
  const col=Math.round((point.x-field.bounds.minX)/field.cellSize);
  const row=Math.round((point.z-field.bounds.minZ)/field.cellSize);
  if(row<0||row>=field.rows||col<0||col>=field.cols)return null;
  return {row,col};
}
export function fieldCellToWorld(field, cell) {
  if(!field||!Number.isInteger(cell?.row)||!Number.isInteger(cell?.col)||
     cell.row<0||cell.row>=field.rows||cell.col<0||cell.col>=field.cols)return null;
  const c=field.cells[cell.row][cell.col];
  return {x:c.x,y:c.y,z:c.z};
}
export function isFieldCellWalkable(field,cell) {
  return !!field&&Number.isInteger(cell?.row)&&Number.isInteger(cell?.col)&&
    cell.row>=0&&cell.row<field.rows&&cell.col>=0&&cell.col<field.cols&&
    field.cells[cell.row][cell.col].walkable;
}
const DIRECTIONS=Object.freeze([[1,0],[-1,0],[0,1],[0,-1]]);
const key=({row,col})=>row+":"+col;
function reconstruct(cameFrom,last) {
  const path=[];let cursor=key(last);
  while(cursor!==null){const [row,col]=cursor.split(":").map(Number);path.push({row,col});cursor=cameFrom.get(cursor);}
  return path.reverse();
}
export function findSeikkaPath(field,startPoint,targetPoint,{maxVisited=field?.rows*field?.cols||10000}={}) {
  const start=worldToFieldCell(field,startPoint),target=worldToFieldCell(field,targetPoint);
  if(!start||!target||!isFieldCellWalkable(field,start)||!isFieldCellWalkable(field,target))return [];
  const startKey=key(start),targetKey=key(target);
  const queue=[{...start}],cameFrom=new Map([[startKey,null]]),cost=new Map([[startKey,0]]),closed=new Set();
  const heuristic=cell=>(Math.abs(cell.row-target.row)+Math.abs(cell.col-target.col))*field.cellSize;
  let visited=0;
  while(queue.length&&visited<maxVisited){
    queue.sort((a,b)=>(cost.get(key(a))+heuristic(a))-(cost.get(key(b))+heuristic(b)));
    const current=queue.shift(),currentKey=key(current);
    if(closed.has(currentKey))continue;
    closed.add(currentKey);visited++;
    if(currentKey===targetKey)return reconstruct(cameFrom,current).map(cell=>fieldCellToWorld(field,cell));
    for(const [dr,dc] of DIRECTIONS){
      const next={row:current.row+dr,col:current.col+dc},nextKey=key(next);
      if(!isFieldCellWalkable(field,next)||closed.has(nextKey))continue;
      const a=field.cells[current.row][current.col],b=field.cells[next.row][next.col];
      const step=Math.hypot(b.x-a.x,b.z-a.z)+Math.abs(b.y-a.y)*0.25;
      const nextCost=cost.get(currentKey)+step;
      if(nextCost>=(cost.get(nextKey)??Infinity))continue;
      cost.set(nextKey,nextCost);cameFrom.set(nextKey,currentKey);queue.push(next);
    }
  }
  return [];
}
export function resolveSeikkaWaypoint(field,playerPoint,targetPoint,options) {
  const path=findSeikkaPath(field,playerPoint,targetPoint,options);
  if(!path.length)return null;
  const last=path[path.length-1];
  return Object.freeze({fieldId:field.schema,path:Object.freeze(path.map(p=>Object.freeze({...p}))),
    target:Object.freeze({...last})});
}
