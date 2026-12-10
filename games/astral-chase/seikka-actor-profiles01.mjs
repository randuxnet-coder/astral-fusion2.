// SEIKKA actor profiles 02 — all eight existing Astral characters share one XYZ field.
// Profiles describe intended movement and field requirements; they do not imply
// that an unfinished runtime capability is already playable.
export const SEIKKA_ACTOR_PROFILES=Object.freeze({
 ufo:Object.freeze({id:"ufo",name:"UFO",assetSource:"Astral shared 3D object gallery",motion:"vehicle-flight",dimensions:"3D",capabilities:["free-flight","hover","turn","land","passengers"],fieldNeeds:["continuous-airspace","landing-zones","altitude-aware-collision"],navigation:"volume-3d"}),
 dragon:Object.freeze({id:"dragon",name:"Lohikäärme",assetSource:"Liitutaulun lohikäärmemalli / astral-dragon-d01",motion:"fly",dimensions:"3D",capabilities:["flap","glide","turn","land","ground-walk"],fieldNeeds:["flight-corridors","vertical-clearance","altitude-aware-collision"],navigation:"volume-3d"}),
 shark:Object.freeze({id:"shark",name:"Hai",assetSource:"Astral shark scene and SH01F motion",motion:"swim",dimensions:"3D",capabilities:["swim","turn","surface-jump"],fieldNeeds:["connected-water-volume","water-depth","shore-transition"],navigation:"water-volume"}),
 assistant:Object.freeze({id:"assistant",name:"Avustaja",assetSource:"Liitutaulun olemassa oleva avustajahahmo ja yhteinen hahmokirjasto",motion:"ground-companion",dimensions:"3D",capabilities:["walk","follow","interact","turn"],fieldNeeds:["walkable-route","interaction-points"],navigation:"surface-3d"}),
 magician:Object.freeze({id:"magician",name:"Taikuri",assetSource:"Liitutaulun olemassa oleva taikurihahmo ja yhteinen hahmokirjasto",motion:"ground-character",dimensions:"3D",capabilities:["walk","turn","interact","perform"],fieldNeeds:["walkable-route","interaction-points","performance-zones"],navigation:"surface-3d"}),
 rabbit:Object.freeze({id:"rabbit",name:"Pupu",assetSource:"Astralin natiivi pupuhahmo / Liitutaulun pupumalli",motion:"ground-animal",dimensions:"3D",capabilities:["hop","run","turn","burrow","collect"],fieldNeeds:["walkable-route","burrow-entrances","collectible-zones"],navigation:"surface-3d"}),
 fox:Object.freeze({id:"fox",name:"Kettu",assetSource:"Liitutaulun ketun kolmioverkkomalli ja yhteinen hahmokirjasto",motion:"ground-animal",dimensions:"3D",capabilities:["walk","run","turn","interact"],fieldNeeds:["walkable-route","animal-clearance"],navigation:"surface-3d"}),
 snake:Object.freeze({id:"snake",name:"Käärme",assetSource:"Liitutaulun käärmemalli ja yhteinen animaatiosilta",motion:"ground-animal",dimensions:"3D",capabilities:["slither","turn","coil","interact"],fieldNeeds:["walkable-route","low-clearance-route"],navigation:"surface-3d"})
});
export function evaluateSeikkaActorSupport({waterZones=[],wallHeight=1.6}={}){
 const water=Array.isArray(waterZones)?waterZones.length:0;
 return Object.values(SEIKKA_ACTOR_PROFILES).map(actor=>{
  let status,missing;
  if(actor.id==="shark"){status=water?"water-zones-detected-needs-connected-swim-validation":"needs-water-route";missing=water?["connected-water-volume","water-depth","shore-transition"]:["water-route","water-depth","shore-transition"];}
  else if(actor.id==="dragon"){status="needs-altitude-aware-collision-and-flight-clearance";missing=["flight-corridors","vertical-clearance","altitude-aware-collision"];}
  else if(actor.id==="ufo"){status="needs-airspace-and-landing-validation";missing=["continuous-airspace","landing-zones","altitude-aware-collision"];}
  else if(actor.id==="rabbit"){status="ground-route-available-needs-burrow-and-collectible-validation";missing=["burrow-entrances","collectible-zones"];}
  else if(actor.id==="snake"){status="ground-route-available-needs-low-clearance-validation";missing=["low-clearance-route"];}
  else if(actor.id==="fox"){status="ground-route-available-needs-animal-clearance-validation";missing=["animal-clearance"];}
  else if(actor.id==="magician"){status="ground-route-available-needs-interaction-and-performance-zones";missing=["interaction-points","performance-zones"];}
  else{status="ground-route-available-needs-interaction-points";missing=["interaction-points"];}
  return Object.freeze({actorId:actor.id,name:actor.name,motion:actor.motion,status,missing:Object.freeze(missing),wallHeight});
 });
}
