(()=>{"use strict";const H=document.documentElement.lang==="en",fe=(t,a)=>H?a:t,U={"black-hole":"./astral-musta-aukko-kohdistus-esikatselu.webp","rabbit-closed":"/pupu/pupu_kiinni.webp","rabbit-open":"/pupu/pupu_auki.webp"},n={version:"K04d",ready:!1,sharedDepth:!1,draws:0,textureDraws:0,visible:0,lastError:"",texturesReady:0,shaderReady:!1,retained2D:!1,depthBits:0};let e=null,w=null,D=null,c=null,A=-1,g=-1,E=null,I=null,F=null,h=null,b=!1;const P=new Map,_=new Map;let B="",me="",N=0,y=null;const K=t=>Array.isArray(t)&&t.length===3&&t.every(Number.isFinite);function T(t){n.lastError=String(t?.message||t).slice(0,150)}const M=(t,a)=>{const r=e.createShader(t);if(e.shaderSource(r,a),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(r)||"Shader creation failed");return r};function Y(){const t=M(e.VERTEX_SHADER,"attribute vec3 a_pos;attribute vec2 a_uv;uniform float u_yaw;uniform float u_pitch;uniform float u_zoom;uniform float u_aspect;varying vec2 v_uv;void main(){vec3 p=a_pos;float cy=cos(u_yaw),sy=sin(u_yaw);p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);float cx=cos(u_pitch),sx=sin(u_pitch);p=vec3(p.x,cx*p.y-sx*p.z,sx*p.y+cx*p.z);float f=3.2/(3.6-p.z)*u_zoom;gl_Position=vec4(p.x*f/u_aspect,p.y*f,p.z*.12,1.0);v_uv=a_uv;}"),a=M(e.FRAGMENT_SHADER,"precision mediump float;varying vec2 v_uv;uniform sampler2D u_tex;uniform float u_opacity;void main(){vec4 pixel=texture2D(u_tex,v_uv);if(pixel.a<0.025)discard;gl_FragColor=vec4(pixel.rgb,pixel.a*u_opacity);}"),r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r)||"Texture shader link failed");return e.deleteShader(t),e.deleteShader(a),r}function W(t){const a=U[t];if(!a)return null;let r=P.get(t);if(r||(r={image:new Image,texture:null,loaded:!1,failed:!1},P.set(t,r),r.image.decoding="async",r.image.onload=()=>{r.loaded=!0,n.texturesReady++,R()},r.image.onerror=()=>{r.failed=!0,T("Texture failed: "+t)},r.image.src=new URL(a,document.baseURI).href),!r.loaded||r.failed)return null;if(!r.texture){const o=e.getParameter(e.UNPACK_FLIP_Y_WEBGL),i=e.createTexture();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,i),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,1),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r.image),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o),r.texture=i}return r.texture}const drawingTextures = new Map();
function surfaceTexture(surface) {
  const api = window.AstralSurfaceFitK04e;
  if (!api?.attached(surface.id)) return W(surface.referenceId);
  const canvas = api.texture(surface.id);
  if (!canvas) return null;
  let entry = drawingTextures.get(surface.id);
  if (entry?.canvas === canvas) return entry.texture;
  const texture = entry?.texture || e.createTexture();
  const flip = e.getParameter(e.UNPACK_FLIP_Y_WEBGL);
  e.bindTexture(e.TEXTURE_2D, texture);
  e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, 1);
  e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE);
  e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);
  e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR);
  e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR);
  e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,canvas);
  e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,flip);
  drawingTextures.set(surface.id,{canvas,texture});
  return texture;
}
function j(t){if(!t||!Array.isArray(t.corners)||t.corners.length!==4||!t.corners.every(K)||!Array.isArray(t.uv)||t.uv.length!==4)return null;const a=t.corners.flat().join(",")+"|"+t.uv.flat().join(","),r=_.get(t.id);if(r?.key===a)return r.buffer;const o=[];for(const u of[0,1,2,0,2,3]){const p=t.corners[u],d=t.uv[u];if(!Array.isArray(d)||d.length!==2||!d.every(Number.isFinite))return null;o.push(p[0],p[1],p[2],d[0],1-d[1])}const i=r?.buffer||e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array(o),e.STATIC_DRAW),_.set(t.id,{buffer:i,key:a}),i}function V(t){for(const[a,r]of _)t.has(a)||(e.deleteBuffer(r.buffer),_.delete(a))}function q(t){if(b||!n.ready||!t||t!==e||!c)return;const a=document.getElementById("stage");if(!window.AstralSurfaceTextureK04c?.status?.().enabled||a?.dataset.view!=="3d"||document.body.id!=="astral-3d-active"){n.visible=0;return}const i=(window.AstralSurfaceK04?.all?.()||[]).filter(s=>(U[s.referenceId]||window.AstralSurfaceFitK04e?.attached(s.id))&&(!y||y.has(s.objectId)));for(const [id, entry] of drawingTextures) if (!window.AstralSurfaceFitK04e?.texture(id)) {
  e.deleteTexture(entry.texture); drawingTextures.delete(id);
}if(!i.length){n.visible=0;return}const u=e.getParameter(e.CURRENT_PROGRAM),p=e.getParameter(e.ARRAY_BUFFER_BINDING),d=e.getParameter(e.ACTIVE_TEXTURE),J=e.getParameter(e.TEXTURE_BINDING_2D),$=e.isEnabled(e.DEPTH_TEST),ee=e.getParameter(e.DEPTH_WRITEMASK),te=e.getParameter(e.DEPTH_FUNC),re=e.isEnabled(e.BLEND);b=!0;let S=0;try{const s=l=>e.getUniform(u,e.getUniformLocation(u,l)),f=s("u_yaw"),x=s("u_pitch"),z=s("u_zoom"),G=s("u_aspect");if(![f,x,z,G].every(Number.isFinite))return;e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.depthMask(!0),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.useProgram(c),e.uniform1f(E.yaw,f),e.uniform1f(E.pitch,x),e.uniform1f(E.zoom,z),e.uniform1f(E.aspect,G),e.uniform1f(F,window.AstralSurfaceTextureK04c?.status?.().opacity??.74),e.uniform1i(I,0),e.activeTexture(e.TEXTURE0);const ae=new Set(i.map(l=>l.id));V(ae);const ne=Math.cos(f),oe=Math.sin(f),ie=Math.cos(x),se=Math.sin(x),X=l=>{const m=l.corners.reduce((ce,ue)=>ce.map((le,de)=>le+ue[de]*.25),[0,0,0]),v=-oe*m[0]+ne*m[2];return se*m[1]+ie*v};i.sort((l,m)=>X(m)-X(l));for(const l of i){const m=surfaceTexture(l);if(!m)continue;const v=j(l);v&&(e.bindBuffer(e.ARRAY_BUFFER,v),e.enableVertexAttribArray(A),e.enableVertexAttribArray(g),e.vertexAttribPointer(A,3,e.FLOAT,!1,20,0),e.vertexAttribPointer(g,2,e.FLOAT,!1,20,12),e.bindTexture(e.TEXTURE_2D,m),h.call(e,e.TRIANGLES,0,6),S++)}n.textureDraws+=S,n.visible=S,N=performance.now();const O=e.getError();O!==e.NO_ERROR&&T("WebGL error "+O)}catch(s){T(s)}finally{e.useProgram(u),e.bindBuffer(e.ARRAY_BUFFER,p);const s=e.getAttribLocation(u,"a_pos"),f=e.getAttribLocation(u,"a_col");s>=0&&(e.enableVertexAttribArray(s),e.vertexAttribPointer(s,3,e.FLOAT,!1,28,0)),f>=0&&(e.enableVertexAttribArray(f),e.vertexAttribPointer(f,4,e.FLOAT,!1,28,12)),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,J),e.activeTexture(d),$?e.enable(e.DEPTH_TEST):e.disable(e.DEPTH_TEST),re?e.enable(e.BLEND):e.disable(e.BLEND),e.depthFunc(te),e.depthMask(ee),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),b=!1}}function Q(){const t=document.getElementById("astral-3d-canvas");if(!t)return!1;const a=t.getContext("webgl");if(!a)return!1;if(n.ready&&t===w)return!0;if(n.ready&&t!==w)return n.ready=!1,!1;if(e=a,w=t,n.depthBits=e.getParameter(e.DEPTH_BITS),n.depthBits<16)return T("No adequate WebGL depth buffer"),!1;const r=e.getParameter(e.CURRENT_PROGRAM);if(!r)return!1;try{if(c=Y(),A=e.getAttribLocation(c,"a_pos"),g=e.getAttribLocation(c,"a_uv"),A<0||g<0)throw Error("Texture position/UV attributes missing");return E={yaw:e.getUniformLocation(c,"u_yaw"),pitch:e.getUniformLocation(c,"u_pitch"),zoom:e.getUniformLocation(c,"u_zoom"),aspect:e.getUniformLocation(c,"u_aspect")},I=e.getUniformLocation(c,"u_tex"),F=e.getUniformLocation(c,"u_opacity"),D=r,h=e.drawArrays,e.drawArrays=function(o,i,u){const p=!b&&o===e.TRIANGLES&&e.getParameter(e.CURRENT_PROGRAM)===D,d=h.call(e,o,i,u);return p&&(n.draws++,q(e)),d},e.drawArrays!==h&&(n.ready=!0,n.sharedDepth=!0,n.shaderReady=!0,document.getElementById("stage")?.classList.add("astral-k04d-depth-active")),n.ready}catch(o){return T(o),!1}}let L=!1;function R(){L||(L=!0,requestAnimationFrame(()=>{L=!1,window.dispatchEvent(new Event("resize"))}))}function Z(){let t=[];try{t=window.AstralChalkboardXYZ3D?.objects?.()||[]}catch{}y=new Set(t.map(o=>o.objectId));const a=window.AstralSurfaceK04?.all?.()||[],r=window.AstralSurfaceTextureK04c?.status?.()||{};return[r.enabled,r.opacity,...Array.from(y).sort(),...a.flatMap(o=>[o.id,o.referenceId,...(o.corners||[]).flat()])].join("|")}function k(){if(!Q())return;const t=Z();t!==B&&(B=t,R()),!window.AstralSurfaceTextureK04c?.status?.()?.enabled&&n.visible&&(n.visible=0,R())}function C(){const t=document.createElement("style");t.id="astral-k04d-hide-old",t.textContent="#stage.astral-k04d-depth-active #astral-k04c-texture{display:none!important}",document.head.append(t),k(),setInterval(k,300),document.getElementById("astral-3d-canvas")?.addEventListener("webglcontextlost",()=>{n.ready=!1,n.sharedDepth=!1,document.getElementById("stage")?.classList.remove("astral-k04d-depth-active")},{passive:!0})}window.AstralSurfaceDepthK04d=Object.freeze({status:()=>({...n,cachedMeshes:_.size,cachedTextures:P.size,lastDrawAgeMs:Math.round(performance.now()-N)}),redraw:R}),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",C,{once:!0}):C()})();

