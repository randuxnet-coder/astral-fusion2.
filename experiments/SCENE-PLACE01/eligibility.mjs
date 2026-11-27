import {ownership} from '../SCENE-CLOCK01/ownership.mjs';
export function actorEligibility(clips,time,owner,{reachable,maxScale=Infinity}={}){
 if(typeof reachable!=='function'||typeof owner!=='string'||!owner||!(maxScale>0))throw Error('invalid eligibility policy');
 const rights=ownership(clips,time);
 const blocked=new Set([...rights.conflicts.map(x=>x.actor),...rights.owners.filter(x=>x.scene!==owner).map(x=>x.actor)]);
 return actor=>!blocked.has(actor.id)&&Number.isFinite(actor.scale)&&actor.scale<=maxScale&&reachable(actor)===true;
}
