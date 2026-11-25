/* Astral K04M – kuvan tuonti 3D-turkkipinnalle, ilman pilvilatausta. */
(()=>{'use strict';
 if(window.AstralK04M)return;
 const KEY='astral.k04m.fur.image.v1',DRAFT='astral.3d.draft.02cl.v1';
 const en=document.documentElement.lang==='en';
 const tr=(fi,eng)=>en?eng:fi;
 let card=null,note=null,deleteButton=null,textureImage=null,paintCount=0,lastYaw=null,hooked=false,gl=null;
 let program=null,tex=null,buf=null,count=0,sourceKey='',lastError='';
 const inputGallery=document.createElement('input');
 inputGallery.type='file';inputGallery.accept='image/*';inputGallery.style.display='none';
 const inputCamera=document.createElement('input');
 inputCamera.type='file';inputCamera.accept='image/*';inputCamera.setAttribute('capture','environment');inputCamera.style.display='none';
 const validParts=()=>{
   let d;try{d=JSON.parse(localStorage.getItem(DRAFT)||'null')}catch(_){return null}
   if(!d||!Array.isArray(d.strokes))return null;
   const base=d.strokes.filter(s=>!s.k04lFur),first=base.slice(0,23);
   if(first.length!==23||first.reduce((n,s)=>n+(Array.isArray(s.edges)?s.edges.length:0),0)!==561)return null;
   return {first,hasFur:d.strokes.some(s=>s.k04lFur)};
 };
 const say=s=>{if(note)note.textContent=s};
 const mesh=(part)=>{
   const pts=part?.points;if(!Array.isArray(pts)||pts.length<8)throw Error('Missing XYZ surface');
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(const p of pts){if(!Array.isArray(p)||p.length!==3)continue;for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}}
   const mid=lo.map((v,i)=>(v+hi[i])/2),rad=lo.map((v,i)=>Math.max(.02,(hi[i]-v)/2)*1.008);
   const v=[],nx=24,ny=14;
   const xyz=(u,t)=>{const a=(u-.5)*2.3,b=(t-.5)*1.95,cb=Math.cos(b);return [mid[0]+rad[0]*Math.sin(a)*cb,mid[1]+rad[1]*Math.sin(b),mid[2]-rad[2]*Math.cos(a)*cb,u,t]};
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
     const a=xyz(x/nx,y/ny),b=xyz((x+1)/nx,y/ny),c=xyz(x/nx,(y+1)/ny),d=xyz((x+1)/nx,(y+1)/ny);
     v.push(...a,...b,...c,...b,...d,...c);
   }
   return new Float32Array(v);
 };
 const compile=(g,type,src)=>{
   const shader=g.createShader(type);g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader)||'K04M shader');
   return shader;
 };
 function setup(g,part){
   if(program)return;
   const vs=compile(g,g.VERTEX_SHADER,
     'attribute vec3 a_pos;attribute vec2 a_uv;uniform float u_yaw,u_pitch,u_zoom,u_aspect;varying vec2 v_uv;void main(){vec3 p=a_pos;float cy=cos(u_yaw),sy=sin(u_yaw);p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);float cx=cos(u_pitch),sx=sin(u_pitch);p=vec3(p.x,cx*p.y-sx*p.z,sx*p.y+cx*p.z);float f=3.2/(3.6-p.z)*u_zoom;gl_Position=vec4(p.x*f/u_aspect,p.y*f,p.z*.12,1.0);v_uv=vec2(a_uv.x,1.0-a_uv.y);}');
   const fs=compile(g,g.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D u_photo;varying vec2 v_uv;void main(){gl_FragColor=texture2D(u_photo,v_uv);}');
   program=g.createProgram();g.attachShader(program,vs);g.attachShader(program,fs);g.linkProgram(program);
   if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('K04M shader link');
   buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);const verts=mesh(part);
   count=verts.length/5;g.bufferData(g.ARRAY_BUFFER,verts,g.STATIC_DRAW);
   tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 }
 function paint(g,base,originalDraw){
   if(!textureImage||!validParts()?.hasFur||!base||base===program)return;
   const y=g.getUniformLocation(base,'u_yaw'),p=g.getUniformLocation(base,'u_pitch'),z=g.getUniformLocation(base,'u_zoom'),a=g.getUniformLocation(base,'u_aspect');
   if(y===null||p===null||z===null||a===null)return;
   const yaw=g.getUniform(base,y),pitch=g.getUniform(base,p),zoom=g.getUniform(base,z),aspect=g.getUniform(base,a);
   if([yaw,pitch,zoom,aspect].some(v=>!Number.isFinite(v)))return;
   const parts=validParts();if(!parts)return;
   const lastProg=g.getParameter(g.CURRENT_PROGRAM),lastBuffer=g.getParameter(g.ARRAY_BUFFER_BINDING),lastActive=g.getParameter(g.ACTIVE_TEXTURE);
   g.activeTexture(g.TEXTURE0);const lastTex=g.getParameter(g.TEXTURE_BINDING_2D);
   const depthWas=g.isEnabled(g.DEPTH_TEST),blendWas=g.isEnabled(g.BLEND);
   try{
     setup(g,parts.first[0]);
     if(!sourceKey||textureImage.src!==sourceKey){
       g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
       g.bindTexture(g.TEXTURE_2D,tex);
       g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,textureImage);
       sourceKey=textureImage.src;
     }
     g.useProgram(program);g.bindBuffer(g.ARRAY_BUFFER,buf);
     const pos=g.getAttribLocation(program,'a_pos'),uv=g.getAttribLocation(program,'a_uv');
     g.enableVertexAttribArray(pos);g.enableVertexAttribArray(uv);
     g.vertexAttribPointer(pos,3,g.FLOAT,false,20,0);g.vertexAttribPointer(uv,2,g.FLOAT,false,20,12);
     g.uniform1f(g.getUniformLocation(program,'u_yaw'),yaw);
     g.uniform1f(g.getUniformLocation(program,'u_pitch'),pitch);
     g.uniform1f(g.getUniformLocation(program,'u_zoom'),zoom);
     g.uniform1f(g.getUniformLocation(program,'u_aspect'),aspect);
     g.uniform1i(g.getUniformLocation(program,'u_photo'),0);
     g.disable(g.CULL_FACE);g.enable(g.DEPTH_TEST);
     g.bindTexture(g.TEXTURE_2D,tex);
     originalDraw(g.TRIANGLES,0,count);
     paintCount++;lastYaw=yaw;
   }catch(e){lastError=String(e.message||e);say(tr('Kuvan 3D-piirto epäonnistui: ','3D image rendering failed: ')+lastError);}
   finally{
     g.useProgram(lastProg);g.bindBuffer(g.ARRAY_BUFFER,lastBuffer);g.bindTexture(g.TEXTURE_2D,lastTex);g.activeTexture(lastActive);
     if(!depthWas)g.disable(g.DEPTH_TEST);if(!blendWas)g.disable(g.BLEND);
     // Restore main renderer's vertex attributes; its layout is 3 position + 4 color floats.
     if(lastProg&&lastBuffer){
       const op=g.getAttribLocation(lastProg,'a_pos'),oc=g.getAttribLocation(lastProg,'a_col');
       if(op>=0){g.enableVertexAttribArray(op);g.vertexAttribPointer(op,3,g.FLOAT,false,28,0);}
       if(oc>=0){g.enableVertexAttribArray(oc);g.vertexAttribPointer(oc,4,g.FLOAT,false,28,12);}
     }
   }
 }
 function attach(){
   if(hooked)return;
   const canvas=document.getElementById('astral-3d-canvas');if(!canvas)return;
   let g=null;try{g=canvas.getContext('webgl')}catch(_){}
   if(!g)return;
   gl=g;const original=g.drawArrays.bind(g);
   g.drawArrays=function(mode,first,n){
     const result=original(mode,first,n);
     if(textureImage&&mode===g.TRIANGLES&&n>0&&window.AstralBoard3D?.getStatus?.().active){
       try{paint(g,g.getParameter(g.CURRENT_PROGRAM),original)}catch(e){lastError=String(e)}
     }
     return result;
   };
   hooked=true;
 }
 function showStored(){
   const parts=validParts();let src=null;
   try{src=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){}
   if(!src||!src.data||!parts?.hasFur){textureImage=null;if(deleteButton)deleteButton.hidden=!src;return;}
   const img=new Image();
   img.onload=()=>{textureImage=img;sourceKey='';attach();window.dispatchEvent(new Event('resize'))};
   img.onerror=()=>say(tr('Kuva ei avaudu.','Image could not be loaded.'));
   img.src=src.data;
   if(deleteButton)deleteButton.hidden=false;
 }
 async function importFile(file){
   if(!file)return;
   const p=validParts();if(!p){say(tr('Avaa ensin Mallit → 3D-kissa.','First open Models → 3D cat.'));return;}
   if(!file.type.startsWith('image/')){say(tr('Valitse kuvatiedosto.','Choose an image file.'));return;}
   if(file.size>18*1024*1024){say(tr('Kuvatiedosto on liian suuri.','Image file is too large.'));return;}
   let bitmap=null;
   try{
     bitmap=await createImageBitmap(file);
     const s=Math.min(1,768/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
     canvas.width=Math.max(1,Math.round(bitmap.width*s));canvas.height=Math.max(1,Math.round(bitmap.height*s));
     canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
     bitmap.close();bitmap=null;
     const data=canvas.toDataURL('image/jpeg',.78);
     if(data.length>950000)throw Error('image exceeded storage cap');
     localStorage.setItem(KEY,JSON.stringify({version:1,data,targetGroup:0,width:canvas.width,height:canvas.height}));
     say(tr('Kuva kiinnitetty kissan 3D-turkkiin.','Image attached to the cat 3D fur.'));
     if(!p.hasFur){
       const light=[...document.querySelectorAll('#k04l-fur-controls button')].find(b=>/Kevyt turkki|Light fur/.test(b.textContent));
       if(light){say(tr('Lisätään ensin turkkiryhmä…','Adding fur groups first…'));light.click();return;}
       say(tr('Lisää ensin Kevyt turkki.','Add Light fur first.'));return;
     }
     showStored();
   }catch(e){say(tr('Kuvan tuonti epäonnistui: ','Image import failed: ')+(e.message||e))}
   finally{if(bitmap)bitmap.close();inputGallery.value='';inputCamera.value='';}
 }
 function button(t,action){
   const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',action);return b;
 }
 function install(){
   if(document.getElementById('k04m-image-import'))return true;
   const area=document.getElementById('k04l-fur-controls');if(!area)return false;
   const wrap=document.createElement('div');wrap.id='k04m-image-import';
   wrap.style.cssText='border-top:1px solid #627188;margin-top:9px;padding-top:7px';
   const row=document.createElement('div');
   const menu=document.createElement('div');menu.hidden=true;menu.id='k04m-picker-menu';
   const toggle=button(tr('Tuo kuva','Import image'),()=>{menu.hidden=!menu.hidden;});
   const camera=button(tr('Kamera','Camera'),()=>{menu.hidden=true;inputCamera.click()});
   const gallery=button(tr('Galleria','Gallery'),()=>{menu.hidden=true;inputGallery.click()});
   deleteButton=button(tr('Poista kuva','Remove image'),()=>{
     localStorage.removeItem(KEY);textureImage=null;sourceKey='';deleteButton.hidden=true;
     say(tr('Kuva poistettu. Turkki ja kissa säilyvät.','Image removed. Fur and cat preserved.'));
     window.dispatchEvent(new Event('resize'));
   });
   row.append(toggle,deleteButton);menu.append(camera,gallery);wrap.append(row,menu);
   note=document.createElement('div');note.setAttribute('role','status');
   note.style.cssText='font-size:12px;margin:5px 0';
   wrap.append(note,inputGallery,inputCamera);area.append(wrap);
   inputGallery.addEventListener('change',()=>importFile(inputGallery.files?.[0]));
   inputCamera.addEventListener('change',()=>importFile(inputCamera.files?.[0]));
   showStored();attach();return true;
 }
 function boot(){
   if(install())return;
   const obs=new MutationObserver(()=>{if(install())obs.disconnect()});
   obs.observe(document.body,{childList:true,subtree:true});
 }
 window.AstralK04M=Object.freeze({version:'K04M',status:()=>({ui:!!document.getElementById('k04m-image-import'),hasImage:!!localStorage.getItem(KEY),rendererHooked:hooked,paintCount,lastYaw,lastError,part:0}),refresh:showStored});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
