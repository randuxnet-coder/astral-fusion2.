// CAM01d8 prototype: world-space foot targets, independent of camera and mesh.
// Inputs and outputs are XYZ in scene units, Y up. One step = one foot swing.
const finite = Number.isFinite;
const point = p => Array.isArray(p) && p.length === 3 && p.every(finite);
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const smooth = t => t*t*(3-2*t);
const ground = (fn,x,z) => {const y=fn(x,z);if(!finite(y))throw new RangeError('Invalid terrain height');return y;};
export function createGait({position,heading=[0,0,1],stepLength=.45,footSpacing=.19,clearance=.09,soleOffset=0,heightAt=()=>0}={}) {
  if(!point(position)||!point(heading)||![stepLength,footSpacing,clearance,soleOffset].every(finite)||stepLength<=0||footSpacing<=0||clearance<0||typeof heightAt!=='function')throw new RangeError('Invalid gait parameters');
  const direction=(x,z)=>{const l=Math.hypot(x,z);if(l<1e-12)throw new RangeError('Invalid heading');return [x/l,0,z/l];};
  let dir=direction(heading[0],heading[2]),prev=position.slice(),distance=0,phase=0,swing=0;
  const place=(p,d,i,a=0)=>{const sign=i===0?-1:1,x=p[0]+d[0]*a+sign*d[2]*footSpacing/2,z=p[2]+d[2]*a-sign*d[0]*footSpacing/2;return [x,ground(heightAt,x,z)+soleOffset,z];};
  let feet=[place(prev,dir,0),place(prev,dir,1)],start=feet[0].slice(),target=place(prev,dir,0,stepLength*1.5);
  const snapshot=()=>({distance,phase,swing: swing===0?'left':'right',left:feet[0].slice(),right:feet[1].slice()});
  function advance(position){
    if(!point(position))throw new RangeError('Invalid position');
    const dx=position[0]-prev[0],dz=position[2]-prev[2],delta=Math.hypot(dx,dz);
    if(delta<1e-12){prev=position.slice();return snapshot();}
    if(delta/stepLength>1000)throw new RangeError('Discontinuity: reset gait before teleport');
    // Transactional update: malformed height callbacks do not corrupt saved state.
    const saved={prev,dir,distance,phase,swing,feet:feet.map(p=>p.slice()),start,target};
    try {
      dir=direction(dx,dz);let remaining=delta,used=0;const base=prev;
      while(remaining>1e-12){
        if(phase===0){start=feet[swing].slice();target=place(mix(base,position,used/delta),dir,swing,stepLength*1.5);}
        const amount=Math.min(remaining,stepLength*(1-phase));used+=amount;remaining-=amount;phase=Math.min(1,phase+amount/stepLength);distance+=amount;
        const f=mix(start,target,smooth(phase));const floor=ground(heightAt,f[0],f[2])+soleOffset;
        f[1]=Math.max(f[1],floor)+clearance*Math.sin(Math.PI*phase);feet[swing]=f;
        if(phase>=1-1e-10){feet[swing]=target.slice();phase=0;swing=1-swing;}
      }
      prev=position.slice();return snapshot();
    } catch(e){({prev,dir,distance,phase,swing,feet,start,target}=saved);throw e;}
  }
  return Object.freeze({advance,snapshot});
}
