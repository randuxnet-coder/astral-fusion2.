// Astral Chase level pack 0.3 — six connected environments, including Taivas and Helvetti.
function corridorCells(points){
  const cells=new Set();
  for(let i=0;i<points.length-1;i++){
    let [x,y]=points[i];const [tx,ty]=points[i+1];
    if(x!==tx&&y!==ty)throw new Error("Maze corridors must be orthogonal");
    const dx=Math.sign(tx-x),dy=Math.sign(ty-y);
    cells.add(x+","+y);
    while(x!==tx||y!==ty){x+=dx;y+=dy;cells.add(x+","+y);}
  }
  if(points.length)cells.add(points.at(-1).join(","));
  return cells;
}
function mazeWalls(width,height,paths){
  const open=new Set(paths.flatMap(path=>[...corridorCells(path)])),walls=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!open.has(x+","+y))walls.push([x,y]);
  return walls;
}
const taivasPaths=[
  [[1,7],[1,5],[3,5],[3,3],[6,3],[6,1],[9,1],[9,4],[11,4],[11,1]],
  [[1,6],[2,6],[2,7]],[[3,4],[4,4],[4,5]],[[4,3],[4,2]],[[6,2],[7,2]],
  [[8,1],[8,2],[8,3]],[[9,3],[10,3]],[[10,4],[10,5],[11,5],[11,7]],
  [[6,3],[6,4],[7,4],[7,5]],[[3,5],[3,7],[5,7]]
];
const helvettiPaths=[
  [[1,1],[1,3],[3,3],[3,6],[5,6],[5,4],[8,4],[8,7],[11,7]],
  [[1,2],[2,2]],[[2,3],[2,4],[3,4]],[[3,5],[4,5]],[[4,6],[4,7],[6,7]],
  [[5,5],[6,5]],[[6,4],[6,3],[8,3]],[[7,4],[7,5],[7,6]],
  [[8,5],[10,5],[10,7]],[[8,6],[9,6]],[[9,4],[10,4],[10,3]],
  [[1,1],[1,0],[3,0]]
];
export const LEVELS = {
  surface: {
    id:"surface", name:"Porkkanatarha", kind:"surface", width:13, height:9,
    start:[1,1], den:null,
    walls:[[4,1],[4,2],[4,3],[8,5],[8,6],[8,7],[2,6],[3,6]],
    hazards:[], collectibles:[[2,2],[6,1],[10,2],[2,5],[6,7],[10,6]],
    exits:[{at:[1,7],to:"burrow",arrive:[1,1],label:"Kaninkolo"},{at:[11,1],to:"sky",arrive:[1,7],label:"Pilvitaivas"}],
    description:"Kerää porkkanoita ja väistä kettua."
  },
  burrow: {
    id:"burrow", name:"Kaninkolo", kind:"underground", width:13, height:9,
    start:[1,1], den:[6,4],
    walls:[[2,1],[3,1],[5,1],[6,1],[9,1],[10,1],[2,2],[6,2],[10,2],[2,3],[4,3],[6,3],[8,3],[10,3],[4,4],[8,4],[2,5],[4,5],[8,5],[10,5],[2,6],[6,6],[10,6],[2,7],[3,7],[6,7],[7,7],[10,7]],
    hazards:[[4,2],[7,4],[9,6]], collectibles:[],
    exits:[{at:[1,1],to:"surface",arrive:[1,7],label:"Porkkanatarha"},{at:[11,7],to:"deep",arrive:[1,1],label:"Syväluola"}],
    description:"Turvapesä ja sokkelo. Kettu ei pääse tänne; käärmeitä ei voi hypätä yli."
  },
  deep: {
    id:"deep", name:"Syväluola", kind:"underground", width:13, height:9,
    start:[1,1], den:null,
    walls:[[3,0],[3,1],[3,2],[3,3],[7,1],[7,2],[7,3],[9,5],[9,6],[9,7],[4,6],[5,6],[6,6]],
    hazards:[[5,2],[8,4],[10,7]], collectibles:[[2,7],[11,2]],
    exits:[{at:[1,1],to:"burrow",arrive:[11,7],label:"Kaninkolo"}],
    description:"Syvempi luolasto, uusia reittejä ja vaaroja."
  },
  sky: {
    id:"sky", name:"Pilvitaivas", kind:"sky", width:13, height:9,
    start:[1,7], den:null,
    walls:[[4,3],[5,3],[9,5],[10,5]], hazards:[], collectibles:[[3,1],[7,2],[11,3]],
    exits:[{at:[1,7],to:"surface",arrive:[11,1],label:"Porkkanatarha"},{at:[11,7],to:"taivas",arrive:[1,7],label:"Taivas"}],
    description:"Pilvien yllä. Tästä reitti jatkuu Taivas-sokkeloon."
  },
  taivas: {
    id:"taivas", name:"Taivas", kind:"sky", width:13, height:9,
    start:[1,7], den:null, walls:mazeWalls(13,9,taivasPaths),
    hazards:[], collectibles:[[3,5],[6,1],[9,1],[7,4],[11,5]],
    exits:[{at:[1,7],to:"sky",arrive:[11,7],label:"Pilvitaivas"},{at:[11,1],to:"helvetti",arrive:[1,1],label:"Helvetti"}],
    description:"Yläilmojen sokkelo: vaaleat pilvisaarekkeet, kapeat käytävät ja kultaiset porkkanat."
  },
  helvetti: {
    id:"helvetti", name:"Helvetti", kind:"underground", width:13, height:9,
    start:[1,1], den:null, walls:mazeWalls(13,9,helvettiPaths),
    hazards:[[6,5],[9,6]], collectibles:[[2,4],[4,7],[7,6],[10,3]],
    exits:[{at:[1,1],to:"taivas",arrive:[11,1],label:"Takaisin Taivaaseen"},{at:[11,7],to:"deep",arrive:[11,7],label:"Syväluola"}],
    description:"Alaspäin laskeutuva tulinen sokkelo. Vältä vaarapaikkoja ja etsi uloskäynti."
  }
};
export const LEVEL_ORDER = ["surface","burrow","deep","sky","taivas","helvetti"];
