/* Astral B13C9: default visible magnets for five most recently created
   drawing objects. Distinct from the selected object's five nearest vertices. */
(()=>{'use strict';
 const STORAGE='astral.liitutaulu.recent-five-magnets.v1';
 const MAX_OBJECTS=5,MAX_POINTS=15;
 const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const roles=['start','middle','end'];
 const short={start:'A',middle:'K',end:'B'};
 function enabled(){
  // D15E hotfix: no A/K/B clutter when looking around the 3D scene.
  // Drawing anchors remain available in the point editor.
  const editing=!!(window.AstralPointEdit3DB13C10?.enabled?.() || window.AstralPointEdit2DB13C10?.enabled?.());
  if(!editing)return false;
  try{return localStorage.getItem(STORAGE)!=='0'}catch(_){return true}
 }
 function setEnabled(next){
  const show=!!next;
  try{localStorage.setItem(STORAGE,show?'1':'0')}catch(_){}
  try{document.dispatchEvent(new CustomEvent('astral:recent-five-magnets',{detail:{visible:show}}))}catch(_){}
  return show;
 }
 function recent(objects,readAnchors){
  if(!Array.isArray(objects)||!objects.length)return[];
  const out=[];
  const tail=objects.slice(-MAX_OBJECTS).reverse();
  for(let rank=0;rank<tail.length;rank++){
   const obj=tail[rank];
   if(!obj)continue;
   const objectId=String(obj.id||obj._b13cUID||'obj-'+rank);
   let arr;
   try{arr=readAnchors?readAnchors(obj):obj.anchors}catch(_){arr=null}
   if(!Array.isArray(arr))continue;
   for(const role of roles){
    const a=arr.find(v=>v?.role===role);
    if(!a||!validPoint(a.point))continue;
    out.push({objectId,rank:rank+1,role,label:short[role],
     point:a.point.slice(),locked:a.locked!==false});
   }
  }
  return out.slice(0,MAX_POINTS);
 }
 window.AstralRecentFiveB13C9=Object.freeze({
  version:1,maxObjects:MAX_OBJECTS,maxPoints:MAX_POINTS,
  enabled,setEnabled,recent,storageKey:STORAGE
 });
})();
