// SEIKKA actor profiles 01 — field design starts with all three Astral actors.
// These profiles reuse existing Astral assets; readiness is explicit and never
// claims a missing movement/collision system is already playable.
export const SEIKKA_ACTOR_PROFILES=Object.freeze({
  ufo:Object.freeze({id:"ufo",name:"UFO",assetSource:"Astral shared 3D object gallery",motion:"vehicle-flight",dimensions:"3D",capabilities:["free-flight","hover","turn","land","passengers"],fieldNeeds:["continuous-airspace","landing-zones","altitude-aware-collision"],navigation:"volume-3d"}),
  dragon:Object.freeze({id:"dragon",name:"Lohikäärme",assetSource:"Liitutaulun lohikäärmemalli / astral-dragon-d01",motion:"fly",dimensions:"3D",capabilities:["flap","glide","turn","land","ground-walk"],fieldNeeds:["flight-corridors","vertical-clearance","altitude-aware-collision"],navigation:"volume-3d"}),
  shark:Object.freeze({id:"shark",name:"Hai",assetSource:"Astral shark scene and SH01F motion",motion:"swim",dimensions:"3D",capabilities:["swim","turn","surface-jump"],fieldNeeds:["connected-water-volume","water-depth","shore-transition"],navigation:"water-volume"})
});
export function evaluateSeikkaActorSupport({waterZones=[],wallHeight=1.6}={}){
 const water=Array.isArray(waterZones)?waterZones.length:0;
 return Object.values(SEIKKA_ACTOR_PROFILES).map(actor=>{
  let status,missing;
  if(actor.id==="shark"){status=water?"water-zones-detected-needs-connected-swim-validation":"needs-water-route";missing=water?["connected-water-volume","water-depth","shore-transition"]:["water-route","water-depth","shore-transition"];}
  else if(actor.id==="dragon"){status="needs-altitude-aware-collision-and-flight-clearance";missing=["flight-corridors","vertical-clearance","altitude-aware-collision"];}
  else{status="needs-airspace-and-landing-validation";missing=["continuous-airspace","landing-zones","altitude-aware-collision"];}
  return Object.freeze({actorId:actor.id,name:actor.name,motion:actor.motion,status,missing:Object.freeze(missing),wallHeight});
 });
}
