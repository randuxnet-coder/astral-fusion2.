// Taikuri 3.0 — avoin roadster ja kevyt ajodynamiikka.
export const ROADSTER_START = Object.freeze({ x: 6, z: 28, yaw: 0 });
export const ROADSTER_SEATS = Object.freeze({
  driver: Object.freeze({ x: -0.36, y: 0.06, z: -0.10 }),
  passenger: Object.freeze({ x: 0.36, y: 0.06, z: -0.10 }),
  steeringWheel: Object.freeze({ x: -0.36, y: 1.16, z: 0.53 }),
});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function stepRoadsterState(state, axes, dt, blocked=()=>false) {
  const d=clamp(Number(dt)||0,0,0.1);
  const x=clamp(Number(axes?.x)||0,-1,1);
  const y=clamp(Number(axes?.y)||0,-1,1);
  let speed=Number(state.speed)||0;
  if(axes?.brake) speed += -Math.sign(speed)*Math.min(Math.abs(speed),8.5*d);
  else if(Math.abs(y)>0.04) {
    const target=y>0?y*11:y*3.8;
    const rate=Math.abs(target)>Math.abs(speed)?4.8:8.5;
    speed += clamp(target-speed,-rate*d,rate*d);
  } else speed += -Math.sign(speed)*Math.min(Math.abs(speed),1.9*d);
  // Tiukempi, silti nopeuden mukaan kasvava kääntö: noin 7 m säde huippunopeudella.
  const steerFactor=0.16+1.4*Math.min(1,Math.abs(speed)/11);
  const yaw=state.yaw+x*steerFactor*Math.sign(speed||1)*d;
  const nx=state.x+Math.sin(yaw)*speed*d;
  const nz=state.z+Math.cos(yaw)*speed*d;
  const hit=blocked(nx,nz);
  if(hit) speed=0;
  return {x:hit?state.x:nx,z:hit?state.z:nz,yaw,y:Number(state.y)||0,speed};
}
export function roadsterCanEnter(state, character, radius=3) {
  return character?.mode==="walk" && Math.hypot(character.x-state.x,character.z-state.z)<=radius && Math.abs(state.speed)<0.12;
}
export function createTaikuriRoadster(B, scene, start=ROADSTER_START) {
  const root=new B.TransformNode("taikuri30-open-roadster",scene);
  const mat=(name,color,metal=0.25,rough=0.32)=>{
    const m=new B.StandardMaterial(name,scene);m.diffuseColor=B.Color3.FromHexString(color);
    m.specularColor=new B.Color3(0.65,0.65,0.65);m.specularPower=64;
    m.metallic=metal;m.roughness=rough;return m;
  };
  const paint=mat("roadster-deep-teal","#176c70",0.78,0.24);
  const trim=mat("roadster-dark-trim","#17232a",0.55,0.34);
  const glass=mat("roadster-glass","#8ccbd3",0.35,0.12);glass.alpha=0.48;glass.backFaceCulling=false;
  const leather=mat("roadster-seat-leather","#292b31",0.08,0.78);
  const alloy=mat("roadster-alloy","#b8c5c9",0.9,0.2);
  const rubber=mat("roadster-rubber","#101316",0.02,0.92);
  const led=mat("roadster-led","#e7fbff",0.25,0.18);led.emissiveColor=new B.Color3(0.65,0.9,1);
  const red=mat("roadster-tail-led","#c92e39",0.2,0.2);red.emissiveColor=new B.Color3(0.8,0.04,0.06);
  const add=(mesh,material,pos,scale,rot)=>{
    mesh.parent=root;mesh.material=material;mesh.position.set(...pos);mesh.scaling.set(...scale);
    if(rot)mesh.rotation.set(...rot);mesh.isPickable=false;return mesh;
  };
  const sphere=(name,pos,scale,material=paint)=>{
    return add(B.MeshBuilder.CreateSphere(name,{segments:24,diameter:1},scene),material,pos,scale);
  };
  const box=(name,pos,scale,material=paint,rot)=>{
    return add(B.MeshBuilder.CreateBox(name,{size:1},scene),material,pos,scale,rot);
  };
  // Aerodynaaminen, moniosainen korikuori — ei laatikkomainen runko.
  sphere("roadster-sculpted-lower-body",[0,0.57,0],[1.02,0.34,2.12]);
  sphere("roadster-front-hood",[0,0.72,1.15],[0.94,0.22,0.92]);
  sphere("roadster-rear-deck",[0,0.72,-1.43],[0.94,0.22,0.62]);
  sphere("roadster-left-door",[-0.91,0.62,-0.05],[0.16,0.27,0.94]);
  sphere("roadster-right-door",[0.91,0.62,-0.05],[0.16,0.27,0.94]);
  box("roadster-undertray",[0,0.43,0],[1.52,0.16,3.55],trim);
  // Avoin kaksipaikkainen ohjaamo, istuimet ja matala kojelauta.
  box("roadster-dashboard",[0,0.91,0.72],[1.55,0.22,0.28],trim);
  // Oikea ohjauspyörä, napa, kolme puolaa ja ohjauspylväs.
  box("roadster-steering-column",[-0.36,1.04,0.34],[0.085,0.10,0.38],trim,[0.18,0,0]);
  const steeringWheel = B.MeshBuilder.CreateTorus("roadster-steering-wheel", {
    diameter: 0.50, thickness: 0.045, tessellation: 32,
  }, scene);
  add(steeringWheel, alloy, [-0.36,1.16,0.53], [1,1,1], [-Math.PI / 2,0,0]);
  sphere("roadster-steering-hub",[-0.36,1.16,0.53],[0.12,0.12,0.075],trim);
  for (const [i,angle] of [-Math.PI/2, Math.PI/6, 5*Math.PI/6].entries()) {
    const spoke = B.MeshBuilder.CreateBox("roadster-steering-spoke-" + i,{size:1},scene);
    add(spoke,trim,[-0.36,1.16,0.53],[0.035,0.22,0.035],[0,0,angle]);
  }
  for(const x of [-0.36,0.36]){
    const seat=sphere("roadster-seat-base",[x,0.78,-0.18],[0.34,0.16,0.46],leather);
    sphere("roadster-seat-back",[x,1.02,-0.48],[0.34,0.48,0.16],leather);
    sphere("roadster-headrest",[x,1.35,-0.52],[0.22,0.15,0.13],trim);
  }
  // Matala, kallistettu tuulilasi — matkustamo jää avoimeksi.
  const wind=B.MeshBuilder.CreatePlane("roadster-windscreen",{width:1.55,height:0.72},scene);
  add(wind,glass,[0,1.13,0.72],[1,1,1],[0.28,0,0]);
  box("roadster-windscreen-frame",[0,1.47,0.7],[1.62,0.055,0.08],trim,[0.28,0,0]);
  // Lokasuojien pehmeät muodot, puskurit ja valot.
  for(const z of [-1.28,1.28])for(const x of [-0.88,0.88])
    sphere("roadster-wheel-arch",[x,0.49,z],[0.22,0.43,0.57],paint);
  box("roadster-front-bumper",[0,0.48,2.02],[1.62,0.2,0.18],trim);
  box("roadster-rear-bumper",[0,0.48,-2.02],[1.62,0.2,0.18],trim);
  for(const x of [-0.62,0.62]){
    sphere("roadster-headlamp",[x,0.76,1.86],[0.27,0.12,0.12],led);
    sphere("roadster-tail-lamp",[x,0.78,-1.9],[0.3,0.1,0.1],red);
    sphere("roadster-mirror",[x*1.52,1.03,0.55],[0.16,0.1,0.22],trim);
  }
  const wheels=[];
  for(const z of [-1.28,1.28])for(const x of [-0.91,0.91]){
    const wheel=B.MeshBuilder.CreateCylinder("roadster-wheel",{height:0.22,diameter:0.72,tessellation:28},scene);
    add(wheel,rubber,[x,0.39,z],[1,1,1],[0,0,Math.PI/2]);
    const rim=B.MeshBuilder.CreateCylinder("roadster-alloy-rim",{height:0.235,diameter:0.39,tessellation:24},scene);
    add(rim,alloy,[x*1.01,0.39,z],[1,1,1],[0,0,Math.PI/2]);
    wheels.push({wheel,rim,front:z>0});
  }
  const state={x:start.x,z:start.z,yaw:start.yaw,speed:0};
  function worldPoint(local){
    const c=Math.cos(state.yaw),s=Math.sin(state.yaw);
    return {x:state.x+local.x*c+local.z*s,y:(Number(state.y)||0)+local.y,z:state.z-local.x*s+local.z*c};
  }
  function setPose(next,dt=1/60,steer=0){
    Object.assign(state,next);root.position.set(state.x,Number(state.y)||0,state.z);root.rotation.y=state.yaw;
    for(const w of wheels){w.wheel.rotation.x+=state.speed*dt/0.36;w.rim.rotation.x=w.wheel.rotation.x;if(w.front)w.wheel.rotation.y=steer*0.32;}
    steeringWheel.rotation.z = steer * 0.55;
  }
  setPose(state);
  return {
    root,state,
    setPose,
    seatPosition:()=>worldPoint(ROADSTER_SEATS.driver),
    driverSeatPosition:()=>worldPoint(ROADSTER_SEATS.driver),
    passengerSeatPosition:()=>worldPoint(ROADSTER_SEATS.passenger),
    steeringWheelPosition:()=>worldPoint(ROADSTER_SEATS.steeringWheel),
    exitPosition:()=>worldPoint({x:-1.55,y:0.06,z:-0.05}),
    dispose:()=>root.dispose(false,true),
  };
}
