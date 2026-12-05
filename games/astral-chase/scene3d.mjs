import {buildGameRabbitRig,readEditedRabbitParts} from "./rabbit-character.mjs";
import {composeRabbitTransform} from "./rabbit-rig.mjs";
import {buildFoxRig} from "./fox-rig.mjs";
import {buildSnakeRig,getSnakeTunnelProgress,getSnakeGardenEmergence} from "./snake-rig.mjs";
// Astral Chase 3D renderer — dependency-free WebGL prototype.
const VERT = `attribute vec3 aPosition;
attribute vec2 aUv;
uniform mat4 uVP;
uniform mat4 uModel;
varying vec2 vUv;
void main(){ vUv=aUv; gl_Position = uVP * uModel * vec4(aPosition,1.0); }`;
const FRAG = `precision mediump float;
uniform vec4 uColor;
uniform sampler2D uTexture;
uniform float uUseTexture;
varying vec2 vUv;
void main(){ vec4 texel=texture2D(uTexture,vUv); gl_FragColor=uColor*mix(vec4(1.0),texel,uUseTexture); }`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
function perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far),o=new Float32Array(16);o[0]=f/aspect;o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf;return o}
function lookAt(eye,target,up){const z=norm(sub(eye,target)),x=norm(cross(up,z)),y=cross(z,x),o=new Float32Array(16);o[0]=x[0];o[1]=y[0];o[2]=z[0];o[4]=x[1];o[5]=y[1];o[6]=z[1];o[8]=x[2];o[9]=y[2];o[10]=z[2];o[12]=-dot(x,eye);o[13]=-dot(y,eye);o[14]=-dot(z,eye);o[15]=1;return o}
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
export function buildCubeVertices(){
  const faces=[
    [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
    [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
    [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
    [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],
    [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],
    [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]
  ];
  const p=[];for(const [a,b,c,d] of faces)p.push(...a,...b,...c,...a,...c,...d);
  return new Float32Array(p);
}
export function buildSphereVertices(rows=12,cols=16){const p=[];for(let y=0;y<rows;y++){const v0=y/rows*Math.PI,v1=(y+1)/rows*Math.PI;for(let x=0;x<cols;x++){const u0=x/cols*Math.PI*2,u1=(x+1)/cols*Math.PI*2;const at=(v,u)=>[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];const a=at(v0,u0),b=at(v1,u0),c=at(v1,u1),d=at(v0,u1);p.push(...a,...b,...c,...a,...c,...d)}}return new Float32Array(p)}
export function buildSphereUVs(rows=12,cols=16){const p=[];for(let y=0;y<rows;y++){const v0=y/rows,v1=(y+1)/rows;for(let x=0;x<cols;x++){const u0=x/cols,u1=(x+1)/cols;const a=[u0,1-v0],b=[u0,1-v1],c=[u1,1-v1],d=[u1,1-v0];p.push(...a,...b,...c,...a,...c,...d)}}return new Float32Array(p)}
export function buildConeVertices(segments=16){const p=[];for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;p.push(0,.65,0,Math.cos(a)*.42,-.55,Math.sin(a)*.42,Math.cos(b)*.42,-.55,Math.sin(b)*.42,0,-.55,0,Math.cos(b)*.42,-.55,Math.sin(b)*.42,Math.cos(a)*.42,-.55,Math.sin(a)*.42)}return new Float32Array(p)}
export function buildCapsuleVertices(rows=12,cols=16){
 const p=[],uv=[];
 const rings=[[-1,0],[-.94,.34],[-.78,.68],[-.5,.82],[.5,.82],[.78,.68],[.94,.34],[1,0]];
 for(let y=0;y<rings.length-1;y++)for(let x=0;x<cols;x++){
  const u0=x/cols,u1=(x+1)/cols,a=u0*Math.PI*2,b=u1*Math.PI*2;
  const point=(ring,angle)=>[Math.cos(angle)*ring[1],ring[0],Math.sin(angle)*ring[1]];
  const v0=1-y/(rings.length-1),v1=1-(y+1)/(rings.length-1);
  const a0=point(rings[y],a),b0=point(rings[y+1],a),c0=point(rings[y+1],b),d0=point(rings[y],b);
  p.push(...a0,...b0,...c0,...a0,...c0,...d0);
  uv.push(u0,v0,u0,v1,u1,v1,u0,v0,u1,v1,u1,v0);
 }
 return{vertices:new Float32Array(p),uvs:new Float32Array(uv)};
}
export function createScene3D(canvas){
  const gl=canvas.getContext("webgl",{antialias:true,alpha:false});
  if(!gl)throw new Error("WebGL ei ole käytettävissä tässä selaimessa.");
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,"aPosition"),uvLoc=gl.getAttribLocation(program,"aUv"),vpLoc=gl.getUniformLocation(program,"uVP"),modelLoc=gl.getUniformLocation(program,"uModel"),colorLoc=gl.getUniformLocation(program,"uColor"),textureLoc=gl.getUniformLocation(program,"uTexture"),useTextureLoc=gl.getUniformLocation(program,"uUseTexture");
  const mesh=(data,uvs=null)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const ub=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,uvs||new Float32Array(data.length/3*2),gl.STATIC_DRAW);return{buffer:b,uvBuffer:ub,count:data.length/3}};
  const capsule=buildCapsuleVertices();
  const meshes={cube:mesh(buildCubeVertices()),sphere:mesh(buildSphereVertices(),buildSphereUVs()),cone:mesh(buildConeVertices()),capsule:mesh(capsule.vertices,capsule.uvs)};
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uvLoc);gl.enable(gl.DEPTH_TEST);gl.clearDepth(1);
  function createFurTexture(){
    const c=document.createElement("canvas");c.width=128;c.height=128;const ctx=c.getContext("2d");
    ctx.fillStyle="#fff8eb";ctx.fillRect(0,0,128,128);
    let seed=0x5a17c9;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<1150;i++){const x=random()*128,y=random()*128,r=.25+random()*1.25,v=Math.floor(218+random()*34);ctx.fillStyle="rgba("+v+","+Math.floor(v*.965)+","+Math.floor(v*.90)+","+(.12+random()*.22)+")";ctx.beginPath();ctx.ellipse(x,y,r*.45,r,random()*Math.PI,0,Math.PI*2);ctx.fill()}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
  }
  const furTexture=createFurTexture();
  let yaw=-.62,pitch=.62,distance=17;
  let foxCatchStart=null,foxCatchFramePending=false,foxEatStart=null,foxEatEventTick=null,foxEatPosition=null,foxEatFramePending=false;
  const colors={grass:[.27,.48,.25,1],soil:[.25,.21,.17,1],sky:[.34,.66,.82,1],wall:[.25,.36,.28,1],rock:[.34,.31,.27,1],cloud:[.82,.9,.91,1],rabbit:[.92,.86,.68,1],cream:[1,.94,.82,1],white:[1,1,1,1],pink:[.9,.48,.53,1],fox:[.83,.34,.12,1],black:[.07,.08,.09,1],dark:[.13,.1,.08,1],carrot:[1,.38,.07,1],leaf:[.2,.55,.18,1],snake:[.23,.7,.42,1],"snake-light":[.44,.72,.47,1],"snake-head":[.26,.56,.36,1],"snake-eye":[.06,.08,.08,1],"snake-white":[1,1,1,1],"snake-tongue":[.86,.28,.40,1],basket:[.55,.32,.13,1],portal:[.96,.72,.24,1]};
  const model=(x,y,z,sx,sy,sz)=>{const m=new Float32Array(16);m[0]=sx;m[5]=sy;m[10]=sz;m[12]=x;m[13]=y;m[14]=z;m[15]=1;return m};
  function bindAndDraw(kind,matrix,color,fur=false){const m=meshes[kind];gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.uvBuffer);gl.vertexAttribPointer(uvLoc,2,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(modelLoc,false,matrix);gl.uniform4fv(colorLoc,color);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,furTexture);gl.uniform1i(textureLoc,0);gl.uniform1f(useTextureLoc,fur?1:0);gl.drawArrays(gl.TRIANGLES,0,m.count)}
  function draw(kind,x,y,z,sx,sy,sz,color){bindAndDraw(kind,model(x,y,z,sx,sy,sz),color,false)}
  function drawMatrix(kind,matrix,color,fur=false){bindAndDraw(kind,matrix,color,fur)}
  const point=(p,l)=>[p[0]-(l.width-1)/2,p[1]-(l.height-1)/2];
  function render(state,levels){
    const l=levels[state.level];if(!l)return;
    if(state.status==="caught"){if(foxCatchStart===null)foxCatchStart=Date.now()}else foxCatchStart=null;
    const catchPhase=foxCatchStart===null?-1:clamp((Date.now()-foxCatchStart)/1250,0,1);
    const eatEvent=(state.events||[]).find(event=>event.type==="fox-ate-snake");
    if(eatEvent&&eatEvent.tick!==foxEatEventTick){foxEatEventTick=eatEvent.tick;foxEatStart=Date.now();foxEatPosition=eatEvent.pos||state.fox?.pos||null;}
    const eatPhase=foxEatStart===null?-1:clamp((Date.now()-foxEatStart)/1100,0,1);
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    gl.viewport(0,0,canvas.width,canvas.height);
    const clear=state.level==="surface"?[.52,.76,.83,1]:state.level==="sky"?[.29,.57,.79,1]:[.12,.13,.15,1];gl.clearColor(...clear);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cp=Math.cos(pitch),eye=[Math.sin(yaw)*distance*cp,Math.sin(pitch)*distance,Math.cos(yaw)*distance*cp],vp=multiply(perspective(Math.PI/4,canvas.width/canvas.height,.1,100),lookAt(eye,[0,0,0],[0,1,0]));gl.uniformMatrix4fv(vpLoc,false,vp);
    const floor=state.level==="surface"?colors.grass:state.level==="sky"?colors.cloud:colors.soil;
    draw("cube",0,-.28,0,l.width/2,.25,l.height/2,floor);
    for(let y=0;y<l.height;y++)for(let x=0;x<l.width;x++){const p=[x-(l.width-1)/2,-.015,y-(l.height-1)/2];draw("cube",p[0],p[1],p[2],.485,.025,.485,state.level==="sky"?[.77,.88,.92,1]:state.level==="surface"?[.32,.54,.29,1]:[.31,.27,.23,1])}
    for(const p of l.walls){const q=point(p,l);draw("cube",q[0],.55,q[1],.48,.78,.48,state.kind==="underground"?colors.rock:state.kind==="sky"?[.72,.83,.88,1]:colors.wall)}
    for(const e of l.exits){const q=point(e.at,l);draw("cube",q[0],.13,q[1],.34,.13,.34,colors.portal)}
    for(const p of state.collectibles[state.level]||[]){const q=point(p,l);draw("cone",q[0],.32,q[1],.24,.42,.24,colors.carrot);draw("sphere",q[0]-.12,.78,q[1],.12,.22,.12,colors.leaf);draw("sphere",q[0]+.12,.76,q[1],.12,.2,.12,colors.leaf)}
    for(const p of l.hazards){const q=point(p,l),rabbit=state.player.pos,fox=state.level==="surface"&&state.fox?state.fox.pos:null,rabbitDistance=Math.abs(rabbit[0]-p[0])+Math.abs(rabbit[1]-p[1]),foxDistance=fox?Math.abs(fox[0]-p[0])+Math.abs(fox[1]-p[1]):Infinity,target=foxDistance<rabbitDistance&&foxDistance<=3?fox:rabbit,near=Math.min(rabbitDistance,foxDistance)<=3,dx=target[0]-p[0],dz=target[1]-p[1],facingYaw=near?Math.atan2(-dx,-dz):0,snakeRig=buildSnakeRig({tick:state.tick,mode:near?"alert":"slither",facingYaw}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake)}}
    if(state.level==="surface"&&state.snake?.status==="active"){const q=point(state.snake.pos,l),emergence=getSnakeGardenEmergence(state.tick,state.snake.respawnedAt),snakeRig=buildSnakeRig({tick:state.tick,mode:emergence<1?"tunnel":"slither",emergence}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake)}}
    const tunnelProgress=getSnakeTunnelProgress(state.tick+(l.kind==="underground"?90:0));
    for(const exit of l.exits||[]){const destination=levels[exit.to];if(!destination||!((l.kind==="surface"&&destination.kind==="underground")||(l.kind==="underground"&&destination.kind==="surface")))continue;if(tunnelProgress<.06)continue;const q=point(exit.at,l),snakeRig=buildSnakeRig({tick:state.tick,mode:"tunnel",emergence:tunnelProgress}),snakeWorld=new Map();for(const bone of snakeRig){const local=composeRabbitTransform(bone.transform),parent=bone.parent?snakeWorld.get(bone.parent):model(q[0],.10,q[1],1,1,1),matrix=multiply(parent,local);snakeWorld.set(bone.name,matrix);if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.snake)}}
    if(l.den){const q=point(l.den,l);draw("cube",q[0],.18,q[1],.43,.2,.43,colors.basket);draw("cube",q[0],.42,q[1]-.38,.46,.07,.07,[.73,.52,.25,1])}
    if(state.level==="surface"&&state.fox){
      const foxPoint=point(state.fox.pos,l),rabbitPoint=point(state.player.pos,l);
      const snakeThreat=[...(l.hazards||[]),...(state.snake?.status==="active"?[state.snake.pos]:[])].map(p=>({p,d:Math.abs(p[0]-state.fox.pos[0])+Math.abs(p[1]-state.fox.pos[1])})).filter(x=>x.d<=3).sort((a,b)=>a.d-b.d)[0]||null;
      const focus=snakeThreat?point(snakeThreat.p,l):rabbitPoint;
      const dx=focus[0]-foxPoint[0],dz=focus[1]-foxPoint[1];
      const facingYaw=Math.atan2(-dx,-dz);
      const foxPose=state.status==="caught"||snakeThreat||eatPhase>=0?"idle":state.fox.mode==="chase"?"run":state.fox.mode==="investigate"?"walk":"walk";
      const foxRig=buildFoxRig({tick:state.tick,pose:foxPose,expression:eatPhase>=0?"happy":snakeThreat?"cautious":state.status==="caught"?"alert":state.fox.mode==="chase"?"alert":"neutral",soundDirection:snakeThreat?Math.sign(snakeThreat.p[0]-state.fox.pos[0]):0,facingYaw,catchPhase,eatPhase});
      const foxWorld=new Map();
      for(const bone of foxRig){
        const local=composeRabbitTransform(bone.transform);
        const parent=bone.parent?foxWorld.get(bone.parent):model(foxPoint[0],0,foxPoint[1],1,1,1);
        const matrix=multiply(parent,local);
        foxWorld.set(bone.name,matrix);
        if(bone.shape!=="none")drawMatrix(bone.shape,matrix,colors[bone.color]||colors.fox,bone.color==="fox"||bone.color==="cream");
      }
    }
    const q=point(state.player.pos,l),edited=readEditedRabbitParts();
    const editedByJoint=new Map(edited.filter(part=>part.jointName).map(part=>[part.jointName,part]));
    const rig=buildGameRabbitRig({...state,catchPhase},edited),world=new Map();
    const rgba=hex=>{const h=String(hex).replace("#","");if(!/^[0-9a-f]{6}$/i.test(h))return colors.rabbit;return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,1]};
    for(const bone of rig){
      const local=composeRabbitTransform(bone.transform);
      const parent=bone.parent?world.get(bone.parent):model(q[0],0,q[1],1,1,1);
      const matrix=multiply(parent,local);
      world.set(bone.name,matrix);
      if(bone.name==="root"){
        const shell=(position,rotation,dimensions,color,fur=true)=>drawMatrix("sphere",multiply(matrix,composeRabbitTransform({position,rotation,scale:dimensions})),color,fur);
        // A soft continuous body mantle bridges the pelvis, torso, chest and shoulder roots.
        shell([0,.405,-.17],[.04,0,0],[.345,.405,.535],colors.rabbit,true);
        shell([0,.285,.105],[.02,0,0],[.325,.285,.345],colors.rabbit,true);
        shell([0,.475,-.405],[.04,0,0],[.265,.275,.245],colors.cream,true);
        shell([0,.585,-.405],[.08,0,0],[.195,.215,.205],colors.rabbit,true);
        for(const side of [-1,1]){
          shell([side*.225,.43,-.255],[0,0,side*.08],[.155,.205,.205],colors.rabbit,true);
          shell([side*.185,.255,.19],[0,0,side*.05],[.19,.235,.205],colors.rabbit,true);
        }
      }
      if(bone.shape!=="none"){
        const part=editedByJoint.get(bone.name);
        const color=part?rgba(part.color):(colors[bone.color]||colors.rabbit);
        const fur=part?(part.material==="rabbit-fur"||part.material==="rabbit-cream"):bone.fur;
        drawMatrix(bone.shape,matrix,color,fur);
      }
    }
    if(state.status==="caught"&&foxCatchStart!==null&&catchPhase<1&&typeof requestAnimationFrame==="function"&&!foxCatchFramePending){
      foxCatchFramePending=true;
      requestAnimationFrame(()=>{foxCatchFramePending=false;render(state,levels)});
    }
  }
  canvas.addEventListener("wheel",e=>{e.preventDefault();distance=clamp(distance+Math.sign(e.deltaY),10,28)},{passive:false});
  let dragging=false,lastX=0,lastY=0;canvas.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener("pointermove",e=>{if(!dragging)return;yaw+=(e.clientX-lastX)*.008;pitch=clamp(pitch+(e.clientY-lastY)*.006,.18,1.18);lastX=e.clientX;lastY=e.clientY});canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
  return{render,resetCamera(){yaw=-.62;pitch=.62;distance=17},get webgl(){return true}};
}
