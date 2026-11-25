// ANIM01a: pure XYZ two-link IK, based on the existing dragon reach-limited solver.
// No DOM, camera, storage, model names, renderer or mutation of source geometry.
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a);
const unit=a=>{const n=len(a);return Number.isFinite(n)&&n>0?mul(a,1/n):null;};
const reject=()=>null;
const project=(v,dir)=>sub(v,mul(dir,dot(v,dir)));
export function solveTwoLink({root,knee,end,target,pole}={}){
  if(![root,knee,end,target].every(vec)||(pole!==undefined&&!vec(pole)))return reject();
  const first=sub(knee,root),second=sub(end,knee),a=len(first),b=len(second),scale=Math.max(a,b);
  if(!Number.isFinite(scale)||scale<1e-9||scale>1e9||Math.min(a,b)/scale<1e-8)return reject();
  const A=a/scale,B=b/scale,lo=Math.abs(A-B),hi=A+B;
  const v=mul(sub(target,root),1/scale),requested=len(v);
  if(!Number.isFinite(requested))return reject();
  const rest=mul(sub(end,root),1/scale),upper=mul(first,1/scale);
  const dir=unit(v)||unit(rest)||unit(upper);
  if(!dir)return reject();
  // Preserve requested bend where available; use the rest-pose direction before a deterministic axis.
  const preferred=pole===undefined?upper:mul(sub(pole,root),1/scale);
  let side=null,source='pole';
  for(const [label,candidate] of [['pole',preferred],['rest',upper]]){
    const p=project(candidate,dir);if(len(p)>1e-10){side=unit(p);source=label;break;}
  }
  if(!side){
    const axes=[[1,0,0],[0,1,0],[0,0,1]].sort((a,b)=>Math.abs(dot(a,dir))-Math.abs(dot(b,dir)));
    side=unit(project(axes[0],dir));source='fallback';
  }
  if(!side)return reject();
  const d=Math.max(lo,Math.min(hi,requested));
  let along,height;
  if(d===0){along=0;height=A;}
  else{
    // Difference of squares in factored form avoids unnecessary cancellation.
    along=Math.max(-A,Math.min(A,((A-B)*(A+B)/d+d)*.5));
    height=Math.sqrt(Math.max(0,(A-along)*(A+along)));
  }
  const solvedEnd=add(root,mul(dir,d*scale));
  const solvedKnee=add(root,mul(add(mul(dir,along),mul(side,height)),scale));
  if(!vec(solvedEnd)||!vec(solvedKnee))return reject();
  const error=len(sub(target,solvedEnd));
  if(!Number.isFinite(error))return reject();
  return {root:root.slice(),knee:solvedKnee,end:solvedEnd,reach:requested>hi?'far':requested<lo?'near':'reachable',targetError:error,bendSource:source};
}
// Legacy line-bone adapter: return a proposal, not a geometry mutation.
// The foot is translated by the same XYZ correction so its shape stays rigid.
export function planLineLimb({upper,lower,foot,target,pole,root}={}){
  if(!Array.isArray(upper)||upper.length!==2||!upper.every(vec)||!Array.isArray(lower)||lower.length!==2||!lower.every(vec)||!Array.isArray(foot)||!foot.length||!foot.every(vec)||!vec(target)||!vec(root))return null;
  const scale=Math.max(len(sub(upper[1],upper[0])),len(sub(lower[1],lower[0])));
  if(!Number.isFinite(scale)||scale<=0||len(sub(upper[1],lower[0]))>scale*1e-6)return null;
  const shift=sub(root,upper[0]);
  const r=solveTwoLink({root,knee:add(upper[1],shift),end:add(lower[1],shift),target,pole});
  if(!r)return null;
  const delta=sub(r.end,target),newFoot=foot.map(p=>add(p,delta));
  if(!newFoot.every(vec))return null;
  return {upper:[r.root,r.knee.slice()],lower:[r.knee.slice(),r.end],foot:newFoot,reach:r.reach,targetError:r.targetError,bendSource:r.bendSource};
}
