// SEIKKA actor field geometry 01 — shared XYZ field data for all three actors.
// These are authored field volumes/candidates, not a claim that runtime movement
// or altitude-aware collision is already enabled.
const finite=Number.isFinite;
const DIRECTIONS=[[1,0],[-1,0],[0,1],[0,-1]];
const cellKey=(r,c)=>r+":"+c;
function connectedRegions(grid,tile){
 const rows=grid.length,cols=grid[0]?.length||0,seen=new Set(),regions=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const key=cellKey(r,c);if(grid[r][c]!==tile||seen.has(key))continue;
  const queue=[{row:r,col:c}],cells=[];seen.add(key);
  for(let i=0;i<queue.length;i++){const p=queue[i];cells.push(p);
   for(const [dr,dc] of DIRECTIONS){const nr=p.row+dr,nc=p.col+dc,k=cellKey(nr,nc);if(nr<0||nr>=rows||nc<0||nc>=cols||seen.has(k)||grid[nr][nc]!==tile)continue;seen.add(k);queue.push({row:nr,col:nc});}
  }
  regions.push(cells);
 }
 return regions;
}
export function buildSeikkaActorField({grid,heights,waterDepths=null,origin={x:0,z:0},cellSize=.35,wallHeight=1.6,airspaceClearance=4,start=null,exit=null}={}){
 if(!Array.isArray(grid)||!grid.length||!grid[0]?.length||!grid.every(row=>Array.isArray(row)&&row.length===grid[0].length&&row.every(tile=>[".","#","W","L"].includes(tile))))throw new TypeError("seikka-actor-grid-invalid");
 const rows=grid.length,cols=grid[0].length;
 if(!Array.isArray(heights)||heights.length!==rows||!heights.every(row=>Array.isArray(row)&&row.length===cols&&row.every(finite)))throw new TypeError("seikka-actor-heights-invalid");
 if(waterDepths!==null&&(!Array.isArray(waterDepths)||waterDepths.length!==rows||!waterDepths.every((row,r)=>Array.isArray(row)&&row.length===cols&&row.every((depth,c)=>depth===null||(finite(depth)&&depth>0&&depth<=20&&(grid[r][c]==="W")) ))))throw new TypeError("seikka-actor-water-depths-invalid");
 if(![origin.x,origin.z,cellSize,wallHeight,airspaceClearance].every(finite)||cellSize<=0||wallHeight<=0||airspaceClearance<=0)throw new RangeError("seikka-actor-field-settings-invalid");
 const world=(row,col)=>({x:origin.x+col*cellSize,z:origin.z+row*cellSize,y:heights[row][col]});
 const airspaceCells=[],flightBlockers=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const p=world(row,col);
  airspaceCells.push(Object.freeze({row,col,minY:p.y+.25,maxY:p.y+airspaceClearance,center:Object.freeze(p)}));
  if(grid[row][col]==="#")flightBlockers.push(Object.freeze({row,col,minX:p.x-cellSize*.49,maxX:p.x+cellSize*.49,minZ:p.z-cellSize*.49,maxZ:p.z+cellSize*.49,minY:p.y,maxY:p.y+wallHeight}));
 }
 const waterBodies=connectedRegions(grid,"W").map((cells,index)=>{
  const shoreCells=[];
  for(const p of cells)for(const [dr,dc] of DIRECTIONS){const row=p.row+dr,col=p.col+dc;if(row>=0&&row<rows&&col>=0&&col<cols&&grid[row][col]==="."&&!shoreCells.some(s=>s.row===row&&s.col===col))shoreCells.push({row,col});}
  const depths=cells.map(p=>waterDepths?.[p.row]?.[p.col]??null),complete=depths.length>0&&depths.every(d=>finite(d)&&d>0);return Object.freeze({id:"water-"+(index+1),connected:true,cells:Object.freeze(cells.map(p=>Object.freeze({...p,...world(p.row,p.col),depth:waterDepths?.[p.row]?.[p.col]??null}))),shoreCells:Object.freeze(shoreCells.map(p=>Object.freeze({...p,...world(p.row,p.col)}))),depth:complete?Object.freeze({min:Math.min(...depths),max:Math.max(...depths)}):null,depthStatus:complete?"authored":"incomplete"});
 });
 const walkableRegions=connectedRegions(grid,".");
 const flightCorridors=walkableRegions.map((cells,index)=>Object.freeze({id:"flight-corridor-"+(index+1),cells:Object.freeze(cells.map(p=>Object.freeze({...p,...world(p.row,p.col)}))),clearance:airspaceClearance,collisionReady:false}));
 const landingCandidates=[start,exit].filter(Boolean).map((p,index)=>Object.freeze({id:"landing-candidate-"+(index+1),row:p.row,col:p.col,...world(p.row,p.col),status:"unverified",requiresFlatnessAndClearanceCheck:true}));
 return Object.freeze({schema:"astral.seikka.actor-field.v1",cellSize,rows,cols,grid:Object.freeze(grid.map(row=>Object.freeze([...row]))),heights:Object.freeze(heights.map(row=>Object.freeze([...row]))),bounds:Object.freeze({minX:origin.x,maxX:origin.x+(cols-1)*cellSize,minZ:origin.z,maxZ:origin.z+(rows-1)*cellSize}),airspace:Object.freeze({cells:Object.freeze(airspaceCells),clearance:airspaceClearance,collisionReady:false}),flightBlockers:Object.freeze(flightBlockers),flightCorridors:Object.freeze(flightCorridors),landingCandidates:Object.freeze(landingCandidates),waterBodies:Object.freeze(waterBodies),waterDepths:waterDepths?Object.freeze(waterDepths.map(row=>Object.freeze([...row]))):null,waterDepthAuthored:waterBodies.length>0&&waterBodies.every(body=>body.depthStatus==="authored"),shoreTransitionsAuthored:false});
}

export function canSeikkaActorOccupyAirspace(actorField,position,{radius=0}={}){
 if(!actorField||actorField.schema!=="astral.seikka.actor-field.v1"||![position?.x,position?.y,position?.z,radius].every(finite)||radius<0)return false;
 const cellSize=actorField.cellSize;
 if(!finite(cellSize)||!actorField.bounds)return false;
 const {minX,maxX,minZ,maxZ}=actorField.bounds;
 if(position.x-radius<minX||position.x+radius>maxX||position.z-radius<minZ||position.z+radius>maxZ)return false;
 const col=Math.round((position.x-minX)/cellSize),row=Math.round((position.z-minZ)/cellSize);
 if(row<0||row>=actorField.rows||col<0||col>=actorField.cols)return false;
 const cell=actorField.airspace.cells[row*actorField.cols+col];
 if(!cell||position.y<cell.minY||position.y>cell.maxY)return false;
 return !actorField.flightBlockers.some(b=>position.x+radius>b.minX&&position.x-radius<b.maxX&&position.z+radius>b.minZ&&position.z-radius<b.maxZ&&position.y+radius>b.minY&&position.y-radius<b.maxY);
}
