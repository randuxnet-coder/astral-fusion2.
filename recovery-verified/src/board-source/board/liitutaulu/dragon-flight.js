/* All route times are scene seconds. The dragon's forward vector is local -X. */
(()=>{'use strict';
const keys=[
 [0,-1.05,.88,-.65],[1.6,-.70,1.18,-1.68],[3.1,.60,1.24,-1.35],
 [4.4,1.22,1.02,-.36],[5.2,1.09,.66,.06],[6.3,.68,.59,.14],
 [7,.30,.59,.25],[8,-.16,.55,.66],[9.5,-.50,.26,1.22]
];
function curve(t){
 const last=keys.length-1;
 const i=keys.findIndex(k=>k[0]>t);
 const j=i<0?last-1:Math.max(0,i-1);
 const a=keys[j],b=keys[j+1],dt=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/dt));
 const slope=(n,k)=>{const l=keys[Math.max(0,n-1)],r=keys[Math.min(last,n+1)];return n===last?0:(r[k]-l[k])/(r[0]-l[0]);};
 return [1,2,3].map(k=>(2*u**3-3*u*u+1)*a[k]+(u**3-2*u*u+u)*dt*slope(j,k)+(-2*u**3+3*u*u)*b[k]+(u**3-u*u)*dt*slope(j+1,k));
}
function smooth(a,b,t){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);}
function frame(t,trim=[0,0,0]){
 const at=curve(t),early=curve(Math.min(9.47,t)-.015),late=curve(Math.min(9.47,t)+.015);
 const yaw=Math.atan2(late[2]-early[2],early[0]-late[0]);
 const dip=.72*smooth(4.3,5.15,t)*(1-smooth(6.55,7.45,t));
 const bank=.23*Math.sin(t*.94)*(1-smooth(4,5,t));
 const w=smooth(4.35,5.1,t)*(1-smooth(6.5,8,t));
 const pos=at.map((v,i)=>v+w*trim[i]);
 const cz=Math.cos(dip),sz=Math.sin(dip),cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(bank),sx=Math.sin(bank);
 return {pos,world:([x,y,z])=>{const h=y*cx-z*sx,d=y*sx+z*cx,f=x*cz-h*sz;return [pos[0]+cy*f+sy*d,pos[1]+x*sz+h*cz,pos[2]-sy*f+cy*d];}};
}
function legs(t){const joints=[];for(const leg of ['foreL','foreR','hindL','hindR']){
 joints.push([leg+'upper',62],[leg+'lower',28],[leg+'foot',-56]);}
 return joints;
}
window.AstralDragonFlight={curve,smooth,frame,legs};
})();
