/* Astral Seikka adapter for Liitutaulu's native magician XYZ model. */
const lineSamples=(points,count=8)=>{
 if(!Array.isArray(points))return[];
 if(points.length>=6)return points.map(p=>p.slice());
 if(points.length<2)return points.map(p=>p.slice());
 const out=[];
 for(let i=0;i<count;i++){const t=i/(count-1),q=t*(points.length-1),k=Math.min(points.length-2,Math.floor(q)),f=q-k;out.push(points[k].map((v,a)=>v+(points[k+1][a]-v)*f));}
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
