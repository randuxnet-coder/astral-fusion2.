import {buildMazeMapModel,resolveMazeWaypoint,cellToWorld} from "./pupu-maze-world01.mjs";

// PUPU-2VIEW — karttaikkuna on säädettävä: raahaus, koon muutos, kulman vaihto,
// sulkeminen (Piilota + Esc + toggle). Malli: pupu-hybrid-companion01.mjs,
// sovitettu tämän moduulin rakenteeseen (ei kopioitu sokeasti).
export const MAZE_PANEL_MIN_WIDTH=126;
export const MAZE_PANEL_MIN_HEIGHT=140;
export const MAZE_PANEL_EDGE=8;

// Puhtaat apufunktiot — testattavissa ilman DOMia.
export function clampPanelSize(width,height,hostWidth,hostHeight){
  const maxW=Math.max(MAZE_PANEL_MIN_WIDTH,(hostWidth||0)-16);
  const maxH=Math.max(MAZE_PANEL_MIN_HEIGHT,(hostHeight||0)-16);
  return{width:Math.max(MAZE_PANEL_MIN_WIDTH,Math.min(maxW,Number.isFinite(width)?width:MAZE_PANEL_MIN_WIDTH)),
    height:Math.max(MAZE_PANEL_MIN_HEIGHT,Math.min(maxH,Number.isFinite(height)?height:MAZE_PANEL_MIN_HEIGHT))};
}
export function clampPanelPosition(left,top,panelWidth,panelHeight,hostWidth,hostHeight){
  const maxLeft=Math.max(MAZE_PANEL_EDGE,(hostWidth||0)-(panelWidth||0)-MAZE_PANEL_EDGE);
  const maxTop=Math.max(MAZE_PANEL_EDGE,(hostHeight||0)-(panelHeight||0)-MAZE_PANEL_EDGE);
  return{left:Math.max(MAZE_PANEL_EDGE,Math.min(maxLeft,Number.isFinite(left)?left:MAZE_PANEL_EDGE)),
    top:Math.max(MAZE_PANEL_EDGE,Math.min(maxTop,Number.isFinite(top)?top:MAZE_PANEL_EDGE))};
}
// Kulmat: 0 = oikea ylä, 1 = vasen ylä, 2 = vasen ala, 3 = oikea ala.
// Yläkulmat pysyvät otsikko- ja kameranappien alapuolella (topOffset 140 px).
export function panelCornerPosition(corner,hostWidth,hostHeight,panelWidth,panelHeight,topOffset=140){
  const c=((corner%4)+4)%4;
  const right=Math.max(MAZE_PANEL_EDGE,(hostWidth||0)-(panelWidth||0)-MAZE_PANEL_EDGE);
  const bottom=Math.max(MAZE_PANEL_EDGE,(hostHeight||0)-(panelHeight||0)-MAZE_PANEL_EDGE);
  const top=Math.max(MAZE_PANEL_EDGE,Math.min(topOffset,bottom));
  return{left:(c===1||c===2)?MAZE_PANEL_EDGE:right,top:c<2?top:bottom};
}

