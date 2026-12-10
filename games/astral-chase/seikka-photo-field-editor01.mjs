// ASTRAL – SEIKKA photo-to-playable-field editor core 01
// Converts a user-provided raster map into editable terrain cells, XYZ height
// samples, collision blockers and a validated route. No remote image upload.
import {createSeikkaField,findSeikkaPath} from "./seikka-field-core01.mjs";
import {createSeikkaEnvironmentMeshes} from "./seikka-environment-mesh01.mjs";
import {SEIKKA_ACTOR_PROFILES,evaluateSeikkaActorSupport} from "./seikka-actor-profiles01.mjs";
import {buildSeikkaActorField} from "./seikka-actor-field01.mjs";

const finite=Number.isFinite;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const luminance=(r,g,b)=>.2126*r+.7152*g+.0722*b;
const rgbHue=(r,g,b)=>{
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 if(d===0)return 0;
 let h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
 return (h*60+360)%360;
};
function otsu(hist,total){
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];
 let bg=0,bgSum=0,best=-1,threshold=127;
 for(let i=0;i<256;i++){bg+=hist[i];if(!bg)continue;const fg=total-bg;if(!fg)break;bgSum+=i*hist[i];const m0=bgSum/bg,m1=(sum-bgSum)/fg,score=bg*fg*(m0-m1)**2;if(score>best){best=score;threshold=i;}}
 return threshold;
}
function sample(imageData,x,y){
 const i=(Math.floor(y)*imageData.width+Math.floor(x))*4,d=imageData.data;
 return {r:d[i],g:d[i+1],b:d[i+2],a:d[i+3]};
}
function hasRoute(grid,start,exit){
 if(!start||!exit)return false;
 const rows=grid.length,cols=grid[0]?.length||0,key=(r,c)=>r*cols+c;
 const valid=(r,c)=>r>=0&&r<rows&&c>=0&&c<cols&&grid[r][c]===".";
 if(!valid(start.row,start.col)||!valid(exit.row,exit.col))return false;
 const queue=[start],seen=new Set([key(start.row,start.col)]);
 for(let i=0;i<queue.length;i++){const p=queue[i];if(p.row===exit.row&&p.col===exit.col)return true;
  for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const row=p.row+dr,col=p.col+dc,k=key(row,col);if(valid(row,col)&&!seen.has(k)){seen.add(k);queue.push({row,col});}}
 }
 return false;
}
export function analyzeSeikkaPhoto(imageData,{cols=64,rows=48,mode="light-paths",threshold=null,waterColor=true,lavaColor=true,elevationScale=2.4}={}){
 if(!imageData||!Number.isInteger(imageData.width)||!Number.isInteger(imageData.height)||imageData.width<8||imageData.height<8||!imageData.data||imageData.data.length!==imageData.width*imageData.height*4)throw new TypeError("seikka-photo-image-data-invalid");
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<12||rows<12||cols>256||rows>256)throw new RangeError("seikka-photo-grid-size-invalid");
 if(!["light-paths","dark-paths"].includes(mode))throw new TypeError("seikka-photo-mode-invalid");
 if(threshold!==null&&(!finite(threshold)||threshold<0||threshold>255))throw new RangeError("seikka-photo-threshold-invalid");
 if(!finite(elevationScale)||elevationScale<0||elevationScale>20)throw new RangeError("seikka-photo-elevation-invalid");
 const hist=new Uint32Array(256),pixels=[];
 for(let y=0;y<imageData.height;y++)for(let x=0;x<imageData.width;x++){const p=sample(imageData,x,y);if(p.a<24)continue;const l=Math.round(luminance(p.r,p.g,p.b));hist[l]++;pixels.push(l);}
 const cutoff=threshold===null?otsu(hist,pixels.length):Math.round(threshold);
 const grid=[],heights=[],colors=[];
 for(let row=0;row<rows;row++){const line=[],heightLine=[],colorLine=[];
  for(let col=0;col<cols;col++){
   const x=(col+.5)*imageData.width/cols,y=(row+.5)*imageData.height/rows,p=sample(imageData,x,y),l=luminance(p.r,p.g,p.b),h=rgbHue(p.r,p.g,p.b),max=Math.max(p.r,p.g,p.b),min=Math.min(p.r,p.g,p.b),sat=max?((max-min)/max):0;
   let tile=(mode==="light-paths"?l>cutoff:l<=cutoff)?".":"#";
   if(p.a<24)tile="#";
   if(waterColor&&sat>.32&&h>=185&&h<=250)tile="W";
   if(lavaColor&&sat>.38&&h<=42)tile="L";
   line.push(tile);heightLine.push((l/255-.5)*elevationScale);colorLine.push([p.r,p.g,p.b]);
  }
  grid.push(line);heights.push(heightLine);colors.push(colorLine);
 }
 return Object.freeze({schema:"astral.seikka.photo-draft.v1",rows,cols,waterDepths:Object.freeze(grid.map(row=>Object.freeze(row.map(()=>null)))),sourceWidth:imageData.width,sourceHeight:imageData.height,threshold:cutoff,mode,grid:Object.freeze(grid.map(r=>Object.freeze(r))),heights:Object.freeze(heights.map(r=>Object.freeze(r))),colors:Object.freeze(colors.map(r=>Object.freeze(r.map(c=>Object.freeze(c))))),start:null,exit:null,reviewRequired:true});
}
export function setSeikkaPhotoEndpoints(draft,start,exit){
 if(!draft||draft.schema!=="astral.seikka.photo-draft.v1")throw new TypeError("seikka-photo-draft-invalid");
 const valid=p=>p&&Number.isInteger(p.row)&&Number.isInteger(p.col)&&p.row>=0&&p.row<draft.rows&&p.col>=0&&p.col<draft.cols;
 if(!valid(start)||!valid(exit))throw new RangeError("seikka-photo-endpoint-invalid");
 if(draft.grid[start.row]?.[start.col]!=="."||draft.grid[exit.row]?.[exit.col]!==".")throw new RangeError("seikka-photo-endpoint-not-walkable");
 const next={...draft,start:{...start},exit:{...exit}};
 next.routeExists=hasRoute(next.grid,next.start,next.exit);
 return Object.freeze(next);
}
export function setSeikkaPhotoWaterDepth(draft,cell,depth){
 if(!draft||draft.schema!=="astral.seikka.photo-draft.v1")throw new TypeError("seikka-photo-draft-invalid");
 if(!cell||!Number.isInteger(cell.row)||!Number.isInteger(cell.col)||cell.row<0||cell.row>=draft.rows||cell.col<0||cell.col>=draft.cols||draft.grid[cell.row][cell.col]!=="W")throw new TypeError("seikka-photo-water-cell-required");
 if(depth!==null&&(!finite(depth)||depth<=0||depth>20))throw new RangeError("seikka-photo-water-depth-invalid");
 const waterDepths=(draft.waterDepths||draft.grid.map(row=>row.map(()=>null))).map(row=>[...row]);waterDepths[cell.row][cell.col]=depth;
 return Object.freeze({...draft,waterDepths:Object.freeze(waterDepths.map(row=>Object.freeze(row))),reviewRequired:true});
}
export function editSeikkaPhotoCell(draft,cell,tile){
 if(!draft||draft.schema!=="astral.seikka.photo-draft.v1")throw new TypeError("seikka-photo-draft-invalid");
 if(!cell||!Number.isInteger(cell.row)||!Number.isInteger(cell.col)||cell.row<0||cell.row>=draft.rows||cell.col<0||cell.col>=draft.cols||![".","#","W","L"].includes(tile))throw new TypeError("seikka-photo-cell-edit-invalid");
 const grid=draft.grid.map(row=>[...row]);grid[cell.row][cell.col]=tile;
 const waterDepths=(draft.waterDepths||grid.map(row=>row.map(()=>null))).map(row=>[...row]);if(tile!==\"W\")waterDepths[cell.row][cell.col]=null;const next={...draft,grid:Object.freeze(grid.map(r=>Object.freeze(r))),waterDepths:Object.freeze(waterDepths.map(row=>Object.freeze(row))),reviewRequired:true};
 if(next.start&&next.exit)next.routeExists=hasRoute(next.grid,next.start,next.exit);
 return Object.freeze(next);
}
function floorMeshes(grid,cellSize,bounds,heightAt){
 const out=[];let vertices=[],indices=[];
 const flush=()=>{if(!indices.length)return;out.push({vertices:new Float32Array(vertices),indices:new Uint16Array(indices)});vertices=[];indices=[];};
 for(let r=0;r<grid.length;r++)for(let c=0;c<grid[r].length;c++)if(grid[r][c]==="."){
  if(vertices.length/6+4>60000)flush();
  const x=bounds.minX+c*cellSize,z=bounds.minZ+r*cellSize,h=cellSize*.5,y=heightAt(x,z)+.035,base=vertices.length/6;
  vertices.push(x-h,y,z-h,0,1,0,x+h,y,z-h,0,1,0,x+h,y,z+h,0,1,0,x-h,y,z+h,0,1,0);
  indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 flush();return out;
}
function wallMesh(grid,cellSize,bounds,heightAt,wallHeight){
 const meshes=[],blockers=[],rows=grid.length,cols=grid[0].length;
 let vertices=[],indices=[];
 const flush=()=>{if(!indices.length)return;meshes.push({vertices:new Float32Array(vertices),indices:new Uint16Array(indices)});vertices=[];indices=[];};
 const face=(pts,n)=>{const base=vertices.length/6;for(const p of pts)vertices.push(...p,...n);indices.push(base,base+1,base+2,base,base+2,base+3);};
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(grid[r][c]==="#"){
  if(vertices.length/6+20>60000)flush();
  const x=bounds.minX+(c+.5)*cellSize,z=bounds.minZ+(r+.5)*cellSize,h=cellSize*.49,y=heightAt(x,z),x0=x-h,x1=x+h,z0=z-h,z1=z+h,y1=y+wallHeight;
  face([[x0,y,z0],[x1,y,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1]);face([[x1,y,z1],[x0,y,z1],[x0,y1,z1],[x1,y1,z1]],[0,0,1]);
  face([[x0,y,z1],[x0,y,z0],[x0,y1,z0],[x0,y1,z1]],[-1,0,0]);face([[x1,y,z0],[x1,y,z1],[x1,y1,z1],[x1,y1,z0]],[1,0,0]);
  face([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0]);
  blockers.push({type:"box",minX:x0,maxX:x1,minZ:z0,maxZ:z1});
 }
 flush();
 return {meshes,blockers};
}
export function buildSeikkaPhotoField(draft,{cellSize=.35,origin={x:0,z:0},wallHeight=1.6,maxSlope=1.05}={}){
 if(!draft||draft.schema!=="astral.seikka.photo-draft.v1"||!draft.start||!draft.exit)throw new TypeError("seikka-photo-endpoints-required");
 if(!hasRoute(draft.grid,draft.start,draft.exit))throw new Error("seikka-photo-route-not-connected");
 if(!finite(cellSize)||cellSize<.1||cellSize>2||!finite(wallHeight)||wallHeight<=0||!finite(origin.x)||!finite(origin.z)||!finite(maxSlope)||maxSlope<=0)throw new RangeError("seikka-photo-field-settings-invalid");
 const bounds={minX:origin.x,maxX:origin.x+(draft.cols-1)*cellSize,minZ:origin.z,maxZ:origin.z+(draft.rows-1)*cellSize};
 const heightAt=(x,z)=>{const col=clamp(Math.round((x-origin.x)/cellSize),0,draft.cols-1),row=clamp(Math.round((z-origin.z)/cellSize),0,draft.rows-1);return draft.heights[row][col];};
 const water=[],lava=[];
 const terrainField=createSeikkaField({bounds,cellSize,terrainHeight:heightAt,isWalkable:(x,z,y)=>{
  const col=Math.round((x-origin.x)/cellSize),row=Math.round((z-origin.z)/cellSize);if(row<0||row>=draft.rows||col<0||col>=draft.cols||draft.grid[row][col]!==".")return false;
  const p=cellSize*.25;for(const [sx,sz] of [[x+p,z],[x-p,z],[x,z+p],[x,z-p]])if(Math.abs(heightAt(sx,sz)-y)/p>maxSlope)return false;
  return true;
 }});
 const start={x:origin.x+draft.start.col*cellSize,z:origin.z+draft.start.row*cellSize},exit={x:origin.x+draft.exit.col*cellSize,z:origin.z+draft.exit.row*cellSize};
 const route=findSeikkaPath(terrainField,start,exit);
 if(!route.length)throw new Error("seikka-photo-xyz-route-invalid");
 const walls=wallMesh(draft.grid,cellSize,bounds,heightAt,wallHeight);
 for(let r=0;r<draft.rows;r++)for(let c=0;c<draft.cols;c++){const x=origin.x+c*cellSize,z=origin.z+r*cellSize,t=draft.grid[r][c];if(t==="W")water.push({type:"ellipse",x,z,radiusX:cellSize*.5,radiusZ:cellSize*.5});if(t==="L")lava.push({type:"ellipse",x,z,radiusX:cellSize*.5,radiusZ:cellSize*.5});}
 const environmentMeshes=createSeikkaEnvironmentMeshes({terrainHeight:heightAt,waterZones:water,lavaZones:lava});
 const actorField=buildSeikkaActorField({grid:draft.grid,heights:draft.heights,waterDepths:draft.waterDepths,origin,cellSize,wallHeight,start:draft.start,exit:draft.exit});
 return Object.freeze({id:"seikka-photo-"+draft.sourceWidth+"x"+draft.sourceHeight+"-"+draft.rows+"x"+draft.cols,schema:"astral.seikka.photo-field.v1",terrainField,grid:draft.grid,start,exit,route:Object.freeze(route),actorProfiles:Object.freeze(Object.keys(SEIKKA_ACTOR_PROFILES)),actorSupport:Object.freeze(evaluateSeikkaActorSupport({waterZones:water,wallHeight})),actorField,wallMeshes:Object.freeze(walls.meshes),wallMesh:walls.meshes[0]||{vertices:new Float32Array(),indices:new Uint16Array()},floorMeshes:Object.freeze(floorMeshes(draft.grid,cellSize,bounds,heightAt)),environmentMeshes,blockers:Object.freeze(walls.blockers),waterZones:Object.freeze(water),lavaZones:Object.freeze(lava),heightAt,cellSize,bounds,reviewRequired:true,sourceThreshold:draft.threshold});
}
