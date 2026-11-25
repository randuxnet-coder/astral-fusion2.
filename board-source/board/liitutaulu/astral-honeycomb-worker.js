importScripts('./astral-honeycomb-v1.js?v=HONEY-01');
self.onmessage=e=>{
 const {id,part,options}=e.data||{};
 try{const out=AstralHoneycombV1.generate(part,options);self.postMessage({id,ok:true,out},[out.positions.buffer]);}
 catch(error){self.postMessage({id,ok:false,error:String(error?.message||error).slice(0,250)});}
};