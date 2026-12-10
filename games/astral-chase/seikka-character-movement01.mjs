// Seikka character-specific movement gate. Conservative by design:
// movement is denied when the authored field does not prove that the actor fits.
import {SEIKKA_ACTOR_PROFILES} from "./seikka-actor-profiles01.mjs";
import {canSeikkaActorOccupyAirspace} from "./seikka-actor-field01.mjs";
const finite=Number.isFinite;
const cellAt=(field,p)=>{if(!field||field.schema!=="astral.seikka.actor-field.v1"||![p?.x,p?.z].every(finite))return null;const col=Math.round((p.x-field.bounds.minX)/field.cellSize),row=Math.round((p.z-field.bounds.minZ)/field.cellSize);if(row<0||row>=field.rows||col<0||col>=field.cols)return null;return{row,col,tile:field.grid?.[row]?.[col],height:field.heights?.[row]?.[col],depth:field.waterDepths?.[row]?.[col]??null};};
export function canSeikkaActorMove(field,actorId,from,to,{radius=.12,ceilingClearance=null,waterDepth=null}={}){
 const actor=SEIKKA_ACTOR_PROFILES[actorId];if(!actor||!field||![from?.x,from?.y??0,from?.z,to?.x,to?.y??0,to?.z,radius].every(finite)||radius<0)return{ok:false,reason:"invalid-request"};
 const a=cellAt(field,from),b=cellAt(field,to);if(!a||!b)return{ok:false,reason:"outside-field"};
 if(actorId==="ufo"||actorId==="dragon"){
  const p={x:to.x,y:to.y??0,z:to.z};
  return canSeikkaActorOccupyAirspace(field,p,{radius})?{ok:true,reason:"airspace-clear"}:{ok:false,reason:"airspace-or-altitude-blocked"};
 }
 if(actorId==="shark"){
  if(b.tile!=="W")return{ok:false,reason:"water-only"};
  const depth=waterDepth??b.depth??null;
  if(!finite(depth)||depth<=0)return{ok:false,reason:"water-depth-not-authored"};
  return{ok:true,reason:"water-volume-clear"};
 }
 if(b.tile!==".")return{ok:false,reason:"ground-route-blocked"};
 if(actorId==="snake"&&(!finite(ceilingClearance)||ceilingClearance<.3))return{ok:false,reason:"low-clearance-not-authored"};
 if(actorId==="fox"&&radius>.35)return{ok:false,reason:"animal-clearance-exceeded"};
 const needsGroundHeight=finite(b.height);
 if(!needsGroundHeight)return{ok:false,reason:"terrain-height-missing"};
 return{ok:true,reason:"walkable-surface"};
}
export function canSeikkaActorUseAction(actorId,action){
 const actor=SEIKKA_ACTOR_PROFILES[actorId];if(!actor||typeof action!=="string")return false;
 return actor.capabilities.includes(action);
}
