import "../board-source/board/liitutaulu/xyz-skin.js";
import "../board-source/board/liitutaulu/dragon-d01.js";
import "../board-source/board/liitutaulu/dragon-joints.js";
import "../board-source/board/liitutaulu/dragon-flight.js";
import "../route-flight01f3c.js";
import { computeAstralDragonPrimitive } from "./NativeDragonGeometryFactory.mjs";

function rodrigues(point,origin,axis,angle){
  const length=Math.hypot(...axis);
  if(length<1e-10)return point.slice();
  const unit=axis.map(v=>v/length);
  const v=point.map((n,i)=>n-origin[i]),c=Math.cos(angle),s=Math.sin(angle),d=unit.reduce((sum,n,i)=>sum+n*v[i],0);
  const cr=[unit[1]*v[2]-unit[2]*v[1],unit[2]*v[0]-unit[0]*v[2],unit[0]*v[1]-unit[1]*v[0]];
  return origin.map((n,i)=>n+v[i]*c+cr[i]*s+unit[i]*d*(1-c));
}

export function createNativeDragonParts(){
  const target=globalThis.window;
  if(!target?.AstralDragonParts||!target?.AstralSkin?.fit||!target?.AstralDragonJoints||
     !target?.AstralDragonFlight||!target?.AstralRouteFlight01f3c){
    throw new Error("Astralin natiivin lohikäärmeen lähdeosat eivät latautuneet.");
  }
  target.AstralLinkedGeometryB13C5=Object.freeze({
    compute:computeAstralDragonPrimitive,
  });
  const parts=target.AstralDragonParts(false);
  if(!Array.isArray(parts)||parts.length<50||!parts.every(p=>p.libraryModel==="astral-dragon-d01")){
    throw new Error("Astralin lohikäärmemalli ei palauttanut odotettua natiivigeometriaa.");
  }
  return parts;
}

/** Existing Astral flight path + joint pose, adapted to the shared scene. */
export function createNativeDragonPoseAtTime(parts,{
  geometryScale=4,
  pathScale=18,
  updatesPerSecond=12,
  qualityProvider=null,
}={}){
  const target=globalThis.window;
  const flight=target.AstralDragonFlight;
  const route=target.AstralRouteFlight01f3c;
  const joints=target.AstralDragonJoints;
  if(!flight?.frame||!route?.begin||!route?.pose||!joints?.prepare){
    throw new Error("Astralin lohikäärmeen lento- tai nivelrajapinta puuttuu.");
  }
  if(!Number.isFinite(geometryScale)||geometryScale<=0||
     !Number.isFinite(pathScale)||pathScale<=0||
     !Number.isFinite(updatesPerSecond)||updatesPerSecond<=0||
     (qualityProvider!==null&&typeof qualityProvider!=="function")){
    throw new TypeError("Invalid native dragon flight scale or update rate.");
  }
  const motion=route.begin(parts,[0,0,0]);
  if(!motion)throw new Error("Astralin natiivin lentoradan alustus epäonnistui.");
  const duration=9.5;
  let lastTime=-Infinity;
  return ({elapsedSeconds})=>{
    if(!Number.isFinite(elapsedSeconds))return null;
    const time=((elapsedSeconds%duration)+duration)%duration;
    const requestedRate=Number(qualityProvider?.()?.updatesPerSecond);
    const rate=Number.isFinite(requestedRate)&&requestedRate>0?requestedRate:updatesPerSecond;
    const interval=1/rate;
    if(time-lastTime>=0&&time-lastTime<interval)return null;
    lastTime=time;
    motion.time=time;
    motion.yaw=motion.baseYaw;
    const posed=route.pose(motion,[0,0,0],joints,rodrigues);
    const posedParts=parts.map((part,index)=>({...part,points:posed[index].map(point=>point.slice())}));
    for(const [id,degrees] of flight.legs(time)){
      const change=joints.prepare(posedParts,id,degrees,rodrigues);
      if(!change?.changes)continue;
      for(const item of change.changes)item.p.points=item.points;
      if(change.part)change.part.jointDegrees=change.next;
    }
    const frame=flight.frame(time);
    return posedParts.map(part=>({
      ...part,
      points:part.points.map(point=>{
        const local=frame.world(point).map((value,k)=>value-frame.pos[k]);
        return local.map((value,k)=>value*geometryScale+frame.pos[k]*pathScale);
      }),
    }));
  };
}
