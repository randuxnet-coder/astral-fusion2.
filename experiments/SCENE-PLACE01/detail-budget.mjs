export function detailBudget(actors,{full=12,medium=32}={}){
 if(!Number.isInteger(full)||!Number.isInteger(medium)||full<0||medium<0)throw Error('invalid budget');
 const sorted=actors.filter(a=>a.visible).sort((a,b)=>Number(!!b.selected)-Number(!!a.selected)||a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0));
 const levels=new Map(sorted.map((a,i)=>[a.id,i<full?'full':i<full+medium?'medium':'low']));
 return actors.map(a=>({id:a.id,detail:levels.get(a.id)||'hidden'}));
}
