export function terrainPosition(position,sample,offset=0){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||typeof sample!=='function'||!Number.isFinite(offset))throw Error('invalid terrain placement');
 const [x,,z]=position;
 const y=sample(x,z);
 if(!Number.isFinite(y)||!Number.isFinite(y+offset))throw Error('terrain unavailable');
 return [x,y+offset,z];
}
