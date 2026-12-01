// Native Da Vinci material; existing renderer owns all transforms and draw passes.
// Only the bundled image is accepted here. General user image editing follows AI-BRIDGE01.
export function puppetTextureRuntime(){
 let image=null,texture=null,context=null,ready=false,failed=false,faces=0,frames=0;
 function load(){
  if(image)return;
  image=new Image();
  image.onload=()=>schedule();
  image.onerror=()=>{failed=true;schedule();};
  image.src=new URL('./vitruvian-man.webp',location.href).href;
 }
 function bind(){
  if(!gl||!program)return;
  const uniform=cameraUniform('u_puppetReady');
  gl.uniform1f(uniform,0);
  // A complete 1x1 sampler is required even in scenes with no textured faces.
  if(context!==gl){context=gl;texture=null;ready=false;}
  try{
   gl.activeTexture(gl.TEXTURE0);
   if(!texture){
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([208,181,141,255]));
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
   }else gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.uniform1i(cameraUniform('u_puppetImage'),0);
   if(!faces)return;
   load();
   if(!failed&&!ready&&image.complete&&image.naturalWidth&&image.naturalHeight){
    const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
    try{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);}
    finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);}
    ready=true;
   }
   if(ready){gl.uniform1f(uniform,1);frames++;}
  }catch(_){ready=false;failed=true;gl.uniform1f(uniform,0);}
 }
 return Object.freeze({bind,geometry:n=>{faces=n;},status:()=>({ready:ready&&context===gl,failed,faces,frames,asset:'vitruvian-man.webp',width:image?.naturalWidth||0,height:image?.naturalHeight||0})});
}
export function puppetFaces(item){
 const uv=item?.puppetSurface?.uv,points=item?.points,faces=item?.skin?.faces;
 if(item?.puppetSurface?.asset!=='vitruvian-man.webp'||!Array.isArray(uv)||!Array.isArray(points)||uv.length!==points.length||!Array.isArray(faces)||faces.length>2000)return null;
 const validUv=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)&&q.every(v=>v>=0&&v<=1);
 const result=[];
 for(const face of faces){
  if(!Array.isArray(face)||face.length!==3||!face.every(i=>Number.isInteger(i)&&i>=0&&i<points.length&&validUv(uv[i])&&Array.isArray(points[i])&&points[i].length===3&&points[i].every(Number.isFinite)))return null;
  result.push({v:face.map(i=>points[i]),c:[.816,.71,.55],puppetUV:face.map(i=>uv[i])});
 }
 return result;
}
