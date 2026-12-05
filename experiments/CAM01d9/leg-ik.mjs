// CAM01d9: shared two-bone XYZ solve, independent of character, camera and geometry writes.
export function solveLeg(hip,ankle,upper,lower,bend){
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
 const fail=reason=>({ok:false,reason});
 if(![hip,ankle,bend].every(valid)||![upper,lower].every(x=>Number.isFinite(x)&&x>1e-8))return fail('invalid');
 const delta=sub(ankle,hip),d=len(delta),eps=Math.max(upper,lower)*1e-7;
 if(d<Math.max(Math.abs(upper-lower)+eps,eps)||d>upper+lower+eps)return fail('unreachable');
 const axis=mul(delta,1/d),side=sub(bend,mul(axis,dot(bend,axis))),n=len(side);
 if(n<1e-8)return fail('ambiguous-knee-plane');
 const along=(upper*upper-lower*lower+d*d)/(2*d),height=Math.sqrt(Math.max(0,upper*upper-along*along));
 const knee=add(add(hip,mul(axis,along)),mul(side,height/n));
 if(!valid(knee)||Math.abs(len(sub(knee,hip))-upper)>eps*2||Math.abs(len(sub(ankle,knee))-lower)>eps*2)return fail('numerical');
 return {ok:true,hip:hip.slice(),knee,ankle:ankle.slice()};
}
