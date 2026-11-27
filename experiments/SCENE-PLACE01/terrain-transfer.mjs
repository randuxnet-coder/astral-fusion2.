import {terrainPosition} from './terrain.mjs';
export function transferTerrain(world,from,to,target){
 if(typeof from!=='function'||typeof to!=='function'||typeof target!=='string'||!target)throw Error('invalid terrain transfer');
 const next=structuredClone(world);
 function move(p){
  const old=terrainPosition(p,from);
  return terrainPosition(p,to,p[1]-old[1]);
 }
 for(const actor of next.actors)actor.position=move(actor.position);
 for(const scene of next.instances)scene.transform.position=move(scene.transform.position);
 next.terrain=target;
 return next;
}
