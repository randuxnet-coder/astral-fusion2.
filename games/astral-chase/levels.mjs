// Astral Chase level pack 0.2 — add a level here and connect it with exits.
export const LEVELS = {
  surface: {
    id:"surface", name:"Porkkanatarha", kind:"surface", width:13, height:9,
    start:[1,1], den:null,
    walls:[[4,1],[4,2],[4,3],[8,5],[8,6],[8,7],[2,6],[3,6]],
    hazards:[], collectibles:[[2,2],[6,1],[10,2],[2,5],[6,7],[10,6]],
    exits:[{at:[1,7],to:"burrow",arrive:[1,1],label:"Kaninkolo"},{at:[11,1],to:"sky",arrive:[1,7],label:"Taivaalle"}],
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
    exits:[{at:[1,7],to:"surface",arrive:[11,1],label:"Porkkanatarha"}],
    description:"Korkealla pilvien yllä. Taivas on oma vaihdettava kenttänsä."
  }
};
export const LEVEL_ORDER = ["surface","burrow","deep","sky"];
