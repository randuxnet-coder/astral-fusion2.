/* Astral Seikka adapter for Liitutaulu's native magician XYZ model. */
const lineSamples=(points,count=8)=>{
 if(!Array.isArray(points)||!points.length)return[];
 if(points.length>=6){
  const out=points.map(p=>p.slice());
  const a=out[0],b=out[1],c=out[2],u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal);
  if(length>1e-8){const n=normal.map(x=>x/length);return out.flatMap(p=>[p.map((x,i)=>x+n[i]*.004),p.map((x,i)=>x-n[i]*.004)]);}
  return out;
 }
 if(points.length<2)return points.map(p=>p.slice());
 const start=points[0],end=points[points.length-1],axis=end.map((x,i)=>x-start[i]),length=Math.hypot(...axis)||1,d=axis.map(x=>x/length),ref=Math.abs(d[1])<.85?[0,1,0]:[1,0,0],u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]],ul=Math.hypot(...u)||1;u.forEach((x,i)=>u[i]=x/ul);const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],out=[];
 for(const t of [.12,.5,.88])for(let i=0;i<8;i++){const a=i*Math.PI/4;out.push(start.map((x,k)=>x+axis[k]*t+.026*(u[k]*Math.cos(a)+v[k]*Math.sin(a))));}
 return out;
};
const rotate=(point,pivot,angle)=>{const x=point[0]-pivot[0],y=point[1]-pivot[1],c=Math.cos(angle),s=Math.sin(angle);return[pivot[0]+x*c-y*s,pivot[1]+x*s+y*c,point[2]];};
function buildWizardLiitutauluParts({attachment,model,game,seconds=0,velocity=0}={}){
 if(!attachment?.magician||!attachment?.hat||!model?.makeParts||!game?.strokesToGameParts)return{ok:false,parts:[],error:'liitutaulu-wizard-api-missing'};
 let native=model.makeParts(attachment.magician());
 const hat=attachment.hat().map(p=>({...p,points:p.points.map(v=>[v[0],v[1]+1.72,v[2]])}));
 native=[...native,...hat].map(p=>({...p,points:lineSamples(p.points)}));
 const t=Number.isFinite(seconds)?seconds:0,walk=Math.max(0,Math.min(1,Number(velocity)||0)),swing=Math.sin(t*9)*.42*walk;
 const spin=(names,angle)=>{for(const name of names){const p=native.find(x=>x.name===name);if(!p?.points?.length)continue;const pivot=p.points[0];p.points=p.points.map(v=>rotate(v,pivot,angle));}};
 spin(['Oikea olkavarsi','Oikea kyynärvarsi','Oikea kämmen'],swing);
 spin(['Vasen olkavarsi','Vasen kyynärvarsi','Vasen kämmen'],-swing);
 spin(['Oikea jalka','Oikea kenkä'],-swing*.7);
 spin(['Vasen jalka','Vasen kenkä'],swing*.7);
 model.animate?.(native,{clip:walk>.08?'walk':'idle'},t);
 const parts=game.strokesToGameParts(native,1.78,1);
 if(parts.length<18)return{ok:false,parts:[],error:'liitutaulu-wizard-geometry-incomplete',nativeParts:native.length};
 return{ok:true,parts,nativeParts:native.length,source:'Liitutaulu D08a + D16ZB',animation:walk>.08?'walk':'idle'};
}
export{buildWizardLiitutauluParts};
