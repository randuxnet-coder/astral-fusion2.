import {buildMazeMapModel,resolveMazeWaypoint,cellToWorld} from "./pupu-maze-world01.mjs";

const STYLE=`
.pupu-maze-companion{position:absolute;z-index:8;top:calc(env(safe-area-inset-top,0px) + 150px);left:12px;width:min(34vw,220px);min-width:132px;padding:8px;border:1px solid #ffffff45;border-radius:14px;background:#10232dcc;color:#f5f2e9;backdrop-filter:blur(8px);font:12px system-ui,sans-serif;box-shadow:0 6px 24px #0005}
.pupu-maze-companion[hidden]{display:none}
.pupu-maze-companion header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;font-weight:700}
.pupu-maze-companion button{border:1px solid #ffffff44;border-radius:8px;background:#ffffff16;color:inherit;padding:4px 7px;font:inherit}
.pupu-maze-companion canvas{display:block;width:100%;aspect-ratio:1;touch-action:manipulation;border-radius:8px;background:#172d32}
.pupu-maze-companion small{display:block;margin-top:5px;opacity:.78;font-size:10px}
.pupu-maze-toggle{position:absolute;z-index:8;top:calc(env(safe-area-inset-top,0px) + 150px);left:12px;border:1px solid #ffffff55;border-radius:999px;background:#10232ddd;color:white;padding:7px 10px;font:12px system-ui,sans-serif}
@media(max-width:600px){.pupu-maze-companion{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 116px);left:10px;width:clamp(112px,31vw,156px);min-width:0;padding:6px}.pupu-maze-toggle{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 116px);left:10px}}
`;
export function createMazeCompanion({host,field,onWaypoint=()=>{},initiallyOpen=true}={}) {
  if(!host||!field) throw new TypeError("host and field are required");
  const doc=host.ownerDocument||globalThis.document;
  if(!doc) throw new Error("A browser document is required");
  if(!doc.getElementById("pupu-maze-companion-style")) {
    const style=doc.createElement("style");style.id="pupu-maze-companion-style";style.textContent=STYLE;doc.head.append(style);
  }
  const toggle=doc.createElement("button");toggle.type="button";toggle.className="pupu-maze-toggle";toggle.textContent="Avaa kartta";toggle.hidden=initiallyOpen;
  const panel=doc.createElement("section");panel.className="pupu-maze-companion";panel.setAttribute("aria-label","Sokkelokartta");panel.hidden=!initiallyOpen;
  const header=doc.createElement("header"),title=doc.createElement("span"),close=doc.createElement("button");
  title.textContent="Sokkelokartta";close.type="button";close.textContent="Piilota";close.setAttribute("aria-label","Piilota sokkelokartta");
  const canvas=doc.createElement("canvas");canvas.width=440;canvas.height=440;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Ylhäältä kuvattu sokkelo. Valitse avoin ruutu reittivihjeeksi.");
  const hint=doc.createElement("small");hint.textContent="Valitse avoin ruutu reittivihjeeksi.";
  header.append(title,close);panel.append(header,canvas,hint);host.append(toggle,panel);
  const ctx=canvas.getContext("2d");let latest=null,waypoint=null,open=initiallyOpen;
  function setOpen(value){open=!!value;panel.hidden=!open;toggle.hidden=open;}
  function draw(){
    if(!ctx||!latest)return;
    const model=buildMazeMapModel(field,latest),w=canvas.width,h=canvas.height,cell=w/model.cols;
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#213c3a";ctx.fillRect(0,0,w,h);
    for(let r=0;r<model.rows;r++)for(let c=0;c<model.cols;c++){
      ctx.fillStyle=model.grid[r][c]?"#65736a":"#d6d1b4";
      ctx.fillRect(c*cell+1,r*cell+1,cell-2,cell-2);
    }
    const route=waypoint?.cells||[];
    if(route.length){ctx.strokeStyle="#e5a84c";ctx.lineWidth=cell*.22;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();route.forEach((p,i)=>{const x=(p.col+.5)*cell,y=(p.row+.5)*cell;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();}
    for(const carrot of model.carrots){const p=latest.maze?{row:Math.round((carrot.z-field.origin.z)/field.cellSize),col:Math.round((carrot.x-field.origin.x)/field.cellSize)}:null;if(!p)continue;ctx.fillStyle="#f28a32";ctx.beginPath();ctx.arc((p.col+.5)*cell,(p.row+.5)*cell,cell*.22,0,Math.PI*2);ctx.fill();}
    const goal=cellToWorld(field,field.goal);ctx.fillStyle="#79c5a0";ctx.beginPath();ctx.arc((field.goal.col+.5)*cell,(field.goal.row+.5)*cell,cell*.27,0,Math.PI*2);ctx.fill();
    const pc=model.playerCell;if(pc){ctx.fillStyle="#f8f5e9";ctx.beginPath();ctx.arc((pc.col+.5)*cell,(pc.row+.5)*cell,cell*.29,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#20363b";ctx.lineWidth=3;ctx.stroke();}
  }
  function update(snapshot){latest=snapshot;draw();}
  function click(event){
    if(!latest)return;
    const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*field.cols,z=(event.clientY-rect.top)/rect.height*field.rows;
    const target={row:Math.floor(z),col:Math.floor(x)};
    const resolved=resolveMazeWaypoint(field,latest.player,target);
    if(!resolved){hint.textContent="Reittiä ei löydy tästä ruudusta.";waypoint=null;draw();return;}
    waypoint=resolved;hint.textContent="Reittivihje asetettu — ei teleporttausta.";draw();onWaypoint(resolved);
  }
  const hide=()=>setOpen(false),show=()=>setOpen(true);
  close.addEventListener("click",hide);toggle.addEventListener("click",show);canvas.addEventListener("click",click);
  return Object.freeze({element:panel,canvas,update,setOpen,getWaypoint:()=>waypoint,destroy(){close.removeEventListener("click",hide);toggle.removeEventListener("click",show);canvas.removeEventListener("click",click);panel.remove();toggle.remove();}});
}
