
importScripts('./astral-puzzle-csg.js?v=PUZZLE-02');
self.onmessage=e=>{
 const {id,part,job}=e.data||{};
 try{const data=AstralPuzzleCut.cutPart(part,job);
  self.postMessage({id,ok:true,data},[data.positions.buffer]);
 }catch(err){self.postMessage({id,ok:false,error:String(err?.message||err).slice(0,250)})}
};
