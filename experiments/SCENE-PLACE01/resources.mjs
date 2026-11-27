export function resourceSelector(registry,{limit=32}={}){
 if(!Number.isInteger(limit)||limit<1)throw Error('invalid limit');
 const reservations=new Map();
 return Object.freeze({
  acquire({owner,model,position,radius,preferred,eligible=()=>true,create}){
   if(typeof owner!=='string'||!owner||typeof model!=='string'||!model||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(radius)||radius<0)throw Error('invalid request');
   const existing=[...reservations].find(([,o])=>o===owner);
   if(existing){const actor=registry.get(existing[0]);if(actor?.model!==model)throw Error('owner already reserved another model');return {actor,created:false};}
   const all=registry.list();
   const candidates=all.filter(a=>a.model===model&&!reservations.has(a.id)&&eligible(a)).map(a=>({a,d:Math.hypot(...a.position.map((v,i)=>v-position[i]))})).filter(x=>x.d<=radius);
   candidates.sort((x,y)=>Number(y.a.id===preferred)-Number(x.a.id===preferred)||x.d-y.d||(x.a.id<y.a.id?-1:x.a.id>y.a.id?1:0));
   let actor=candidates[0]?.a,created=false;
   if(!actor){
    if(all.length>=limit||typeof create!=='function')return null;
    const draft=create();
    if(draft?.model!==model||!eligible(draft))throw Error('invalid new actor');
    actor=registry.add(draft);created=true;
   }
   reservations.set(actor.id,owner);
   return {actor,created};
  },
  release(id,owner){if(reservations.get(id)!==owner)return false;return reservations.delete(id);}
 });
}
