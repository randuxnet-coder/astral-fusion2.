const GRID = Object.freeze([
  "11111111111",
  "10000000001",
  "10111011101",
  "10100000101",
  "10101110101",
  "10001000101",
  "11101010101",
  "10000010101",
  "10111010001",
  "10000000001",
  "11111111111"
]);
const DIRECTIONS = Object.freeze([[1,0],[-1,0],[0,1],[0,-1]]);
const DEFAULT_CARROTS = Object.freeze([
  Object.freeze({id:"carrot-a",row:1,col:9}),
  Object.freeze({id:"carrot-b",row:5,col:5}),
  Object.freeze({id:"carrot-c",row:9,col:1})
]);
const START = Object.freeze({row:1,col:1});
const GOAL = Object.freeze({row:9,col:9});

export function createMazeField({cellSize=1.4,wallHeight=1.8}={}) {
  if(!Number.isFinite(cellSize)||cellSize<=0) throw new TypeError("cellSize must be a positive number");
  if(!Number.isFinite(wallHeight)||wallHeight<=0) throw new TypeError("wallHeight must be a positive number");
  const rows=GRID.length,cols=GRID[0].length;
  if(GRID.some(row=>row.length!==cols)) throw new Error("Maze rows must have equal width");
  const grid=Object.freeze(GRID.map(row=>Object.freeze(row.split("").map(Number))));
  const field={
    id:"pupu-maze-world01",
    schema:"astral.pupu.maze-world.v1",
    rows,cols,cellSize,wallHeight,
    grid,
    start:{...START},
    goal:{...GOAL},
    carrots:Object.freeze(DEFAULT_CARROTS.map(c=>Object.freeze({...c}))),
    origin:Object.freeze({x:-(cols-1)*cellSize/2,z:-(rows-1)*cellSize/2})
  };
  return Object.freeze(field);
}
export function isCellInside(field,cell) {
  return !!field&&Number.isInteger(cell?.row)&&Number.isInteger(cell?.col)&&cell.row>=0&&cell.row<field.rows&&cell.col>=0&&cell.col<field.cols;
}
export function isWalkable(field,cell) {
  return isCellInside(field,cell)&&field.grid[cell.row][cell.col]===0;
}
export function cellToWorld(field,cell,y=0) {
  if(!isCellInside(field,cell)) throw new RangeError("Cell is outside the maze");
  return {x:field.origin.x+cell.col*field.cellSize,y,z:field.origin.z+cell.row*field.cellSize};
}
export function worldToCell(field,point) {
  if(!field||!Number.isFinite(point?.x)||!Number.isFinite(point?.z)) return null;
  const col=Math.round((point.x-field.origin.x)/field.cellSize);
  const row=Math.round((point.z-field.origin.z)/field.cellSize);
  const cell={row,col};
  return isCellInside(field,cell)?cell:null;
}
export function buildMazeWallBoxes(field) {
  const boxes=[];
  for(let row=0;row<field.rows;row++) for(let col=0;col<field.cols;col++) {
    if(field.grid[row][col]!==1) continue;
    const p=cellToWorld(field,{row,col},field.wallHeight/2);
    boxes.push(Object.freeze({id:`maze-wall-${row}-${col}`,x:p.x,y:p.y,z:p.z,width:field.cellSize,height:field.wallHeight,depth:field.cellSize,material:"maze-wall"}));
  }
  return boxes;
}
export function findMazePath(field,start,target) {
  if(!isWalkable(field,start)||!isWalkable(field,target)) return [];
  const key=({row,col})=>row+":"+col;
  const queue=[{...start}],cameFrom=new Map([[key(start),null]]);
  for(let head=0;head<queue.length;head++) {
    const current=queue[head];
    if(current.row===target.row&&current.col===target.col) break;
    for(const [dr,dc] of DIRECTIONS) {
      const next={row:current.row+dr,col:current.col+dc},k=key(next);
      if(!isWalkable(field,next)||cameFrom.has(k)) continue;
      cameFrom.set(k,key(current));queue.push(next);
    }
  }
  const targetKey=key(target);
  if(!cameFrom.has(targetKey)) return [];
  const path=[];let cursor=targetKey;
  while(cursor!==null) {
    const [row,col]=cursor.split(":").map(Number);
    path.push({row,col});cursor=cameFrom.get(cursor);
  }
  return path.reverse();
}
export function createMazeSnapshot(field,state={}) {
  const player=state.player||{x:cellToWorld(field,field.start).x,z:cellToWorld(field,field.start).z,yaw:0};
  const cell=worldToCell(field,player);
  const carrots=(state.carrots||field.carrots.map(c=>({...c, ...cellToWorld(field,c)}))).map(c=>({...c}));
  return Object.freeze({
    fieldId:field.id,
    player:Object.freeze({x:player.x,y:Number.isFinite(player.y)?player.y:0,z:player.z,yaw:Number.isFinite(player.yaw)?player.yaw:0,cell}),
    carrots:Object.freeze(carrots.map(c=>Object.freeze(c))),
    collectedCarrotIds:Object.freeze([...(state.collectedCarrotIds||[])]),
    goal:Object.freeze({...field.goal,...cellToWorld(field,field.goal)}),
    maze:Object.freeze({rows:field.rows,cols:field.cols,cellSize:field.cellSize,grid:field.grid})
  });
}
export function resolveMazeWaypoint(field,playerPoint,targetCell) {
  const start=worldToCell(field,playerPoint);
  if(!start||!isWalkable(field,targetCell)) return null;
  const path=findMazePath(field,start,targetCell);
  if(!path.length) return null;
  return Object.freeze({fieldId:field.id,target:{...cellToWorld(field,targetCell)},cells:path.map(c=>({...c})),worldPath:path.map(c=>cellToWorld(field,c))});
}
export function buildMazeMapModel(field,snapshot) {
  if(snapshot?.fieldId!==field.id) throw new Error("Snapshot belongs to a different maze field");
  return Object.freeze({
    fieldId:field.id,
    rows:field.rows,cols:field.cols,grid:field.grid,
    playerCell:worldToCell(field,snapshot.player),
    player:{x:snapshot.player.x,z:snapshot.player.z,yaw:snapshot.player.yaw},
    carrots:snapshot.carrots.filter(c=>!snapshot.collectedCarrotIds.includes(c.id)),
    goal:{...field.goal},
    waypoint:null
  });
}
