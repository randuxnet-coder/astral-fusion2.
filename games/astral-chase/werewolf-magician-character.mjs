// CP-WM-01: composite playable-character candidate built from the approved wolf rig
// and the existing Liitutaulu magician design language. No production activation here.
import { buildWolfCharacter, toLiitutauluWolfStrokes } from "./wolf-character.mjs";
import { ASTRAL_OBJECT_CLASSES, createAstralObjectDescriptor } from "./shared-object-catalog.mjs";
import { stageAstralObjectVersion } from "./shared-object-registry.mjs";

export const WEREWOLF_MAGician_ID = "astral-werewolf-magician";
export const WEREWOLF_MAGician_MODEL = "astral-werewolf-magician-v1";
export const WEREWOLF_MAGician_ASSET_REF = "local-storage:astral.character.werewolf-magician.v1";
export const WEREWOLF_MAGician_SCHEMA = "astral.character.werewolf-magician.v1";

const copy = value => JSON.parse(JSON.stringify(value));
const addAccessory = (rig,name,parent,position,rotation,scale,color="robe") =>
  rig.push({name,parent,transform:{position,rotation,scale},color,shape:"sphere"});

export const WEREWOLF_MAGician_MATERIALS = Object.freeze([
  {id:"wizard-robe",name:"Taikurin violetti kaapu",color:"#59378b"},
  {id:"wizard-gold",name:"Taikurin kultakoristeet",color:"#e4bc67"},
  {id:"wizard-vest",name:"Taikurin vaalea liivi",color:"#d9c8df"},
  {id:"wizard-hat",name:"Taikurin hattu",color:"#30263e"},
  {id:"wizard-cape",name:"Taikurin viitta",color:"#3c305c"},
  {id:"wizard-orb",name:"Taikasauvan valo",color:"#77c9e8"}
]);

export function buildWerewolfMagicianCharacter(state={}) {
  const base=buildWolfCharacter({...state,form:"werewolf"});
  const rig=copy(base.rig);
  const materials=[...base.materials,...WEREWOLF_MAGician_MATERIALS];
  // Robe layers follow the humanoid torso; the original digitigrade limbs remain intact.
  addAccessory(rig,"wizard_robe_body","chest",[0,-.01,.015],[0,0,0],[.47,.43,.30],"robe");
  addAccessory(rig,"wizard_robe_skirt","pelvis",[0,-.17,.02],[0,0,0],[.40,.31,.29],"robe");
  addAccessory(rig,"wizard_vest","chest",[0,.02,-.205],[0,0,0],[.25,.28,.045],"vest");
  addAccessory(rig,"wizard_collar","neck",[0,-.02,-.12],[0,0,0],[.25,.11,.08],"gold");
  addAccessory(rig,"wizard_cape","spine_mid",[0,.02,.20],[.10,0,0],[.43,.57,.10],"cape");
  // Hat: broad brim, crown and a slightly bent pointed tip, all editable rig parts.
  addAccessory(rig,"wizard_hat_brim","head",[0,.31,0],[0,0,0],[.43,.075,.39],"hat");
  addAccessory(rig,"wizard_hat_crown","head",[0,.48,0],[0,0,-.06],[.27,.25,.25],"hat");
  addAccessory(rig,"wizard_hat_tip","wizard_hat_crown",[0,.22,0],[0,0,-.18],[.13,.19,.13],"hat");
  addAccessory(rig,"wizard_hat_band","wizard_hat_crown",[0,-.015,-.015],[0,0,0],[.275,.035,.255],"gold");
  addAccessory(rig,"wizard_hat_star","wizard_hat_crown",[.17,.10,-.19],[0,0,0],[.07,.07,.035],"gold");
  // The staff is parented to the right hand, so hand gestures carry it naturally.
  addAccessory(rig,"wizard_staff_grip","hand_right",[.12,-.05,-.015],[0,0,.10],[.045,.39,.045],"gold");
  addAccessory(rig,"wizard_staff_orb","wizard_staff_grip",[0,.44,0],[0,0,0],[.105,.105,.105],"orb");
  addAccessory(rig,"wizard_staff_star","wizard_staff_orb",[0,.12,0],[0,0,0],[.045,.14,.045],"gold");
  const character={...base,id:WEREWOLF_MAGician_ID,schema:WEREWOLF_MAGician_SCHEMA,
    name:"Taikuri-ihmissusi",modelId:WEREWOLF_MAGician_MODEL,version:1,form:"werewolf-magician",
    rig,materials,metadata:{...base.metadata,rigType:"humanoid-digitigrade-wizard-costume",
      source:"Astral wolf rig + Liitutaulu D16V/D16ZB magician design",editable:true,
      accessories:["wizard-hat","wizard-robe","wizard-cape","wizard-staff"]}};
  return Object.freeze(character);
}

export function toLiitutauluWerewolfMagicianStrokes(state={},options={}) {
  const character=state?.schema===WEREWOLF_MAGician_SCHEMA?state:buildWerewolfMagicianCharacter(state);
  const wolfCompatible={...character,schema:"astral.character.wolf.v1"};
  return toLiitutauluWolfStrokes(wolfCompatible,options).map(stroke=>({
    ...stroke,
    name:stroke.name.replace(" · Susi"," · Taikuri-ihmissusi"),
    actorName:character.name,
    sourceId:stroke.sourceId.replace("astral-wolf-01:","astral-werewolf-magician:"),
    libraryModel:WEREWOLF_MAGician_ID
  }));
}

export function createWerewolfMagicianGalleryDescriptor(version=1) {
  return createAstralObjectDescriptor({
    id:WEREWOLF_MAGician_ID,modelId:WEREWOLF_MAGician_MODEL,version,
    objectClass:ASTRAL_OBJECT_CLASSES.livingCharacter,displayName:"Taikuri-ihmissusi",
    capabilities:["player-control","ai-control","ground-movement","gesture","magic-tricks"],
    motion:{mode:"ground",controllable:true},
    controlModes:["waypoint","gesture","joystick"],
    physics:{collision:true,bodyType:"dynamic"},
    model:{geometryRef:WEREWOLF_MAGician_ASSET_REF,geometryType:"composed-mesh",
      rigRef:WEREWOLF_MAGician_ASSET_REF+"#rig",
      materialSetRef:WEREWOLF_MAGician_ASSET_REF+"#materials"}
  });
}

export function stageWerewolfMagicianGalleryVersion(registry,asset,options={}) {
  if(!asset||asset.schema!==WEREWOLF_MAGician_SCHEMA||asset.id!==WEREWOLF_MAGician_ID||
    !Array.isArray(asset.rig)||!Array.isArray(asset.materials)||asset.rig.length<30) {
    throw new TypeError("werewolf-magician-asset-invalid");
  }
  return stageAstralObjectVersion(registry,createWerewolfMagicianGalleryDescriptor(options.version||1),asset,{
    assetRef:WEREWOLF_MAGician_ASSET_REF,
    validateAsset:value=>({ok:value?.schema===WEREWOLF_MAGician_SCHEMA&&value?.id===WEREWOLF_MAGician_ID&&
      Array.isArray(value.rig)&&Array.isArray(value.materials)&&value.rig.length===asset.rig.length}),
    stagedAt:options.stagedAt||null
  });
}
