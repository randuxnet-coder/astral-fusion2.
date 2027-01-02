/* Astral Liitutaulu geometry source — 8x8 articulated multi-purpose vehicle test 01.
 * Procedural, editable XYZ components. This is a first visual/interaction prototype,
 * not engineering-validated vehicle geometry or load-rated machinery.
 */
export const VEHICLE_8X8_TEST01_SPEC = Object.freeze({
  schema: "astral.liitutaulu.vehicle-8x8.test01",
  modules: Object.freeze(["front-4x4-loader", "rear-4x4-scissor-excavator"]),
  wheels: 8,
  stabilizers: Object.freeze({ front: 4, rear: 4, total: 8 }),
  nominal: Object.freeze({ length: 10.8, width: 2.8, wheelDiameter: 1.16, platformFloorMax: 13.6 }),
});

export function createVehicle8x8Test01(B, scene, options = {}) {
  const includeWorksiteProps = options.includeWorksiteProps !== false;
  const V = B.Vector3;
  const mat = (name, hex, metal = 0.18) => {
    const m = new B.StandardMaterial(name, scene);
    const n = parseInt(hex.replace("#", ""), 16);
    m.diffuseColor = new B.Color3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    m.specularColor = new B.Color3(metal, metal, metal);
    m.specularPower = 48;
    return m;
  };
  const paint = mat("vehicle-olive", "#68745c", .32);
  const dark = mat("vehicle-frame", "#303a3d", .2);
  const rubber = mat("vehicle-rubber", "#171b1c", .08);
  const glass = mat("vehicle-glass", "#52747a", .65);
  const steel = mat("vehicle-steel", "#a4aaa5", .55);
  const yellow = mat("vehicle-safety", "#d9a83d", .25);
  const dirt = mat("vehicle-dirt", "#805b3b", .05);
  const rock = mat("vehicle-rock", "#777a75", .08);
  const wood = mat("vehicle-wood", "#9a7950", .1);

  const box = (name, parent, w, h, d, x, y, z, material) => {
    const m = B.MeshBuilder.CreateBox(name, { width:w, height:h, depth:d }, scene);
    m.parent = parent; m.position.set(x,y,z); m.material = material; return m;
  };
  const cyl = (name, parent, diameter, height, x, y, z, material) => {
    const m = B.MeshBuilder.CreateCylinder(name, { diameter, height, tessellation:20 }, scene);
    m.parent = parent; m.position.set(x,y,z); m.material = material; return m;
  };
  // Rounded industrial bodywork: a compact core, edge tubes and spherical corners.
  // Structural chassis members remain square for a readable mechanical silhouette.
  const roundedBox = (name,parent,w,h,d,x,y,z,material,radius) => {
    const r = Math.max(.035, Math.min(radius ?? Math.min(w,h,d)*.2, w*.24, h*.24, d*.24));
    const group = node(name+"-rounded",parent,x,y,z);
    box(name+"-core",group,Math.max(.02,w-2*r),Math.max(.02,h-2*r),Math.max(.02,d-2*r),0,0,0,material);
    const xs=[-1,1], ys=[-1,1], zs=[-1,1];
    for(const sx of xs) for(const sy of ys) for(const sz of zs){
      const corner=B.MeshBuilder.CreateSphere(name+"-corner",{diameter:2*r,segments:12},scene);
      corner.parent=group; corner.position.set(sx*(w/2-r),sy*(h/2-r),sz*(d/2-r)); corner.material=material;
    }
    for(const sy of ys) for(const sz of zs){
      const edge=cyl(name+"-edge-x",group,2*r,w-2*r,0,sy*(h/2-r),sz*(d/2-r),material);
      edge.rotation.z=Math.PI/2;
    }
    for(const sx of xs) for(const sz of zs)
      cyl(name+"-edge-y",group,2*r,h-2*r,sx*(w/2-r),0,sz*(d/2-r),material);
    for(const sx of xs) for(const sy of ys){
      const edge=cyl(name+"-edge-z",group,2*r,d-2*r,sx*(w/2-r),sy*(h/2-r),0,material);
      edge.rotation.x=Math.PI/2;
    }
    return group;
  };
  const node = (name, parent, x=0, y=0, z=0) => {
    const n = new B.TransformNode(name, scene); n.parent = parent; n.position.set(x,y,z); return n;
  };
  const bar = (name, parent, length, thickness, x,y,z, angle, material=steel) => {
    const m = box(name,parent,thickness,length,thickness,x,y,z,material); m.rotation.z=angle; return m;
  };

  const root = node("8x8-vehicle-root", null, options.position?.x ?? -11, 0, options.position?.z ?? -5);
  const front = node("front-independent-4x4", root, 0, 0, 2.65);
  // The coupling pivot is moved onto the wheel line at the module junction.
  // Rear module origin remains at its original world location when connected.
  const articulation = node("rear-axle-line-ball-joint",root,0,0,0);
  const rear = node("rear-independent-4x4", articulation, 0, 0, -2.65);
  box("front-chassis",front,2.55,.62,4.8,0,1.02,0,dark);
  // Rear chassis with a boom slot: the main boom swings down through the
  // rear-top corner of a solid chassis at deep lower, so the centre strip
  // is open for the last 0.55 m of the frame. Side rails and the front
  // centre stay full height, so the frame keeps its silhouette.
  box("rear-chassis-left",rear,.975,.62,4.8,-.7875,1.02,0,dark);
  box("rear-chassis-right",rear,.975,.62,4.8,.7875,1.02,0,dark);
  box("rear-chassis-center",rear,.6,.62,4.25,0,1.02,.275,dark);
  roundedBox("front-hood",front,2.25,.78,1.7,0,1.62,1.28,paint,.18);
  roundedBox("rear-deck",rear,2.35,.24,2.9,0,1.42,-.15,paint,.09);

  // Each wheel has its own vertical steering kingpin and rolling axle.
  // The wheel mesh is a child of that pivot, so steering is visible in 3D.
  const wheelNodes = [];
  for (const [module, moduleName] of [[front,"front"],[rear,"rear"]]) {
    for (const z of [-1.62,1.62]) for (const x of [-1.25,1.25]) {
      const steeringPivot = node(moduleName+"-independent-steering-pivot",module,x,.73,z);
      const wheel = cyl("8x8-tyre",steeringPivot,1.16,.36,0,0,0,rubber);
      wheel.rotation.z = Math.PI/2;
      cyl("wheel-hub",steeringPivot,.42,.39,0,0,0,steel).rotation.z=Math.PI/2;
      wheelNodes.push({axle:steeringPivot,wheel,module:moduleName,x,z});
    }
  }

  // Shared front upper-structure slew ring: cab and telescopic boom rotate together.
  const frontTurret = node("front-cab-and-boom-turntable",front,0,0,0);
  cyl("front-superstructure-slew-bearing",front,1.72,.2,0,1.45,-.35,dark);
  const cab = node("rotating-operator-cab",frontTurret,0,1.9,-.35);
  box("cab-floor",cab,1.55,.16,1.65,0,0,0,dark);
  roundedBox("cab-body",cab,1.48,1.15,1.55,0,.62,0,paint,.2);
  box("cab-windscreen",cab,1.28,.74,.05,0,.68,.79,glass);
  box("cab-roof",cab,1.62,.16,1.72,0,1.25,0,dark);
  // Counterweight sits behind the cab on the same slewing upper structure.
  roundedBox("front-cab-counterweight",frontTurret,1.82,.82,.92,0,1.88,-1.72,dark,.16);
  box("cab-side-window-left",cab,.05,.68,1.12,-.75,.68,0,glass);
  box("cab-side-window-right",cab,.05,.68,1.12,.75,.68,0,glass);

  // Five-section telescopic handler boom: one fixed outer shell and four nested extensions.
  const loader = node("front-telescopic-boom-pivot",frontTurret,0,1.42,-.75);
  const loaderPivotPin=cyl("front-loader-boom-pivot-pin",frontTurret,.26,1.18,0,1.42,-.75,yellow);
  loaderPivotPin.rotation.z=Math.PI/2;
  for(const side of [-1,1]){
    const bushing=cyl("front-loader-boom-pivot-bushing",frontTurret,.38,.16,side*.54,1.42,-.75,dark);
    bushing.rotation.z=Math.PI/2;
  }
  const loaderOuter = node("front-telescopic-boom-outer",loader,0,0,0);
  box("front-boom-outer-shell",loaderOuter,.72,.58,3.25,0,0,1.48,paint);
  box("front-boom-wear-plate-left",loaderOuter,.08,.62,2.9,-.39,0,1.48,dark);
  box("front-boom-wear-plate-right",loaderOuter,.08,.62,2.9,.39,0,1.48,dark);
  const telescopicSections=[];
  let telescopicParent=loaderOuter;
  const sectionSizes=[
    {name:"second",w:.54,h:.43,length:2.9,base:.35},
    {name:"third",w:.46,h:.36,length:2.75,base:.35},
    {name:"fourth",w:.38,h:.30,length:2.6,base:.35},
    {name:"fifth",w:.30,h:.24,length:2.45,base:.35}
  ];
  for(const section of sectionSizes){
    const stage=node("front-boom-section-"+section.name,telescopicParent,0,0,section.base);
    box("front-boom-telescope-"+section.name,stage,section.w,section.h,section.length,0,0,section.length/2,steel);
    telescopicSections.push({node:stage,base:section.base});
    telescopicParent=stage;
  }
  const loaderTip = node("front-loader-bucket-pivot",telescopicParent,0,0,2.35);
  const frontBucketHingePin=cyl("front-loader-bucket-hinge-pin",loaderTip,.2,1.22,0,0,0,yellow);
  frontBucketHingePin.rotation.z=Math.PI/2;
  // Wider front loading bucket with a broad cutting edge and matching side cheeks.
  const frontBucketTool=node("front-loader-bucket-tool",loaderTip,0,0,0);
  box("front-bucket-quick-coupler-plate",frontBucketTool,1.05,.28,.16,0,.22,-.16,dark);
  cyl("front-bucket-quick-coupler-pin",frontBucketTool,.14,1.12,0,.34,-.16,yellow).rotation.z=Math.PI/2;
  roundedBox("loader-bucket-back",frontBucketTool,2.28,.76,.24,0,-.22,.12,steel,.055);
  roundedBox("loader-bucket-floor",frontBucketTool,2.46,.14,.98,0,-.58,.48,steel,.045);
  box("loader-bucket-left",frontBucketTool,.15,.48,.86,-1.15,-.38,.48,steel);
  box("loader-bucket-right",frontBucketTool,.15,.48,.86,1.15,-.38,.48,steel);
  box("loader-cutting-edge",frontBucketTool,2.5,.13,.14,0,-.66,.96,yellow);

  // Eight deployable stabilizers: 4 front, 4 rear.
  const supports = [];
  function supportSet(module, positions, prefix) {
    for (const [x,z] of positions) {
      const leg = node(prefix+"-outrigger",module,x,1.05,z);
      box(prefix+"-arm",leg,.18,.18,1.45,0,0,0,steel).position.x = x<0 ? -.16 : .16;
      const jack = node(prefix+"-jack",leg,x<0?-.48:.48,-.45,0);
      cyl(prefix+"-hydraulic-cylinder",jack,.25,1.0,0,-.05,0,steel);
      cyl(prefix+"-foot",jack,.76,.14,0,-.56,0,dark);
      supports.push({leg,jack,baseX:x,group:prefix,arm:leg.getChildMeshes().find(m=>m.name===prefix+"-arm")});
    }
  }
  supportSet(front,[[-1.22,-1.72],[1.22,-1.72],[-1.22,1.72],[1.22,1.72]],"front");
  supportSet(rear,[[-1.22,-1.72],[1.22,-1.72],[-1.22,1.72],[1.22,1.72]],"rear");
  for(const s of supports)s.jack.position.y=.05;

  // Rear scissor lift: eight mechanically linked X stages, rotating base,
  // fixed upper carriage and an independently hinged tipping deck.
  const liftBase = node("scissor-lift-base",rear,0,1.55,.8);
  box("scissor-base-frame",liftBase,2.45,.22,2.65,0,0,0,dark);
  cyl("platform-bearing",liftBase,1.6,.24,0,.12,0,steel);
  const platformTurn = node("rotating-platform-turntable",liftBase,0,.24,0);
  const stageCount = 8, beamLength = 2.8, scissorBaseY = .18;
  const stages = [], scissorEndPins = [], scissorCrossPins = [];
  const scissorSideOffsets = [-.78,.78];
  const liftTopFrame = node("scissor-lift-top-frame",platformTurn,0,.3,0);
  // The upper carriage is attached to the top scissor pivots. The tipping
  // deck hinges on this carriage, so tipping never disconnects the lift arms.
  const platformTip = node("scissor-platform-tipping-hinge",liftTopFrame,0,0,0);
  const platform = node("scissor-platform",platformTip,0,0,0);
  for(let i=0;i<stageCount;i++){
    const members=[];
    for(const z of scissorSideOffsets){
      members.push({
        mesh:bar("scissor-stage-"+i+"-a-"+(z<0?"left":"right"),platformTurn,beamLength,.14,0,0,z,0,steel),
        z,diagonal:"a"
      });
      members.push({
        mesh:bar("scissor-stage-"+i+"-b-"+(z<0?"left":"right"),platformTurn,beamLength,.14,0,0,z,0,steel),
        z,diagonal:"b"
      });
      const crossPin=cyl("scissor-stage-"+i+"-cross-pin-"+(z<0?"left":"right"),platformTurn,.2,.3,0,0,z,yellow);
      crossPin.rotation.x=Math.PI/2;
      scissorCrossPins.push({mesh:crossPin,index:i});
    }
    stages.push(members);
  }
  // Shared end pins join each stage to the next. The top pair belongs to the
  // upper carriage; the bottom and intermediate pins belong to the turntable.
  for(let level=0;level<=stageCount;level++){
    for(const side of [-1,1]){
      const parent=level===stageCount?liftTopFrame:platformTurn;
      const pin=cyl("scissor-end-pin-"+level+"-"+(side<0?"left":"right"),parent,.2,2.0,0,0,0,yellow);
      pin.rotation.x=Math.PI/2;
      scissorEndPins.push({mesh:pin,level,side,top:level===stageCount});
    }
  }
  // The tipping hinge is a real cross-shaft between the upper carriage and
  // deck, with twin hydraulic rams whose rod ends follow deck pitch.
  const tipHingePin=cyl("scissor-platform-tip-hinge-pin",liftTopFrame,.22,2.95,0,0,0,yellow);
  tipHingePin.rotation.z=Math.PI/2;
  for(const side of [-1,1]){
    box("scissor-tip-hinge-cheek",liftTopFrame,.16,.42,.34,side*1.18,0,0,dark);
  }
  const platformActuators=[];
  for(const side of [-1,1]){
    const sleeve=cyl("scissor-tip-hydraulic-sleeve-"+(side<0?"left":"right"),liftTopFrame,.22,1,side*.9,-.08,-.9,dark);
    const rod=cyl("scissor-tip-hydraulic-rod-"+(side<0?"left":"right"),liftTopFrame,.105,1,side*.9,-.08,.9,steel);
    platformActuators.push({side,sleeve,rod});
  }
  function alignCylinderBetween(mesh,start,end){
    const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z;
    const length=Math.max(.001,Math.hypot(dx,dy,dz));
    mesh.position.set((start.x+end.x)/2,(start.y+end.y)/2,(start.z+end.z)/2);
    mesh.scaling.y=length;
    mesh.rotation.x=Math.atan2(dz,dy);
    mesh.rotation.z=-Math.atan2(dx,Math.hypot(dy,dz));
  }
  function updatePlatformActuators(){
    const pitch=platformTip.rotation.x, c=Math.cos(pitch), s=Math.sin(pitch);
    for(const actuator of platformActuators){
      const start=new V(actuator.side*.9,-.08,-.9);
      const end=new V(actuator.side*.9,-.08*c-.9*s,-.08*s+.9*c);
      const split=V.Lerp(start,end,.68);
      alignCylinderBetween(actuator.sleeve,start,split);
      alignCylinderBetween(actuator.rod,split,end);
    }
  }
  roundedBox("platform-deck",platform,2.8,.18,2.45,0,0,0,paint,.065);
  // Two sliding side wings widen the work deck independently of the tipping hinge.
  const platformWingLeft=node("platform-extension-left",platform,-1.15,-.005,0);
  const platformWingRight=node("platform-extension-right",platform,1.15,-.005,0);
  roundedBox("platform-extension-deck-left",platformWingLeft,.9,.16,2.35,0,0,0,paint,.045);
  roundedBox("platform-extension-deck-right",platformWingRight,.9,.16,2.35,0,0,0,paint,.045);
  for(const wing of [platformWingLeft,platformWingRight]){
    for(const z of [-1.08,1.08]) box("platform-extension-guard-post",wing,.07,.95,.07,0,.53,z,yellow);
    box("platform-extension-rail",wing,.07,.07,2.16,0,1.02,0,yellow);
  }
  for(const x of [-1.32,1.32]) for(const z of [-1.1,1.1]){
    box("platform-guard-post",platform,.08,1.05,.08,x,.58,z,yellow);
  }
  box("platform-rail-front",platform,2.72,.08,.08,0,1.08,1.1,yellow);
  box("platform-rail-back",platform,2.72,.08,.08,0,1.08,-1.1,yellow);
  box("platform-rail-left",platform,.08,.08,2.2,-1.32,1.08,0,yellow);
  box("platform-rail-right",platform,.08,.08,2.2,1.32,1.08,0,yellow);

  // Compact four-position attachment cradle carried on the scissor platform.
  const toolRack=node("platform-interchangeable-tool-rack",platform,0,.16,-.72);
  box("tool-rack-base",toolRack,2.25,.12,1.12,0,0,0,dark);
  for(const x of [-.98,-.33,.33,.98]){
    box("tool-rack-upright",toolRack,.07,.82,.08,x,.43,-.42,steel);
    box("tool-rack-retaining-bar",toolRack,.56,.07,.08,x,.78,-.42,yellow);
  }
  const toolSlots={
    frontBucket:node("rack-slot-front-bucket",toolRack,-.58,.34,.28),
    rearBucket:node("rack-slot-rear-bucket",toolRack,.58,.34,.28),
    grapple:node("rack-slot-grapple",toolRack,-.58,.34,-.28),
    forks:node("rack-slot-forks",toolRack,.58,.34,-.28)
  };
  for(const slot of Object.values(toolSlots))slot.scaling.set(.42,.42,.42);

  // Independent rear excavator, mounted behind the platform.
  const excavator = node("rear-rotating-excavator",rear,0,1.75,-1.30);
  // Slew ring as two side blocks with a central boom slot: the main boom
  // swings through the middle of the ring at deep lower, so the ring
  // leaves a 0.5 m channel for the 0.3 m boom instead of solid metal.
  box("excavator-turntable-left",excavator,.425,.34,1.35,-.4625,0,0,steel);
  box("excavator-turntable-right",excavator,.425,.34,1.35,.4625,0,0,steel);
  // Counterweight as two side cheeks with a central boom slot: the main
  // boom swings through the middle of the counterweight when lowered,
  // so the body leaves a 0.6 m channel for it instead of the boom
  // passing through solid metal. The boom itself is untouched.
  box("excavator-counterweight-left",excavator,.425,.8,1.1,-.5125,.52,-.55,paint);
  box("excavator-counterweight-right",excavator,.425,.8,1.1,.5125,.52,-.55,paint);
  const digBoom = node("excavator-boom-pivot",excavator,0,.72,.18);
  const excavatorBoomHingePin=cyl("excavator-boom-hinge-pin",excavator,.3,1.08,0,.72,.18,yellow);
  excavatorBoomHingePin.rotation.z=Math.PI/2;
  // Build both links in the excavator's vertical YZ working plane.
  // The main boom starts exactly at its base hinge and ends at the dipper pin.
  // Rotation.x (not rotation.z) swings a Y-aligned link through the YZ plane.
  const boomEnd = { y:1.55, z:-2.48 };
  const boomDy = boomEnd.y;
  const boomDz = boomEnd.z;
  const boomLength = Math.hypot(boomDy,boomDz);
  const boomAngle = Math.atan2(boomDz,boomDy);
  const mainBoom = bar("excavator-main-boom",digBoom,boomLength,.3,0,boomDy/2,boomDz/2,0,paint);
  mainBoom.rotation.set(boomAngle,0,0);
  // First telescopic stage: one nested extension inside the main boom.
  const boomExtensionLength=boomLength*.5;
  const boomExtension=node("excavator-main-boom-extension",digBoom,0,boomEnd.y,boomEnd.z);
  boomExtension.rotation.x=boomAngle;
  const boomExtensionSleeve=box("excavator-main-boom-extension-sleeve",boomExtension,.235,boomExtensionLength,.235,0,0,0,steel);
  boomExtensionSleeve.scaling.y=.001;
  const initialDiggerArmAngle=.35;
  const dipper=node("excavator-dipper-pivot",boomExtension,0,0,0);
  // Cancel the main boom frame while applying the configured initial arm angle.
  dipper.rotation.x=-boomAngle+initialDiggerArmAngle;
  const dipperPin=cyl("excavator-boom-dipper-pin",boomExtension,.3,.92,0,0,0,yellow);
  dipperPin.rotation.z=Math.PI/2;
  // The dipper begins at that same pin and terminates at the rototilt hinge.
  const dipperEnd = { y:.20, z:-4.65 };
  const dipperDy = dipperEnd.y - boomEnd.y;
  const dipperDz = dipperEnd.z - boomEnd.z;
  const dipperLength = Math.hypot(dipperDy,dipperDz);
  const dipperAngle = Math.atan2(dipperDz,dipperDy);
  const dipperLink=bar("excavator-dipper",dipper,dipperLength,.24,0,dipperDy/2,dipperDz/2,0,paint);
  dipperLink.rotation.set(dipperAngle,0,0);
  // Rototilt stack: fixed adapter, continuous rotary head, then independent tilt yoke.
  // The bucket curl remains its own final joint below the rototilt.
  // Second telescopic stage: dipper extension follows the dipper link axis.
  const dipperExtensionLength=dipperLength*.5;
  const dipperExtension=node("excavator-dipper-extension",dipper,0,dipperDy,dipperDz);
  dipperExtension.rotation.x=dipperAngle;
  const dipperExtensionSleeve=box("excavator-dipper-extension-sleeve",dipperExtension,.19,dipperExtensionLength,.19,0,0,0,steel);
  dipperExtensionSleeve.scaling.y=.001;
  const rototiltBase=node("excavator-rototilt-base",dipperExtension,0,0,0);
  // The revised dipper link uses a different local frame from v0.16.
  // A half-turn about local Z restores the inverted top/bottom orientation
  // while keeping the forward axis aligned with the dipper. The rotary head
  // retains its separate 180-degree working-direction offset below.
  rototiltBase.rotation.set(0,0,Math.PI);
  cyl("excavator-rototilt-fixed-collar",rototiltBase,.78,.2,0,0,0,dark);
  cyl("excavator-rototilt-bearing",rototiltBase,.64,.16,0,-.14,0,yellow);
  const rototiltRotor = node("excavator-rototilt-rotor",rototiltBase,0,-.23,0);
  rototiltRotor.rotation.y=Math.PI;
  cyl("excavator-rototilt-rotary-housing",rototiltRotor,.7,.24,0,0,0,steel);
  const rototiltTilt = node("excavator-rototilt-tilt-pivot",rototiltRotor,0,-.13,0);
  // Cross-pin and twin yoke cheeks make the tilt axis visible.
  cyl("excavator-rototilt-tilt-pin",rototiltTilt,.2,1.02,0,0,0,yellow).rotation.z=Math.PI/2;
  box("excavator-rototilt-yoke-left",rototiltTilt,.13,.42,.3,-.48,-.02,0,dark);
  box("excavator-rototilt-yoke-right",rototiltTilt,.13,.42,.3,.48,-.02,0,dark);
  const bucket = node("excavator-bucket-pivot",rototiltTilt,0,0,0);
  // The rototilt mounting roll already puts the bucket floor below the hinge.
  // Keep the bucket pivot neutral; adding another half-turn flips the bucket upside down.
  const excavatorBucketHingePin=cyl("excavator-bucket-hinge-pin",rototiltTilt,.2,1.0,0,0,0,yellow);
  excavatorBucketHingePin.rotation.z=Math.PI/2;
  // A real open excavator bucket: back, floor, cheeks and a narrow toothed edge.
  const rearBucketTool=node("rear-excavator-bucket-tool",bucket,0,0,0);
  box("rear-bucket-quick-coupler-plate",rearBucketTool,.78,.26,.16,0,.2,-.16,dark);
  cyl("rear-bucket-quick-coupler-pin",rearBucketTool,.13,.9,0,.32,-.16,yellow).rotation.z=Math.PI/2;
  box("excavator-bucket-back",rearBucketTool,.86,.54,.11,0,-.12,.02,steel);
  box("excavator-bucket-floor",rearBucketTool,.86,.11,.72,0,-.39,.36,steel);
  box("excavator-bucket-left-cheek",rearBucketTool,.11,.48,.68,-.39,-.19,.34,steel);
  box("excavator-bucket-right-cheek",rearBucketTool,.11,.48,.68,.39,-.19,.34,steel);
  box("excavator-bucket-cutting-edge",rearBucketTool,.9,.09,.13,0,-.43,.73,dark);
  for(let i=0;i<5;i++){
    const tooth= B.MeshBuilder.CreateBox("excavator-bucket-tooth-"+i,{width:.105,height:.12,depth:.19},scene);
    tooth.parent=rearBucketTool;tooth.position.set((i-2)*.19,-.49,.82);tooth.material=steel;
  }
  cyl("excavator-bucket-joint-pin",rearBucketTool,.22,.98,0,.03,-.02,yellow).rotation.z=Math.PI/2;

  // Shared quick-coupler attachments: one grapple and one fork set can move
  // between either module. The rack carries both when they are not in use.
  function createGrappleTool(parent){
    const tool=node("shared-hydraulic-grapple",parent,0,0,0);
    box("grapple-coupler-plate",tool,1.05,.34,.16,0,.12,-.16,dark);
    cyl("grapple-coupler-pin-left",tool,.16,1.12,0,.28,-.16,yellow).rotation.z=Math.PI/2;
    box("grapple-crosshead",tool,1.5,.18,.2,0,-.02,.08,steel);
    const jaws=[];
    for(const side of [-1,1]){
      const arm=node("grapple-arm",tool,side*.36,-.16,.22);
      jaws.push({node:arm,side});
      box("grapple-arm-upper",arm,.18,.68,.2,0,-.3,.05,steel).rotation.x=side*.16;
      box("grapple-curved-jaw",arm,.2,.62,.22,-side*.16,-.72,.28,steel).rotation.x=-side*.48;
      box("grapple-tooth",arm,.22,.16,.28,-side*.28,-1.0,.48,yellow).rotation.x=-side*.48;
      cyl("grapple-pivot",arm,.2,.28,0,.02,0,dark).rotation.z=Math.PI/2;
    }
    return {root:tool,jaws};
  }
  function createForkTool(parent){
    const tool=node("shared-pallet-forks",parent,0,0,0);
    box("fork-carriage-backplate",tool,1.72,.66,.14,0,.02,-.16,dark);
    box("fork-quick-coupler-pin",tool,.14,.18,.9,0,.3,-.16,yellow);
    box("fork-carriage-top-rail",tool,1.82,.12,.2,0,.39,-.12,steel);
    const tines=[];
    for(const side of [-1,1]){
      const tine=node("fork-tine-carriage",tool,side*.4,0,0);
      tines.push({node:tine,side});
      box("fork-tine-heel",tine,.18,.16,.32,0,-.32,.02,steel);
      box("fork-tine",tine,.18,.13,1.48,0,-.39,.72,steel);
      box("fork-tine-tip",tine,.18,.11,.3,0,-.38,1.58,steel).rotation.x=-.12;
    }
    return {root:tool,tines};
  }
  const grappleParts=createGrappleTool(toolSlots.grapple);
  const grappleTool=grappleParts.root;
  const grappleJaws=grappleParts.jaws;
  for(const jaw of grappleJaws)jaw.node.rotation.z=jaw.side*.18*.62;
  const forkParts=createForkTool(toolSlots.forks);
  const forkTool=forkParts.root;
  const forkTines=forkParts.tines;

  // Spherical centre coupling; rear frame pivots in yaw, pitch and roll.
  // The spherical joint sits above the rear axle-line chassis deck so it stays visible.
  // True central spherical coupling: the ball is carried by the front module,
  // while the matching socket travels with the rear module when disconnected.
  const coupling = node("disconnectable-central-coupling",articulation,0,1.65,0);
  const frontCouplingArms=node("front-coupling-draw-arms",front,0,1.65,-2.525);
  for(const x of [-.68,.68]){
    box("front-coupling-draw-arm",frontCouplingArms,.18,.22,.35,x,0,0,steel);
  }
  const rearCouplingArms=node("rear-coupling-draw-arms",rear,0,1.65,2.525);
  for(const x of [-.68,.68]){
    box("rear-coupling-draw-arm",rearCouplingArms,.18,.22,.35,x,0,0,steel);
  }
  const jointBall=B.MeshBuilder.CreateSphere("coupling-spherical-joint",{diameter:.82,segments:20},scene);
  jointBall.parent=coupling;jointBall.material=yellow;
  const couplingSocket=B.MeshBuilder.CreateTorus("coupling-joint-socket",{diameter:1.04,thickness:.12,tessellation:24},scene);
  couplingSocket.parent=coupling;couplingSocket.material=dark;couplingSocket.rotation.x=Math.PI/2;
  cyl("coupling-pin",coupling,.3,.92,0,0,0,yellow);
  const rearCouplingSocket=node("rear-coupling-socket",rear,0,1.65,2.65);
  const rearSocketRing=B.MeshBuilder.CreateTorus("rear-coupling-socket-ring",{diameter:1.12,thickness:.16,tessellation:24},scene);
  rearSocketRing.parent=rearCouplingSocket;rearSocketRing.material=dark;rearSocketRing.rotation.x=Math.PI/2;
  cyl("rear-coupling-socket-housing",rearCouplingSocket,1.22,.22,0,0,0,steel);

  // Visible rear dozer blade, mounted behind the rear chassis and clear of
  // the excavator counterweight. The blade is part of the rear module.
  const dozer=node("rear-dozer-blade-assembly",rear,0,.82,-2.68);
  roundedBox("rear-dozer-blade-moldboard",dozer,3.35,.96,.22,0,0,0,steel,.07);
  box("rear-dozer-cutting-edge",dozer,3.42,.14,.27,0,-.49,-.035,dark);
  box("rear-dozer-blade-top-lip",dozer,3.28,.12,.25,0,.48,-.025,yellow);
  for(const side of [-1,1]){
    const cheek=box("rear-dozer-side-cheek",dozer,.18,.86,.46,side*1.58,0,-.12,steel);
    cheek.rotation.y=side*.22;
    const brace=box("rear-dozer-push-arm",rear,.16,.18,1.05,side*.92,.95,-2.12,dark);
    brace.rotation.y=side*.12;
    const ram=cyl("rear-dozer-hydraulic-ram",rear,.12,.88,side*1.18,1.0,-2.05,yellow);
    ram.rotation.x=Math.PI/2;
  }

  // Optional worksite props are excluded in the vehicle-only sandbox.
  let dirtHeap=null, earth=null, stonePile=null, pallet=null;
  const stones=[];
  if(includeWorksiteProps){
    dirtHeap = node("earth-stockpile",null,9,0,-3);
    earth = B.MeshBuilder.CreateSphere("earth-pile",{diameter:3.5,segments:16},scene);
    earth.parent=dirtHeap; earth.scaling.set(1,.48,.8); earth.position.y=.75; earth.material=dirt;
    stonePile = node("stone-stockpile",null,9,0,3);
    for(let i=0;i<9;i++){
      const s=B.MeshBuilder.CreateSphere("test-rock-"+i,{diameter:.55+(i%3)*.16,segments:10},scene);
      s.parent=stonePile;s.position.set(((i%3)-1)*.65,.3+Math.floor(i/3)*.35,((i%2)-.5)*.8);s.scaling.y=.72;s.material=rock;stones.push(s);
    }
    pallet = node("test-pallet",null,1,0,8);
    box("pallet-base",pallet,1.5,.16,1.2,0,.12,0,wood);
    for(let i=0;i<3;i++) box("pallet-slat-"+i,pallet,1.42,.09,.18,0,.25,(i-1)*.38,wood);
  }
  const cargo = [];
  const cargoRoot = node("platform-test-cargo",platform,0,.18,0);

  const state={connected:true,driveTarget:"combination",centerMode:"rototilt",supports:false,frontSupports:false,rearSupports:false,lift:0,platformYaw:0,platformTilt:0,platformExtension:0,cabYaw:0,loaderAngle:-.25,loaderExtension:0,bucketAngle:0,diggerYaw:0,diggerBoom:-.5,diggerArm:initialDiggerArmAngle,diggerBoomExtension:0,diggerArmExtension:0,diggerBucket:0,rototiltRotation:0,rototiltTilt:0,articulationYaw:0,articulationPitch:0,articulationRoll:0,dozerHeight:.82,connectorDistance:.5,lastCouplingResult:"initially-connected",loaded:0,cargoCount:0,frontPos:{x:0,z:0},rearPos:{x:0,z:0},grappleOpening:.18,forkSpread:.5,activeTools:{front:"frontBucket",rear:"rearBucket"},toolOwners:{frontBucket:"front",rearBucket:"rear",grapple:null,forks:null},toolSwitching:false};
  const bucketTools={frontBucket:frontBucketTool,rearBucket:rearBucketTool};
  const toolMounts={front:loaderTip,rear:bucket};
  const sharedTools={grapple:grappleTool,forks:forkTool};
  const toolAssets={frontBucket:frontBucketTool,rearBucket:rearBucketTool,grapple:grappleTool,forks:forkTool};
  const defaultBucket={front:"frontBucket",rear:"rearBucket"};
  function worldPose(nodeToRead){
    nodeToRead.computeWorldMatrix(true);
    const scale=new V(1,1,1),rotation=new B.Quaternion(),position=new V();
    nodeToRead.getWorldMatrix().decompose(scale,rotation,position);
    return {scale,rotation,position};
  }
  function animateToolTo(tool,targetNode,duration=360){
    const start=worldPose(tool),target=worldPose(targetNode);
    tool.parent=null;
    tool.position.copyFrom(start.position);
    tool.rotationQuaternion=start.rotation.clone();
    tool.scaling.copyFrom(start.scale);
    return new Promise(resolve=>{
      let elapsed=0;
      const observer=scene.onBeforeRenderObservable.add(()=>{
        elapsed+=scene.getEngine().getDeltaTime();
        const t=Math.min(1,elapsed/duration),ease=t*t*(3-2*t);
        tool.position.copyFrom(V.Lerp(start.position,target.position,ease));
        tool.rotationQuaternion=B.Quaternion.Slerp(start.rotation,target.rotation,ease);
        tool.scaling.copyFrom(V.Lerp(start.scale,target.scale,ease));
        if(t>=1){
          scene.onBeforeRenderObservable.remove(observer);
          tool.parent=targetNode;
          tool.position.set(0,0,0);tool.rotationQuaternion=null;tool.rotation.set(0,0,0);tool.scaling.set(1,1,1);
          resolve(true);
        }
      });
    });
  }
  function isBucketTool(type){return type==="frontBucket"||type==="rearBucket";}
  function nextToolType(current,station){
    const order=station==="front"?["frontBucket","grapple","forks","rearBucket"]:["rearBucket","grapple","forks","frontBucket"];
    const available=order.filter(type=>state.connected||!state.toolOwners[type]||state.toolOwners[type]===station);
    const index=available.indexOf(current);
    return available.length?available[(Math.max(0,index)+1)%available.length]:current;
  }
  async function parkCurrentTool(station){
    const current=state.activeTools[station];
    if(!current)return null;
    await animateToolTo(toolAssets[current],toolSlots[current]);
    state.toolOwners[current]=null;
    state.activeTools[station]=null;
    return current;
  }
  async function attachTool(type,station){
    await animateToolTo(toolAssets[type],toolMounts[station]);
    state.toolOwners[type]=station;
    state.activeTools[station]=type;
    return type;
  }
  async function restoreAvailableBucket(station,preferredType){
    const candidates=[preferredType,defaultBucket[station],station==="front"?"rearBucket":"frontBucket"];
    const available=candidates.find(type=>isBucketTool(type)&&state.toolOwners[type]===null);
    if(!available)return null;
    await attachTool(available,station);
    return available;
  }
  function preparePlatformForToolChange(duration=900){
    const start={lift:state.lift,yaw:state.platformYaw,tilt:state.platformTilt,extension:state.platformExtension};
    const needsMove=start.lift>.001||Math.abs(start.yaw)>.001||Math.abs(start.tilt)>.001||start.extension>.001;
    if(!needsMove)return Promise.resolve(true);
    return new Promise(resolve=>{
      let elapsed=0;
      const observer=scene.onBeforeRenderObservable.add(()=>{
        elapsed+=scene.getEngine().getDeltaTime();
        const t=Math.min(1,elapsed/duration),ease=t*t*(3-2*t);
        state.lift=start.lift*(1-ease);
        state.platformYaw=start.yaw*(1-ease);
        state.platformTilt=start.tilt*(1-ease);
        state.platformExtension=start.extension*(1-ease);
        updateLift();
        platformTurn.rotation.y=state.platformYaw;
        platformTip.rotation.x=state.platformTilt;
        updatePlatformActuators();
        platformWingLeft.position.x=-1.15-state.platformExtension;
        platformWingRight.position.x=1.15+state.platformExtension;
        if(t>=1){
          state.lift=0;state.platformYaw=0;state.platformTilt=0;state.platformExtension=0;
          updateLift();platformTurn.rotation.y=0;platformTip.rotation.x=0;updatePlatformActuators();
          platformWingLeft.position.x=-1.15;platformWingRight.position.x=1.15;
          scene.onBeforeRenderObservable.remove(observer);
          resolve(true);
        }
      });
    });
  }
  async function cycleWorkTool(station){
    if(station!=="front"&&station!=="rear")return {ok:false,reason:"invalid-station"};
    if(state.toolSwitching)return {ok:false,reason:"busy"};
    const current=state.activeTools[station]||defaultBucket[station];
    const target=nextToolType(current,station);
    if(target===current)return {ok:false,reason:"no-other-tools"};
    const targetOwner=state.toolOwners[target];
    if(!state.connected&&(station==="front"||(targetOwner&&targetOwner!==station)))return {ok:false,reason:"modules-separated"};
    state.toolSwitching=true;
    try{
      await preparePlatformForToolChange();
      const previous=await parkCurrentTool(station);
      const owner=state.toolOwners[target];
      if(owner&&owner!==station){
        await parkCurrentTool(owner);
        await attachTool(target,station);
        const replacement=isBucketTool(previous)?previous:defaultBucket[station];
        await restoreAvailableBucket(owner,replacement);
      }else{
        await attachTool(target,station);
      }
      return {ok:true,tool:target,station};
    }finally{state.toolSwitching=false;}
  }
  function setWorkToolAdjustment(station,value){
    const tool=state.activeTools[station];
    const normalized=Math.max(0,Math.min(1,Number(value)||0));
    if(tool==="grapple"){
      state.grappleOpening=normalized*.95;
      for(const jaw of grappleJaws)jaw.node.rotation.z=jaw.side*state.grappleOpening*.62;
      return normalized;
    }
    if(tool==="forks"){
      state.forkSpread=normalized;
      for(const tine of forkTines)tine.node.position.x=tine.side*(.18+normalized*.44);
      return normalized;
    }
    return false;
  }
  function getWorkToolInfo(station){
    const tool=state.activeTools[station]||"none";
    return {tool,switching:state.toolSwitching,owner:state.toolOwners,adjustment:tool==="grapple"?state.grappleOpening/.95:tool==="forks"?state.forkSpread:null};
  }
  function getWorkToolNode(station){
    if(station!=="front"&&station!=="rear")return null;
    const type=state.activeTools[station];
    return type?toolAssets[type]||null:null;
  }
  function updateLift(){
    const total=.1+state.lift;
    const step=total/stageCount;
    const ratio=Math.max(.001,Math.min(.86,step/beamLength));
    const angle=Math.asin(ratio);
    const halfSpan=beamLength*Math.cos(angle)/2;
    for(let i=0;i<stageCount;i++){
      const y=scissorBaseY+(i+.5)*step;
      for(const member of stages[i]){
        member.mesh.position.set(0,y,member.z);
        member.mesh.rotation.z=member.diagonal==="a"?-(Math.PI/2-angle):(Math.PI/2-angle);
      }
    }
    for(const pin of scissorCrossPins){
      pin.mesh.position.set(0,scissorBaseY+(pin.index+.5)*step,pin.mesh.position.z);
    }
    for(const pin of scissorEndPins){
      const y=pin.top?-.02:scissorBaseY+pin.level*step;
      pin.mesh.position.set(pin.side*halfSpan,y,0);
    }
    liftTopFrame.position.y=total+.2;
    updatePlatformActuators();
  }
  // Connected mode moves and turns the common root, preserving the fixed
  // articulation geometry. Only a physically detached rear module can drive alone.
  function drive(dx,dz){
    root.position.x+=dx;root.position.z+=dz;
    return true;
  }
  function driveRear(dx,dz){
    if(state.connected)return false;
    const a=rear.rotation.y;
    rear.position.x+=dx*Math.cos(a)+dz*Math.sin(a);
    rear.position.z+=dz*Math.cos(a)-dx*Math.sin(a);
    return true;
  }
  function turnRear(a){if(state.connected)return false;rear.rotation.y+=a;return true;}
  function turn(a){root.rotation.y+=a;return root.rotation.y;}
  function setDriveTarget(target){
    if(target!=="combination"&&target!=="rear"&&target!=="front")return false;
    if(state.connected&&target!=="combination")target="combination";
    state.driveTarget=target;
    return state.driveTarget;
  }
  function setCenterMode(mode){
    if(mode!=="drive"&&mode!=="rototilt")return false;
    state.centerMode=mode;
    return state.centerMode;
  }
  function articulateJoint(yaw=0,pitch=0,roll=0){
    if(!state.connected)return false;
    state.articulationYaw=Math.max(-.82,Math.min(.82,state.articulationYaw+yaw));
    state.articulationPitch=Math.max(-.30,Math.min(.30,state.articulationPitch+pitch));
    state.articulationRoll=Math.max(-.36,Math.min(.36,state.articulationRoll+roll));
    articulation.rotation.set(state.articulationPitch,state.articulationYaw,state.articulationRoll);
    return {yaw:state.articulationYaw,pitch:state.articulationPitch,roll:state.articulationRoll};
  }
  function setWheelSteering(moduleName, angle, differential=true){
    for(const item of wheelNodes){
      if(item.module!==moduleName)continue;
      // Inner/outer wheels and the two axles receive slightly different angles.
      // Crab mode deliberately disables this correction so all tyres stay parallel.
      const sideFactor=item.x/1.25;
      const axleFactor=item.z/1.62;
      const sideCorrection=differential?Math.sign(angle)*sideFactor*Math.abs(angle)*.12:0;
      const axleCorrection=differential?axleFactor*angle*.035:0;
      item.axle.rotation.y=angle+sideCorrection+axleCorrection;
    }
  }
  function rollWheels(distance){
    // Visible tyre rotation: distance divided by the nominal tyre radius.
    const roll=distance/.58;
    for(const item of wheelNodes)item.wheel.rotation.x+=roll;
  }
  function driveControl(throttle,steering,dt){
    const t=Math.max(-1,Math.min(1,throttle));
    const s=Math.max(-1,Math.min(1,steering));
    const elapsed=Number.isFinite(dt)?Math.max(0,Math.min(dt,.05)):null;
    const distance=elapsed===null?t*.16:t*elapsed*2.0;
    const angle=elapsed===null?s*.055:s*elapsed*1.1;
    const crab=Math.abs(s)>.82;
    if(crab){
      // Full lateral joystick deflection selects crab travel without a new control.
      // All eight wheels become parallel; the body keeps its heading.
      const crabAngle=s*.92;
      setWheelSteering("front",crabAngle,false);
      setWheelSteering("rear",crabAngle,false);
      if(state.connected){
        const heading=root.rotation.y;
        const travel=heading+crabAngle;
        root.position.x+=Math.sin(travel)*distance;
        root.position.z+=Math.cos(travel)*distance;
        state.driveTarget="combination";
      } else {
        const module=state.driveTarget==="front"?front:rear;
        module.position.x+=Math.sin(module.rotation.y+crabAngle)*distance;
        module.position.z+=Math.cos(module.rotation.y+crabAngle)*distance;
      }
      rollWheels(distance);
      return true;
    }
    // Normal mode: front wheels steer into the turn; rear wheels counter-steer
    // and follow the towing module. This produces a much smaller turning circle.
    const frontAngle=s*.62;
    const rearAngle=-s*.48;
    setWheelSteering("front",frontAngle);
    setWheelSteering("rear",rearAngle);
    if(!state.connected&&state.driveTarget==="front"){
      const a=front.rotation.y;
      front.position.x+=Math.sin(a)*distance;
      front.position.z+=Math.cos(a)*distance;
      front.rotation.y+=angle;
      rollWheels(distance);
      return true;
    }
    if(!state.connected&&state.driveTarget==="rear"){
      const a=rear.rotation.y;
      rear.position.x+=Math.sin(a)*distance;
      rear.position.z+=Math.cos(a)*distance;
      rear.rotation.y+=angle;
      rollWheels(distance);
      return true;
    }
    if(state.connected){
      // The front module leads. The rear module follows through a damped,
      // limited articulation response while its wheels counter-steer.
      root.rotation.y+=angle*.68;
      // Articulation follows steering demand and returns toward centre with it;
      // it must not accumulate to a permanent hard-stop during a long turn.
      state.articulationYaw=Math.max(-.82,Math.min(.82,s*.41));
      articulation.rotation.set(state.articulationPitch,state.articulationYaw,state.articulationRoll);
      const a=root.rotation.y;
      root.position.x+=Math.sin(a)*distance;
      root.position.z+=Math.cos(a)*distance;
      state.driveTarget="combination";
      rollWheels(distance);
      return true;
    }
    const a=rear.rotation.y;
    rear.position.x+=Math.sin(a)*distance;
    rear.position.z+=Math.cos(a)*distance;
    rear.rotation.y+=angle;
    rollWheels(distance);
    state.driveTarget="rear";
    return true;
  }
  function connectorWorldPoint(module, localPoint){
    const world=module.computeWorldMatrix(true);
    return B.Vector3.TransformCoordinates(localPoint,world);
  }
  function toggleDisconnect(){
    if(state.connected){
      // Capture the complete world transform before detaching. The module must
      // remain at precisely the same XYZ position and orientation after release.
      rear.computeWorldMatrix(true);
      const world=rear.getWorldMatrix().clone();
      const worldScale=new V(1,1,1), worldRotation=new B.Quaternion(), worldPosition=new V();
      world.decompose(worldScale,worldRotation,worldPosition);
      rear.parent=null;
      rear.position.copyFrom(worldPosition);
      rear.scaling.copyFrom(worldScale);
      rear.rotationQuaternion=worldRotation;
      state.connected=false;
      state.driveTarget="rear";
      state.articulationYaw=state.articulationPitch=state.articulationRoll=0;
      articulation.rotation.set(0,0,0);
      state.lastCouplingResult="disconnected-without-moving";
      return false;
    }

    // Only the two actual connector centres are measured. No connection is
    // permitted if they are more than one metre apart.
    const frontConnector=connectorWorldPoint(front,new V(0,1.65,-2.4));
    const rearConnector=connectorWorldPoint(rear,new V(0,1.65,2.4));
    const connectorDistance=V.Distance(frontConnector,rearConnector);
    state.connectorDistance=connectorDistance;
    if(connectorDistance>1.0){
      state.lastCouplingResult="too-far";
      return false;
    }

    // Within one metre, bring the rear socket onto the central ball datum.
    // This is the only operation allowed to align/snap the separated modules.
    rear.parent=articulation;
    rear.rotationQuaternion=null;
    rear.position.set(0,0,-2.65);
    rear.rotation.set(0,0,0);
    state.connected=true;
    state.driveTarget="combination";
    state.lastCouplingResult="connected-and-aligned";
    return true;
  }
  function applySupportSet(group,on){
    for(const s of supports){if(s.group!==group)continue;
      const side=Math.sign(s.baseX);
      s.leg.position.x=on?s.baseX*1.34:s.baseX;
      s.jack.position.y=on?-.45:.05;
      if(s.arm)s.arm.position.x=on?side*.62:side*.16;
    }
  }
  function setSupports(on){
    state.frontSupports=!!on;state.rearSupports=!!on;
    state.supports=state.frontSupports||state.rearSupports;
    applySupportSet("front",state.frontSupports);applySupportSet("rear",state.rearSupports);
    return state.supports;
  }
  function setFrontSupports(on){
    state.frontSupports=!!on;state.supports=state.frontSupports||state.rearSupports;
    applySupportSet("front",state.frontSupports);return state.frontSupports;
  }
  function setRearSupports(on){
    state.rearSupports=!!on;state.supports=state.frontSupports||state.rearSupports;
    applySupportSet("rear",state.rearSupports);return state.rearSupports;
  }
  function lift(delta){state.lift=Math.max(0,Math.min(12,state.lift+delta));updateLift();return state.lift;}
  // Blade height is an absolute actuator position, independent of the joysticks.
  function setDozerHeight(height){state.dozerHeight=Math.max(.25,Math.min(1.55,height));dozer.position.y=state.dozerHeight;return state.dozerHeight;}
  function rotatePlatform(delta){state.platformYaw+=delta;platformTurn.rotation.y=state.platformYaw;return state.platformYaw;}
  function tiltPlatform(delta){state.platformTilt=Math.max(-.12,Math.min(.82,state.platformTilt+delta));platformTip.rotation.x=state.platformTilt;updatePlatformActuators();return state.platformTilt;}
  function extendPlatform(delta){
    state.platformExtension=Math.max(0,Math.min(.9,state.platformExtension+delta));
    platformWingLeft.position.x=-1.15-state.platformExtension;
    platformWingRight.position.x=1.15+state.platformExtension;
    return state.platformExtension;
  }
  function rotateCab(delta){state.cabYaw+=delta;frontTurret.rotation.y=state.cabYaw;return state.cabYaw;}
  function moveLoader(delta){state.loaderAngle=Math.max(-1.5,Math.min(1.35,state.loaderAngle+delta));loader.rotation.x=state.loaderAngle;return state.loaderAngle;}
  function extendLoader(delta){
    // Each of the four moving stages contributes up to 1.55 m of extension.
    state.loaderExtension=Math.max(0,Math.min(1.55,state.loaderExtension+delta));
    for(let i=0;i<telescopicSections.length;i++){
      telescopicSections[i].node.position.z=telescopicSections[i].base+state.loaderExtension;
    }
    return state.loaderExtension;
  }
  function setGrappleOpening(delta){
    state.grappleOpening=Math.max(0,Math.min(.95,state.grappleOpening+delta));
    for(const jaw of grappleJaws)jaw.node.rotation.z=jaw.side*state.grappleOpening*.62;
    return state.grappleOpening;
  }
  function tiltLoaderBucket(delta){
    state.bucketAngle=Math.max(-1.65,Math.min(1.65,state.bucketAngle+delta));loaderTip.rotation.x=state.bucketAngle;return state.bucketAngle;
  }
  function rotateDigger(delta){if(!state.rearSupports)return false;state.diggerYaw+=delta;excavator.rotation.y=state.diggerYaw;return state.diggerYaw;}
  function moveDiggerBoom(delta){if(!state.rearSupports)return false;state.diggerBoom=Math.max(-1.35,Math.min(1.05,state.diggerBoom+delta));digBoom.rotation.x=state.diggerBoom;return state.diggerBoom;}
  function moveDiggerArm(delta){if(!state.rearSupports)return false;state.diggerArm=Math.max(-1.25,Math.min(1.25,state.diggerArm+delta));dipper.rotation.x=-boomAngle+state.diggerArm;return state.diggerArm;}
  function extendDiggerBoom(delta){if(!state.rearSupports)return false;state.diggerBoomExtension=Math.max(0,Math.min(1,state.diggerBoomExtension+delta));const travel=boomExtensionLength*state.diggerBoomExtension;boomExtension.position.set(0,boomEnd.y,boomEnd.z);boomExtensionSleeve.position.y=travel/2;boomExtensionSleeve.scaling.y=Math.max(.001,state.diggerBoomExtension);dipper.position.y=travel;dipperPin.position.y=travel;return state.diggerBoomExtension;}
  function extendDiggerArm(delta){if(!state.rearSupports)return false;state.diggerArmExtension=Math.max(0,Math.min(1,state.diggerArmExtension+delta));const travel=dipperExtensionLength*state.diggerArmExtension;dipperExtension.position.set(0,dipperDy,dipperDz);dipperExtensionSleeve.position.y=travel/2;dipperExtensionSleeve.scaling.y=Math.max(.001,state.diggerArmExtension);rototiltBase.position.y=travel;return state.diggerArmExtension;}
  function moveDiggerBucket(delta){
    if(!state.rearSupports)return false;
    state.diggerBucket=Math.max(-1.65,Math.min(1.65,state.diggerBucket+delta));bucket.rotation.x=state.diggerBucket;return state.diggerBucket;
  }
  function rotateDiggerRototilt(delta){if(!state.rearSupports)return false;state.rototiltRotation+=delta;rototiltRotor.rotation.y=Math.PI+state.rototiltRotation;return state.rototiltRotation;}
  function tiltDiggerRototilt(delta){if(!state.rearSupports)return false;state.rototiltTilt=Math.max(-.78,Math.min(.78,state.rototiltTilt+delta));rototiltTilt.rotation.z=state.rototiltTilt;return state.rototiltTilt;}
  function scoopEarth(){
    if(!earth||!state.rearSupports||state.loaded>=3.5)return false;
    const amount=Math.min(.65,3.5-state.loaded);
    state.loaded+=amount;
    earth.scaling.x=Math.max(.35,earth.scaling.x-.06);
    earth.scaling.y=Math.max(.2,earth.scaling.y-.025);
    return amount;
  }
  function excavateEarth(){return scoopEarth();}
  function dumpToPlatform(){
    if(!state.rearSupports||state.loaded<=0)return false;
    const item=B.MeshBuilder.CreateSphere("cargo-earth-"+(++state.cargoCount),{diameter:.8+state.loaded*.2,segments:12},scene);
    item.parent=cargoRoot;item.position.set(((state.cargoCount%3)-1)*.55,.45+Math.floor(state.cargoCount/3)*.3,((state.cargoCount%2)-.5)*.65);item.scaling.y=.45;item.material=dirt;cargo.push(item);
    const amount=state.loaded;state.loaded=0;return amount;
  }
  function loadStone(){
    if(!stonePile||!state.rearSupports||state.cargoCount>=6)return false;
    const src=stones.pop();if(!src)return false;
    src.setEnabled(false);
    const item=B.MeshBuilder.CreateSphere("cargo-stone-"+(++state.cargoCount),{diameter:.62,segments:10},scene);
    item.parent=cargoRoot;item.position.set(((state.cargoCount%3)-1)*.62,.5+Math.floor(state.cargoCount/3)*.45,((state.cargoCount%2)-.5)*.72);item.scaling.y=.78;item.material=rock;cargo.push(item);
    return true;
  }
  function resetMaterials(){
    if(earth)earth.scaling.set(1,.48,.8);for(const s of stones)s.setEnabled(true);
    state.loaded=0;state.cargoCount=0;for(const c of cargo)c.dispose();cargo.length=0;return true;
  }
  updateLift();
  return Object.freeze({
    root,front,rear,articulation,state,spec:VEHICLE_8X8_TEST01_SPEC,drive,driveRear,turn,turnRear,driveControl,setDriveTarget,setCenterMode,articulateJoint,toggleDisconnect,setSupports,setFrontSupports,setRearSupports,lift,setDozerHeight,rotatePlatform,tiltPlatform,extendPlatform,rotateCab,moveLoader,extendLoader,tiltLoaderBucket,rotateDigger,moveDiggerBoom,moveDiggerArm,extendDiggerBoom,extendDiggerArm,moveDiggerBucket,rotateDiggerRototilt,tiltDiggerRototilt,cycleWorkTool,getWorkToolInfo,getWorkToolNode,setWorkToolAdjustment,scoopEarth,excavateEarth,dumpToPlatform,loadStone,resetMaterials,
    dispose(){root.dispose();dirtHeap?.dispose();stonePile?.dispose();pallet?.dispose();},
  });
}