const STYLE=`
.pupu-maze-companion{position:absolute;z-index:8;top:calc(env(safe-area-inset-top,0px) + 140px);right:12px;left:auto;width:min(34vw,220px);min-width:132px;padding:8px 8px 24px;border:1px solid #ffffff45;border-radius:14px;background:#10232dcc;color:#f5f2e9;backdrop-filter:blur(8px);font:12px system-ui,sans-serif;box-shadow:0 6px 24px #0005;box-sizing:border-box;overflow:auto}
.pupu-maze-companion[hidden]{display:none}
.pupu-maze-companion header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;font-weight:700;cursor:move;touch-action:none;user-select:none}
.pupu-maze-companion button{border:1px solid #ffffff44;border-radius:8px;background:#ffffff16;color:inherit;padding:4px 7px;font:inherit}
.pupu-maze-companion canvas{display:block;width:100%;aspect-ratio:1;touch-action:manipulation;border-radius:8px;background:#172d32}
.pupu-maze-companion small{display:block;margin-top:5px;opacity:.78;font-size:10px}
.pupu-maze-toggle{position:absolute;z-index:8;top:calc(env(safe-area-inset-top,0px) + 100px);right:12px;left:auto;border:1px solid #ffffff55;border-radius:999px;background:#10232ddd;color:white;padding:7px 10px;font:12px system-ui,sans-serif}
.pupu-maze-resize{position:absolute;right:2px;bottom:2px;width:22px;height:22px;padding:0!important;border:0!important;background:transparent!important;cursor:nwse-resize;touch-action:none;font-size:17px!important;line-height:20px!important}
@media(max-width:600px){.pupu-maze-companion{top:calc(env(safe-area-inset-top,0px) + 140px);bottom:auto;right:10px;left:auto;width:clamp(112px,31vw,156px);min-width:0;padding:6px 6px 24px}.pupu-maze-toggle{top:calc(env(safe-area-inset-top,0px) + 100px);bottom:auto;right:10px;left:auto}}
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
  const header=doc.createElement("header"),title=doc.createElement("span"),positionButton=doc.createElement("button"),close=doc.createElement("button");
  title.textContent="Sokkelokartta";positionButton.type="button";positionButton.textContent="Sijainti";positionButton.setAttribute("aria-label","Siirrä karttaikkuna seuraavaan kulmaan");close.type="button";close.textContent="Piilota";close.setAttribute("aria-label","Piilota sokkelokartta");
  const canvas=doc.createElement("canvas");canvas.width=440;canvas.height=440;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Ylhäältä kuvattu sokkelo. Valitse avoin ruutu reittivihjeeksi.");
  const hint=doc.createElement("small");hint.textContent="Valitse avoin ruutu reittivihjeeksi. Vedä otsikosta siirtääksesi; kulmakahvasta muutat kokoa.";
  const resizeHandle=doc.createElement("button");resizeHandle.type="button";resizeHandle.className="pupu-maze-resize";resizeHandle.textContent="◢";resizeHandle.setAttribute("aria-label","Muuta karttaikkunan kokoa");
  header.append(title,positionButton,close);panel.append(header,canvas,hint,resizeHandle);host.append(toggle,panel);
  const ctx=canvas.getContext("2d");let latest=null,waypoint=null,open=initiallyOpen,corner=0,drag=null,resize=null;
  const hostRect=()=>host.getBoundingClientRect();
  function clampPanel(){
    const r=hostRect(),p=panel.getBoundingClientRect();
    const pos=clampPanelPosition(p.left-r.left,p.top-r.top,p.width,p.height,r.width,r.height);
    panel.style.left=pos.left+"px";panel.style.top=pos.top+"px";panel.style.right="auto";panel.style.bottom="auto";
  }
  function placeCorner(index){
    corner=((index%4)+4)%4;
    const r=hostRect(),p=panel.getBoundingClientRect();
    const pos=panelCornerPosition(corner,r.width,r.height,p.width,p.height,140);
    panel.style.left=pos.left+"px";panel.style.top=pos.top+"px";panel.style.right="auto";panel.style.bottom="auto";
  }
  function setOpen(value){open=!!value;panel.hidden=!open;toggle.hidden=open;if(open&&panel.style.left==="")placeCorner(corner);}
  function draw(){
    if(!ctx||!latest)return;
    const model=buildMazeMapModel(field,latest),w=canvas.width,h=canvas.height,cell=w/model.cols;
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#213c3a";ctx.fillRect(0,0,w,h);
    for(let r=0;r<model.rows;r++)for(let c=0;c<model.cols;c++){
      ctx.fillStyle=model.grid[r][c]?"#65736a":"#d6d1b4";
      ctx.fillRect(c*cell+1,r*cell+1,cell-2,cell-2);
      if(!model.grid[r][c]&&field.sampleHeight){
        const wx=field.origin.x+(c+.5)*field.cellSize,wz=field.origin.z+(r+.5)*field.cellSize;
        const h=field.sampleHeight(wx,wz),a=Number.isFinite(h)?Math.max(0,Math.min(.45,h/6)):0;
        if(a>0.02){ctx.fillStyle=`rgba(46,90,52,${a})`;ctx.fillRect(c*cell+1,r*cell+1,cell-2,cell-2);}
      }
    }
    for(const ob of (model.obstacles||[])){
      if(ob.kind==="burrow"){
        const bx=(Math.round((ob.x-field.origin.x)/field.cellSize)+.5)*cell,by=(Math.round((ob.z-field.origin.z)/field.cellSize)+.5)*cell;
        ctx.fillStyle="#5a3d22";ctx.beginPath();ctx.arc(bx,by,cell*.34,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#1d1208";ctx.beginPath();ctx.arc(bx,by,cell*.2,0,Math.PI*2);ctx.fill();
      }else if(ob.kind==="cave"){
        const cx=(ob.x-field.origin.x)/field.cellSize*cell,cy=(ob.z-field.origin.z)/field.cellSize*cell;
        ctx.strokeStyle="#b48be0";ctx.setLineDash([5,4]);ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(cx,cy,ob.rx/field.cellSize*cell,ob.rz/field.cellSize*cell,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      }
    }
    ctx.strokeStyle="#ffffff55";ctx.lineWidth=2;ctx.strokeRect(1,1,w-2,h-2);
    const route=waypoint?.cells||[];
    if(route.length){ctx.strokeStyle="#e5a84c";ctx.lineWidth=cell*.22;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();route.forEach((p,i)=>{const x=(p.col+.5)*cell,y=(p.row+.5)*cell;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();}
    for(const carrot of model.carrots){const p=latest.maze?{row:Math.round((carrot.z-field.origin.z)/field.cellSize),col:Math.round((carrot.x-field.origin.x)/field.cellSize)}:null;if(!p)continue;ctx.fillStyle="#f28a32";ctx.beginPath();ctx.arc((p.col+.5)*cell,(p.row+.5)*cell,cell*.22,0,Math.PI*2);ctx.fill();}
    if(field.goal){ctx.fillStyle="#79c5a0";ctx.beginPath();ctx.arc((field.goal.col+.5)*cell,(field.goal.row+.5)*cell,cell*.27,0,Math.PI*2);ctx.fill();}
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
  const onKey=event=>{if(event.key==="Escape"&&open)hide();};
  const dragStart=e=>{if(e.target.closest("button"))return;e.preventDefault();const r=panel.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};header.setPointerCapture(e.pointerId);};
  const dragMove=e=>{if(!drag||drag.id!==e.pointerId)return;const r=hostRect(),p=panel.getBoundingClientRect();const pos=clampPanelPosition(drag.left-r.left+e.clientX-drag.x,drag.top-r.top+e.clientY-drag.y,p.width,p.height,r.width,r.height);panel.style.left=pos.left+"px";panel.style.top=pos.top+"px";panel.style.right="auto";panel.style.bottom="auto";};
  const dragEnd=e=>{if(drag&&drag.id===e.pointerId)drag=null;};
  const resizeStart=e=>{e.preventDefault();e.stopPropagation();const r=panel.getBoundingClientRect();resize={id:e.pointerId,x:e.clientX,y:e.clientY,width:r.width,height:r.height};resizeHandle.setPointerCapture(e.pointerId);};
  const resizeMove=e=>{if(!resize||resize.id!==e.pointerId)return;const r=hostRect();const size=clampPanelSize(resize.width+e.clientX-resize.x,resize.height+e.clientY-resize.y,r.width,r.height);panel.style.width=size.width+"px";panel.style.height=size.height+"px";panel.style.maxHeight="calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 16px)";clampPanel();};
  const resizeEnd=e=>{if(resize&&resize.id===e.pointerId)resize=null;};
  const cyclePosition=()=>placeCorner(corner+1);
  close.addEventListener("click",hide);toggle.addEventListener("click",show);canvas.addEventListener("click",click);
  positionButton.addEventListener("click",cyclePosition);
  header.addEventListener("pointerdown",dragStart);header.addEventListener("pointermove",dragMove);header.addEventListener("pointerup",dragEnd);header.addEventListener("pointercancel",dragEnd);
  resizeHandle.addEventListener("pointerdown",resizeStart);resizeHandle.addEventListener("pointermove",resizeMove);resizeHandle.addEventListener("pointerup",resizeEnd);resizeHandle.addEventListener("pointercancel",resizeEnd);
  doc.addEventListener("keydown",onKey);globalThis.addEventListener?.("resize",clampPanel);
  return Object.freeze({element:panel,canvas,update,setOpen,getWaypoint:()=>waypoint,getCorner:()=>corner,setCorner:placeCorner,destroy(){close.removeEventListener("click",hide);toggle.removeEventListener("click",show);canvas.removeEventListener("click",click);positionButton.removeEventListener("click",cyclePosition);header.removeEventListener("pointerdown",dragStart);header.removeEventListener("pointermove",dragMove);header.removeEventListener("pointerup",dragEnd);header.removeEventListener("pointercancel",dragEnd);resizeHandle.removeEventListener("pointerdown",resizeStart);resizeHandle.removeEventListener("pointermove",resizeMove);resizeHandle.removeEventListener("pointerup",resizeEnd);resizeHandle.removeEventListener("pointercancel",resizeEnd);doc.removeEventListener("keydown",onKey);globalThis.removeEventListener?.("resize",clampPanel);panel.remove();toggle.remove();}});
}