/* Draw the editable object's planar projection into the existing surface UVs. */
(() => {
  'use strict';
  const key = 'astral.liitutaulu.surfaceDrawings.v1';
  const tr = (fi, en) => document.documentElement.lang === 'en' ? en : fi;
  let bindings;
  try { bindings = new Map(JSON.parse(localStorage.getItem(key) || '[]')); }
  catch { bindings = new Map(); }
  const textures = new Map();
  let controls;

  function options(select, items) {
    const signature = JSON.stringify(items);
    if (select.dataset.options === signature) return;
    const previous = select.value;
    select.replaceChildren(...items.map(([id, label]) => new Option(label, id)));
    if (items.some(([id]) => id === previous)) select.value = previous;
    select.dataset.options = signature;
  }

  function paint(lines, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(8, Math.round(512 * width / Math.max(width, height)));
    canvas.height = Math.max(8, Math.round(512 * height / Math.max(width, height)));
    const ctx = canvas.getContext('2d');
    const xs = lines.flatMap(s => [s[0], s[2]]);
    const ys = lines.flatMap(s => [s[1], s[3]]);
    const left = Math.min(...xs), top = Math.min(...ys);
    const dx = Math.max(...xs) - left, dy = Math.max(...ys) - top;
    const pen = Math.max(...lines.map(s => s[4]));
    const scale = .92 * Math.min(canvas.width / (dx + pen), canvas.height / (dy + pen));
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-left - dx / 2, -top - dy / 2);
    ctx.strokeStyle = ctx.fillStyle = '#f5f5f5';
    ctx.lineCap = 'round';
    for (const [x, y, endX, endY, thickness] of lines) {
      ctx.beginPath();
      if (x === endX && y === endY) {
        ctx.arc(x, y, thickness / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineWidth = thickness;
        ctx.moveTo(x, y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
    }
    return canvas;
  }

  function mount(panel) {
    const field = document.createElement('fieldset');
    field.id = 'astral-k04e';
    const legend = document.createElement('legend');
    legend.textContent = tr('Sovita pintaan', 'Fit to surface');
    field.append(legend);
    const select = label => {
      const wrapper = document.createElement('label'), input = document.createElement('select');
      wrapper.style.display = 'block';
      input.style.cssText = 'display:block;width:100%;min-height:40px';
      wrapper.append(label, input); field.append(wrapper); return input;
    };
    const source = select(tr('Piirrosobjekti', 'Drawing object'));
    const target = select(tr('XYZ-liitospinta', 'XYZ surface'));
    const button = label => {
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = label; field.append(b); return b;
    };
    const fit = button(legend.textContent), remove = button(tr('Irrota piirros', 'Detach drawing'));
    const status = document.createElement('output');
    status.style.display = 'block'; field.append(status);
    panel.append(field);
    function save(detach) {
      const next = new Map(bindings);
      if (detach) next.delete(target.value);
      else next.set(target.value, source.value);
      try { localStorage.setItem(key, JSON.stringify([...next])); }
      catch { status.textContent = tr('Tallennustila ei riitä.', 'Storage is full.'); return; }
      bindings = next; update();
    }
    fit.onclick = () => save(false); remove.onclick = () => save(true);
    target.onchange = update;
    return {field, source, target, fit, remove, status};
  }

  function update() {
    const panel = document.getElementById('astral-k04a');
    if (panel && !controls?.field.isConnected) controls = mount(panel);
    const surfaces = window.AstralSurfaceK04?.all() || [];
    const records = window.AstralChalkboardXYZ2D?.objects() || [];
    if (controls) {
      const {source,target,fit,remove,status} = controls;
      options(source, records.map((r,i) => [r.id, tr('Piirros ', 'Drawing ') + (i+1)]));
      options(target, surfaces.map((s,i) => [s.id, tr('Pinta ', 'Surface ') + (i+1)]));
      fit.disabled = !target.value || !source.value;
      remove.disabled = !bindings.has(target.value);
      const attached = records.findIndex(r => r.id === bindings.get(target.value));
      status.textContent = remove.disabled ? '' : attached < 0 ? tr('Lähde puuttuu', 'Missing source') :
        tr('Liitetty piirros ', 'Attached drawing ') + (attached+1);
    }
    if (!bindings.size && !textures.size) return;
    const draft = window.AstralChalkboard02BO?.getDraft() || [];
    const groups = window.AstralChalkboardB9?.exportGraph().groups || [];
    const live = new Set();
    let changed = false;
    for (const surface of surfaces) {
      const r = records.find(rec => rec.id === bindings.get(surface.id));
      if (!r) continue;
      const lines = r.id.startsWith('2d:shape:') ? draft.slice(r.start, r.start+r.count) :
        draft.filter((_, i) => groups[i] === r.group && !records.some(sh =>
          sh.id.startsWith('2d:shape:') && i >= sh.start && i < sh.start+sh.count));
      if (!lines.length || !lines.every(window.AstralXYZBridgeB13C8.validSegment)) continue;
      const {width,height} = surface.size;
      if (!(width > 0 && height > 0)) continue;
      live.add(surface.id);
      const signature = JSON.stringify([r.id,lines,width,height]);
      if (textures.get(surface.id)?.signature === signature) continue;
      textures.set(surface.id, {signature, canvas:paint(lines,width,height)});
      changed = true;
    }
    for (const id of textures.keys()) if (!live.has(id)) { textures.delete(id); changed = true; }
    if (changed) window.AstralSurfaceDepthK04d?.redraw();
  }
  window.AstralSurfaceFitK04e = Object.freeze({
    texture: id => textures.get(id)?.canvas,
    attached: id => bindings.has(id)
  });
  setInterval(update, 400);
  update();
})();
